"use client";
import { useRef, useEffect, useState, useCallback } from "react";
import { useStore } from "@/lib/store";
import { MessageBubble, TypingIndicator } from "@/components/MessageBubble";
import type { ChatMessage, ToolCall } from "@/lib/types";
import { Send, Mic, MicOff, StopCircle, Sparkles, Bot } from "lucide-react";

function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

const STARTERS = [
  "What's happening in AI today?",
  "Find software engineer jobs in San Francisco",
  "Explain quantum computing simply",
  "Search for latest news about Groq",
  "Help me write a Python web scraper",
  "What are the best ML frameworks in 2025?",
];

export function ChatPage() {
  const {
    activeConversationId, createConversation,
    getActiveMessages, addMessage, updateMessage, updateConversationTitle,
    streamState, setStreamState,
    settings,
  } = useStore();

  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [streamContent, setStreamContent] = useState("");
  const [listening, setListening] = useState(false);
  const messagesRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<unknown>(null);

  const messages = getActiveMessages();

  // Auto-scroll
  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages, streamContent]);

  const ensureConversation = useCallback(() => {
    if (!activeConversationId) return createConversation();
    return activeConversationId;
  }, [activeConversationId, createConversation]);

  const sendMessage = useCallback(async (text?: string) => {
    const msg = (text || input).trim();
    if (!msg || isLoading) return;

    if (!settings.groqApiKey) {
      alert("Please add your Groq API key in Settings.");
      return;
    }

    setInput("");
    setIsLoading(true);
    setStreamContent("");

    const convId = ensureConversation();

    // Add user message
    const userMsg: ChatMessage = {
      id: genId(), role: "user", content: msg, timestamp: Date.now(),
    };
    addMessage(convId, userMsg);

    // Auto-title after first message
    const msgs = useStore.getState().conversations[convId]?.messages || [];
    if (msgs.length <= 1) {
      const title = msg.slice(0, 50) + (msg.length > 50 ? "…" : "");
      updateConversationTitle(convId, title);
    }

    // Build message history for API
    const history = [...msgs, userMsg].map(m => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

    const assistantId = genId();
    const startTime = Date.now();

    // Placeholder for tool calls display
    const toolCalls: ToolCall[] = [];
    let fullContent = "";

    abortRef.current = new AbortController();

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(settings.tavilyApiKey ? { "x-tavily-key": settings.tavilyApiKey } : {}),
        },
        body: JSON.stringify({
          messages: history,
          model: settings.model,
          apiKey: settings.groqApiKey,
          temperature: settings.temperature,
          maxTokens: settings.maxTokens,
          enableTools: true,
        }),
        signal: abortRef.current.signal,
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Parse tool signals embedded in stream
        let processed = "";
        let i = 0;
        while (i < buffer.length) {
          const nullStart = buffer.indexOf("\x00TOOL:", i);
          if (nullStart === -1) {
            processed += buffer.slice(i);
            buffer = "";
            i = buffer.length;
            break;
          }
          processed += buffer.slice(i, nullStart);
          const nullEnd = buffer.indexOf("\x00", nullStart + 1);
          if (nullEnd === -1) {
            // Incomplete tool signal, keep in buffer
            buffer = buffer.slice(nullStart);
            break;
          }
          // Parse tool
          const toolJson = buffer.slice(nullStart + 6, nullEnd);
          try {
            const toolData = JSON.parse(toolJson);
            const existing = toolCalls.find(t => t.name === toolData.name);
            if (!existing) {
              toolCalls.push({
                id: genId(),
                name: toolData.name,
                arguments: JSON.stringify(toolData.args),
                result: toolData.result,
                status: "done",
              });
            }
          } catch { /* ignore */ }
          i = nullEnd + 1;
          buffer = buffer.slice(i);
          i = 0;
        }

        fullContent += processed;
        setStreamContent(fullContent);
      }

      const latency = Date.now() - startTime;

      // Parse job/search results from tool calls
      let sources;
      let jobResults;
      for (const tc of toolCalls) {
        if (tc.name === "web_search" && tc.result) {
          try {
            const d = JSON.parse(tc.result);
            sources = d.results;
          } catch { /* */ }
        }
        if (tc.name === "job_search" && tc.result) {
          try {
            const d = JSON.parse(tc.result);
            jobResults = d.jobs;
          } catch { /* */ }
        }
        if (tc.name === "open_website" && tc.result) {
          try {
            const d = JSON.parse(tc.result);
            if (d.url) {
              const newTab = window.open(d.url, '_blank');
              if (!newTab) {
                alert(`Popup blocked! Jarvis tried to open ${d.url}. Please click the popup blocker icon in your browser's address bar and select "Always allow pop-ups from this site".`);
              }
            }
          } catch (e) { /* ignore */ }
        }
        if (tc.name === "navigate_app" && tc.result) {
          try {
            const d = JSON.parse(tc.result);
            if (d.page) {
              useStore.getState().setActiveTab(d.page as any);
            }
          } catch (e) { /* ignore */ }
        }
        if (tc.name === "execute_js" && tc.result) {
          try {
            const d = JSON.parse(tc.result);
            if (d.code) {
              // eslint-disable-next-line no-eval
              eval(d.code);
            }
          } catch (e) { console.error("JS error", e); }
        }
      }

      const assistantMsg: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: fullContent,
        timestamp: Date.now(),
        model: settings.model,
        toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
        latencyMs: latency,
        sources,
        jobResults,
      };

      addMessage(convId, assistantMsg);

      // Play text-to-speech if enabled
      if (settings.ttsEnabled && typeof window !== 'undefined' && window.speechSynthesis) {
        const plainText = fullContent.replace(/[*_#`~>]/g, '').trim();
        if (plainText) {
          const u = new SpeechSynthesisUtterance(plainText);
          u.rate = 1.05;
          window.speechSynthesis.speak(u);
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") return;
      const errMsg = err instanceof Error ? err.message : "Request failed";
      addMessage(convId, {
        id: genId(), role: "assistant",
        content: `**Error:** ${errMsg}\n\nPlease check your Groq API key in Settings.`,
        timestamp: Date.now(),
      });
    } finally {
      setIsLoading(false);
      setStreamContent("");
    }
  }, [input, isLoading, settings, ensureConversation, addMessage, updateConversationTitle]);

  const stopGeneration = () => {
    abortRef.current?.abort();
    setIsLoading(false);
    setStreamContent("");
  };

  const toggleMic = () => {
    if (listening) {
      (recognitionRef.current as { stop: () => void } | null)?.stop();
      setListening(false);
      return;
    }
    const SR = (window as Window & { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition
      || (window as Window & { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
    if (!SR) { alert("Speech recognition not supported in this browser."); return; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = new (SR as any)();
    r.continuous = false;
    r.interimResults = true;
    let finalTranscript = "";
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    r.onresult = (e: any) => {
      finalTranscript = Array.from(e.results as ArrayLike<SpeechRecognitionResult>, (res: SpeechRecognitionResult) => res[0].transcript).join("");
      setInput(finalTranscript);
    };
    r.onend = () => {
      setListening(false);
      if (finalTranscript.trim()) {
        sendMessage(finalTranscript);
      }
    };
    r.start();
    recognitionRef.current = r;
    setListening(true);
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const isEmpty = messages.length === 0 && !isLoading;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", position: "relative" }}>
      {/* Messages */}
      <div
        ref={messagesRef}
        style={{
          flex: 1, overflowY: "auto", padding: "20px 0",
          scrollBehavior: "smooth",
        }}
      >
        <div style={{ maxWidth: 760, margin: "0 auto", padding: "0 20px" }}>
          {isEmpty ? (
            <div className="animate-fade-in" style={{ paddingTop: 60, textAlign: "center" }}>
              <div style={{
                width: 56, height: 56, borderRadius: 16, margin: "0 auto 20px",
                background: "linear-gradient(135deg, var(--accent), var(--purple))",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 26, fontWeight: 700, color: "#000",
                boxShadow: "0 0 40px var(--accent-glow)",
              }}>J</div>
              <h2 className="gradient-text" style={{ fontSize: 26, fontWeight: 700, marginBottom: 8 }}>
                Jarvis — Your AI Assistant
              </h2>
              <p style={{ color: "var(--text2)", fontSize: 14, marginBottom: 32 }}>
                Powered by Groq · Real-time web search · Job discovery · Agentic tools
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 10 }}>
                {STARTERS.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => sendMessage(s)}
                    style={{
                      padding: "12px 14px", borderRadius: 10,
                      border: "1px solid var(--border)", background: "var(--bg3)",
                      color: "var(--text2)", cursor: "pointer", textAlign: "left",
                      fontSize: 13, lineHeight: 1.4,
                      transition: "all 0.15s",
                    }}
                    onMouseEnter={e => {
                      const el = e.currentTarget as HTMLElement;
                      el.style.borderColor = "var(--accent)";
                      el.style.color = "var(--text)";
                    }}
                    onMouseLeave={e => {
                      const el = e.currentTarget as HTMLElement;
                      el.style.borderColor = "var(--border)";
                      el.style.color = "var(--text2)";
                    }}
                  >
                    <Sparkles size={12} style={{ color: "var(--accent)", marginBottom: 4, display: "block" }} />
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map(msg => <MessageBubble key={msg.id} message={msg} />)}
              {isLoading && (
                streamContent ? (
                  <MessageBubble message={{
                    id: "stream",
                    role: "assistant",
                    content: streamContent,
                    timestamp: Date.now(),
                    model: settings.model,
                  }} />
                ) : <TypingIndicator />
              )}
            </>
          )}
        </div>
      </div>

      {/* Input area */}
      <div style={{
        padding: "12px 20px 16px",
        borderTop: "1px solid var(--border)",
        background: "rgba(10,10,11,0.8)",
        backdropFilter: "blur(20px)",
      }}>
        <div style={{ maxWidth: 760, margin: "0 auto" }}>
          <div style={{
            display: "flex", gap: 8, alignItems: "flex-end",
            background: "var(--bg3)", border: "1px solid var(--border)",
            borderRadius: 14, padding: "8px 8px 8px 14px",
            transition: "border-color 0.2s",
          }}
            onFocus={e => (e.currentTarget as HTMLElement).style.borderColor = "var(--accent)"}
            onBlur={e => (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"}
          >
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Message Jarvis… (⏎ to send, Shift+⏎ for newline)"
              rows={1}
              style={{
                flex: 1, background: "none", border: "none", outline: "none",
                color: "var(--text)", resize: "none", fontSize: 14, lineHeight: 1.6,
                maxHeight: 160, overflowY: "auto", fontFamily: "inherit",
              }}
              onInput={e => {
                const el = e.target as HTMLTextAreaElement;
                el.style.height = "auto";
                el.style.height = Math.min(el.scrollHeight, 160) + "px";
              }}
            />
            <div style={{ display: "flex", gap: 6, alignItems: "center", flexShrink: 0 }}>
              <button
                onClick={toggleMic}
                style={{
                  padding: 8, borderRadius: 9, border: "none",
                  background: listening ? "rgba(239,68,68,0.15)" : "none",
                  color: listening ? "var(--red)" : "var(--text3)",
                  cursor: "pointer",
                }}
              >
                {listening ? <MicOff size={16} /> : <Mic size={16} />}
              </button>
              {isLoading ? (
                <button
                  onClick={stopGeneration}
                  style={{
                    padding: 8, borderRadius: 9, border: "none",
                    background: "rgba(239,68,68,0.15)",
                    color: "var(--red)", cursor: "pointer",
                  }}
                >
                  <StopCircle size={16} />
                </button>
              ) : (
                <button
                  onClick={() => sendMessage()}
                  disabled={!input.trim()}
                  style={{
                    padding: "8px 14px", borderRadius: 9, border: "none",
                    background: input.trim() ? "var(--accent)" : "var(--bg2)",
                    color: input.trim() ? "#000" : "var(--text3)",
                    cursor: input.trim() ? "pointer" : "not-allowed",
                    display: "flex", alignItems: "center", gap: 5,
                    fontSize: 13, fontWeight: 600,
                    transition: "all 0.15s",
                  }}
                >
                  <Send size={14} />
                </button>
              )}
            </div>
          </div>

          {/* Status bar */}
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            marginTop: 8, fontSize: 11, color: "var(--text3)",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Bot size={11} />
              <span>{settings.model}</span>
              {isLoading && (
                <span style={{ color: "var(--accent)" }}>
                  ⚡ Generating…
                </span>
              )}
            </div>
            <span>
              {messages.length > 0 && `${messages.length} messages`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

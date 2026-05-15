"use client";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { Bot, Play, CheckCircle2, XCircle, Clock, Loader2, ChevronDown, ChevronUp, Zap } from "lucide-react";

interface AgentTask {
  id: string;
  name: string;
  description: string;
  prompt: string;
  icon: string;
}

const PREBUILT: AgentTask[] = [
  {
    id: "research",
    name: "Deep Research",
    icon: "🔬",
    description: "Search multiple sources and synthesize a comprehensive report on any topic",
    prompt: "Research this topic thoroughly using web search and produce a detailed structured report with key findings, analysis, and sources:",
  },
  {
    id: "job_hunt",
    name: "Job Hunt Agent",
    icon: "💼",
    description: "Find jobs matching your profile, analyze market rates, and prepare application strategy",
    prompt: "Find jobs for this role, analyze the market, list top opportunities with salaries, and give application tips:",
  },
  {
    id: "market_intel",
    name: "Market Intelligence",
    icon: "📊",
    description: "Gather competitive intelligence, news, and market trends for a company or industry",
    prompt: "Research the latest news, competitive landscape, market trends, and key developments for:",
  },
  {
    id: "tech_scout",
    name: "Tech Scout",
    icon: "🛸",
    description: "Discover latest tools, libraries, frameworks, and trends in a tech domain",
    prompt: "Scout the latest tools, libraries, frameworks, benchmarks, and trends in this technology area:",
  },
  {
    id: "salary_intel",
    name: "Salary Intelligence",
    icon: "💰",
    description: "Research salary ranges, negotiation data, and comp benchmarks for a role",
    prompt: "Research salary ranges, total compensation data, negotiation benchmarks, and market rates for:",
  },
  {
    id: "code_review",
    name: "Code Architect",
    icon: "🏗️",
    description: "Design system architecture, review code patterns, suggest best practices",
    prompt: "As a senior software architect, analyze and provide detailed recommendations for:",
  },
];

interface StepResult {
  label: string;
  type: "thinking" | "searching" | "done" | "error";
  detail?: string;
}

interface TaskRun {
  taskId: string;
  input: string;
  steps: StepResult[];
  output: string;
  status: "running" | "done" | "error";
  startedAt: number;
  duration?: number;
}

export function AgentsPage() {
  const { settings } = useStore();
  const [selectedTask, setSelectedTask] = useState<AgentTask | null>(null);
  const [userInput, setUserInput] = useState("");
  const [run, setRun] = useState<TaskRun | null>(null);
  const [expanded, setExpanded] = useState(true);
  const [customPrompt, setCustomPrompt] = useState("");

  const executeAgent = async (task: AgentTask, input: string) => {
    if (!settings.groqApiKey) { alert("Add your Groq API key in Settings first."); return; }
    if (!input.trim()) { alert("Please enter a topic or query for the agent."); return; }

    const newRun: TaskRun = {
      taskId: task.id,
      input,
      steps: [],
      output: "",
      status: "running",
      startedAt: Date.now(),
    };
    setRun(newRun);
    setExpanded(true);

    const addStep = (step: StepResult) => {
      setRun(r => r ? { ...r, steps: [...r.steps, step] } : r);
    };

    addStep({ label: "Analyzing request…", type: "thinking" });

    const fullPrompt = `${task.prompt}\n\n${input}\n\nPlease be thorough, use web search if available, structure your response with clear sections, and provide actionable insights.`;

    try {
      addStep({ label: "Connecting to Groq (ultra-fast inference)…", type: "thinking" });

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(settings.tavilyApiKey ? { "x-tavily-key": settings.tavilyApiKey } : {}),
        },
        body: JSON.stringify({
          messages: [{ role: "user", content: fullPrompt }],
          model: settings.model,
          apiKey: settings.groqApiKey,
          temperature: 0.6,
          maxTokens: settings.maxTokens,
          enableTools: true,
        }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      addStep({ label: "Running agent loop with tools…", type: "searching" });

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let output = "";
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let i = 0;
        while (i < buffer.length) {
          const nullStart = buffer.indexOf("\x00TOOL:", i);
          if (nullStart === -1) {
            output += buffer.slice(i);
            buffer = "";
            i = buffer.length;
            break;
          }
          output += buffer.slice(i, nullStart);
          const nullEnd = buffer.indexOf("\x00", nullStart + 1);
          if (nullEnd === -1) { buffer = buffer.slice(nullStart); break; }
          try {
            const toolData = JSON.parse(buffer.slice(nullStart + 6, nullEnd));
            addStep({ label: `Tool: ${toolData.name}`, type: "searching", detail: `Query: ${toolData.args?.query || JSON.stringify(toolData.args).slice(0, 60)}` });
          } catch { /* */ }
          i = nullEnd + 1;
          buffer = buffer.slice(i);
          i = 0;
        }

        setRun(r => r ? { ...r, output } : r);
      }

      addStep({ label: "Agent task complete", type: "done" });
      setRun(r => r ? {
        ...r, output, status: "done",
        duration: Math.round((Date.now() - r.startedAt) / 100) / 10,
      } : r);
    } catch (err) {
      addStep({ label: "Error: " + (err instanceof Error ? err.message : "Unknown"), type: "error" });
      setRun(r => r ? { ...r, status: "error" } : r);
    }
  };

  const stepIcon = (type: StepResult["type"]) => {
    if (type === "done") return <CheckCircle2 size={13} style={{ color: "var(--green)" }} />;
    if (type === "error") return <XCircle size={13} style={{ color: "var(--red)" }} />;
    if (type === "searching") return <Zap size={13} style={{ color: "var(--amber)" }} />;
    return <Clock size={13} style={{ color: "var(--text3)" }} />;
  };

  return (
    <div style={{ height: "100%", overflowY: "auto", padding: "24px 20px" }}>
      <div style={{ maxWidth: 860, margin: "0 auto" }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>
            <span className="gradient-text">AI Agents</span>
          </h1>
          <p style={{ color: "var(--text2)", fontSize: 13 }}>
            Autonomous agents that search, reason, and execute multi-step tasks
          </p>
        </div>

        {/* Task grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 12, marginBottom: 24 }}>
          {PREBUILT.map(task => {
            const active = selectedTask?.id === task.id;
            return (
              <button
                key={task.id}
                onClick={() => setSelectedTask(task)}
                style={{
                  padding: "14px 16px", borderRadius: 12, border: `1px solid ${active ? "var(--accent)" : "var(--border)"}`,
                  background: active ? "var(--accent-subtle)" : "var(--bg3)",
                  cursor: "pointer", textAlign: "left", transition: "all 0.15s",
                }}
                onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.borderColor = "rgba(0,212,255,0.4)"; }}
                onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; }}
              >
                <div style={{ fontSize: 22, marginBottom: 6 }}>{task.icon}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: active ? "var(--accent)" : "var(--text)", marginBottom: 4 }}>
                  {task.name}
                </div>
                <div style={{ fontSize: 11, color: "var(--text3)", lineHeight: 1.5 }}>{task.description}</div>
              </button>
            );
          })}
        </div>

        {/* Custom agent */}
        <div style={{
          padding: 16, borderRadius: 12,
          background: "var(--bg3)", border: "1px solid var(--border)", marginBottom: 20,
        }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
            <Bot size={14} style={{ color: "var(--accent)" }} /> Custom Agent Prompt
          </div>
          <textarea
            value={customPrompt}
            onChange={e => setCustomPrompt(e.target.value)}
            placeholder="Write a custom agent prompt… e.g. 'Research the top 5 AI startups that raised Series A in 2025 and summarize their products'"
            rows={3}
            style={{
              width: "100%", padding: "10px 12px",
              background: "var(--bg2)", border: "1px solid var(--border)",
              borderRadius: 9, color: "var(--text)", fontSize: 13,
              resize: "vertical", fontFamily: "inherit", lineHeight: 1.6, outline: "none",
            }}
          />
          <button
            onClick={() => {
              if (!customPrompt.trim()) return;
              const custom: AgentTask = { id: "custom", name: "Custom Agent", icon: "🤖", description: "", prompt: "" };
              setSelectedTask(custom);
              executeAgent({ ...custom, prompt: customPrompt }, customPrompt);
            }}
            style={{
              marginTop: 10, padding: "8px 18px", borderRadius: 9, border: "none",
              background: "var(--accent)", color: "#000", fontWeight: 600, fontSize: 13, cursor: "pointer",
              display: "flex", alignItems: "center", gap: 6,
            }}
          >
            <Play size={14} /> Run Custom Agent
          </button>
        </div>

        {/* Input + run for selected task */}
        {selectedTask && selectedTask.id !== "custom" && (
          <div style={{
            padding: 16, borderRadius: 12,
            background: "var(--bg3)", border: "1px solid var(--accent)", marginBottom: 20,
          }}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10, color: "var(--accent)" }}>
              {selectedTask.icon} {selectedTask.name}
            </div>
            <input
              type="text"
              value={userInput}
              onChange={e => setUserInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && executeAgent(selectedTask, userInput)}
              placeholder={`Enter topic / query for ${selectedTask.name}…`}
              style={{
                width: "100%", padding: "10px 14px",
                background: "var(--bg2)", border: "1px solid var(--border)",
                borderRadius: 9, color: "var(--text)", fontSize: 13, outline: "none", marginBottom: 10,
              }}
            />
            <button
              onClick={() => executeAgent(selectedTask, userInput)}
              disabled={run?.status === "running"}
              style={{
                padding: "9px 20px", borderRadius: 9, border: "none",
                background: "var(--accent)", color: "#000", fontWeight: 600, fontSize: 13,
                cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
              }}
            >
              {run?.status === "running"
                ? <><Loader2 size={14} className="animate-spin" /> Running…</>
                : <><Play size={14} /> Execute Agent</>
              }
            </button>
          </div>
        )}

        {/* Run output */}
        {run && (
          <div style={{
            borderRadius: 12, border: "1px solid var(--border)", overflow: "hidden",
          }}>
            {/* Steps header */}
            <button
              onClick={() => setExpanded(!expanded)}
              style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                width: "100%", padding: "12px 16px",
                background: "var(--bg3)", border: "none", cursor: "pointer",
                borderBottom: "1px solid var(--border)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600 }}>
                {run.status === "running" ? <Loader2 size={14} className="animate-spin" style={{ color: "var(--accent)" }} />
                  : run.status === "done" ? <CheckCircle2 size={14} style={{ color: "var(--green)" }} />
                  : <XCircle size={14} style={{ color: "var(--red)" }} />}
                Agent trace · {run.steps.length} steps
                {run.duration && <span style={{ color: "var(--text3)", fontWeight: 400 }}>({run.duration}s)</span>}
              </div>
              {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            {expanded && (
              <div style={{ padding: "10px 16px", background: "var(--bg2)", borderBottom: "1px solid var(--border)" }}>
                {run.steps.map((s, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "5px 0", fontSize: 12 }}>
                    {stepIcon(s.type)}
                    <div>
                      <div style={{ color: "var(--text2)" }}>{s.label}</div>
                      {s.detail && <div style={{ color: "var(--text3)", fontSize: 11, marginTop: 1 }}>{s.detail}</div>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Output */}
            {run.output && (
              <div style={{ padding: 16, background: "var(--bg)" }}>
                <div className="prose" style={{ fontSize: 13 }}>
                  {run.output.split("\n").map((line, i) => {
                    if (line.startsWith("## ")) return <h2 key={i} style={{ fontSize: 15, fontWeight: 700, margin: "12px 0 6px", color: "var(--text)" }}>{line.slice(3)}</h2>;
                    if (line.startsWith("### ")) return <h3 key={i} style={{ fontSize: 14, fontWeight: 600, margin: "10px 0 5px", color: "var(--text)" }}>{line.slice(4)}</h3>;
                    if (line.startsWith("**") && line.endsWith("**")) return <p key={i} style={{ fontWeight: 600, margin: "4px 0" }}>{line.slice(2,-2)}</p>;
                    if (line.startsWith("- ")) return <li key={i} style={{ marginLeft: 16, marginBottom: 3, color: "var(--text2)" }}>{line.slice(2)}</li>;
                    if (line.trim() === "") return <div key={i} style={{ height: 6 }} />;
                    return <p key={i} style={{ margin: "3px 0", color: "var(--text)", lineHeight: 1.7 }}>{line}</p>;
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

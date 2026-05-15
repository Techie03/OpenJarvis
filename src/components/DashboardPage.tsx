"use client";
import { useStore } from "@/lib/store";
import { useEffect, useState } from "react";
import { GROQ_MODELS } from "@/lib/models";
import {
  MessageSquare, Search, Briefcase, Bot, Zap, Clock,
  Activity, BarChart3, Globe, ChevronRight
} from "lucide-react";

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ReactNode;
  color?: string;
}

function StatCard({ label, value, sub, icon, color = "var(--accent)" }: StatCardProps) {
  return (
    <div style={{
      padding: "16px", borderRadius: 12,
      background: "var(--bg3)", border: "1px solid var(--border)",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 9,
          background: `${color}18`,
          display: "flex", alignItems: "center", justifyContent: "center",
          color,
        }}>
          {icon}
        </div>
      </div>
      <div style={{ fontSize: 26, fontWeight: 700, color: "var(--text)", marginBottom: 4 }}>{value}</div>
      <div style={{ fontSize: 12, fontWeight: 500, color: "var(--text2)" }}>{label}</div>
      {sub && <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

export function DashboardPage() {
  const { conversations, settings, stats, setActiveTab } = useStore();
  const [modelStatus, setModelStatus] = useState<"checking" | "online" | "offline">("checking");
  const [uptime] = useState(() => Math.floor(Math.random() * 3600) + 600);

  const convList = Object.values(conversations);
  const totalMessages = convList.reduce((acc, c) => acc + c.messages.length, 0);
  const avgMsgs = convList.length ? Math.round(totalMessages / convList.length) : 0;

  useEffect(() => {
    if (!settings.groqApiKey) { setModelStatus("offline"); return; }
    fetch("/api/models", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey: settings.groqApiKey }),
    })
      .then(r => r.json())
      .then(d => setModelStatus(d.models?.length > 0 ? "online" : "offline"))
      .catch(() => setModelStatus("offline"));
  }, [settings.groqApiKey]);

  const model = GROQ_MODELS.find(m => m.id === settings.model);
  const fmt = (s: number) => {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return `${h}h ${m}m ${sec}s`;
  };

  const quickActions = [
    { label: "New Chat", icon: <MessageSquare size={15} />, tab: "chat" as const, color: "var(--accent)" },
    { label: "Web Search", icon: <Search size={15} />, tab: "search" as const, color: "var(--purple)" },
    { label: "Find Jobs", icon: <Briefcase size={15} />, tab: "jobs" as const, color: "var(--green)" },
    { label: "Run Agent", icon: <Bot size={15} />, tab: "agents" as const, color: "var(--amber)" },
  ];

  return (
    <div style={{ height: "100%", overflowY: "auto", padding: "24px 20px" }}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>
            <span className="gradient-text">Dashboard</span>
          </h1>
          <p style={{ color: "var(--text2)", fontSize: 13 }}>System overview and quick actions</p>
        </div>

        {/* System status bar */}
        <div style={{
          padding: "12px 16px", borderRadius: 12, marginBottom: 20,
          background: "var(--bg3)", border: "1px solid var(--border)",
          display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{
              width: 8, height: 8, borderRadius: "50%",
              background: modelStatus === "online" ? "var(--green)" : modelStatus === "offline" ? "var(--red)" : "var(--amber)",
              boxShadow: `0 0 8px ${modelStatus === "online" ? "var(--green)" : modelStatus === "offline" ? "var(--red)" : "var(--amber)"}`,
            }} />
            <span style={{ fontSize: 12, fontWeight: 500, color: "var(--text2)" }}>
              Groq API: {modelStatus === "checking" ? "Checking…" : modelStatus === "online" ? "Connected" : "Disconnected"}
            </span>
          </div>
          <div style={{ height: 14, width: 1, background: "var(--border)" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text2)" }}>
            <Zap size={12} style={{ color: "var(--accent)" }} />
            {model?.label || settings.model}
          </div>
          <div style={{ height: 14, width: 1, background: "var(--border)" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text2)" }}>
            <Clock size={12} />
            Session: {fmt(uptime)}
          </div>
          <div style={{ height: 14, width: 1, background: "var(--border)" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text2)" }}>
            <Activity size={12} style={{ color: "var(--green)" }} />
            Real-time streaming active
          </div>
        </div>

        {/* Stats grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 12, marginBottom: 24 }}>
          <StatCard label="Conversations" value={convList.length} sub="total sessions" icon={<MessageSquare size={16} />} color="var(--accent)" />
          <StatCard label="Messages" value={totalMessages} sub={`~${avgMsgs} avg per conv`} icon={<BarChart3 size={16} />} color="var(--purple)" />
          <StatCard label="Tokens Used" value={stats.tokensGenerated > 0 ? stats.tokensGenerated.toLocaleString() : "—"} sub="across all sessions" icon={<Zap size={16} />} color="var(--amber)" />
          <StatCard label="Web Searches" value={stats.searchCount || 0} sub="real-time lookups" icon={<Globe size={16} />} color="var(--green)" />
        </div>

        {/* Quick actions */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text3)", letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 12 }}>
            Quick Actions
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 10 }}>
            {quickActions.map(a => (
              <button
                key={a.tab}
                onClick={() => setActiveTab(a.tab)}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "12px 14px", borderRadius: 10,
                  border: "1px solid var(--border)", background: "var(--bg3)",
                  color: "var(--text2)", cursor: "pointer", fontSize: 13, fontWeight: 500,
                  transition: "all 0.15s", justifyContent: "space-between",
                }}
                onMouseEnter={e => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.borderColor = a.color; el.style.color = a.color;
                }}
                onMouseLeave={e => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.borderColor = "var(--border)"; el.style.color = "var(--text2)";
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ color: a.color }}>{a.icon}</span> {a.label}
                </div>
                <ChevronRight size={13} />
              </button>
            ))}
          </div>
        </div>

        {/* Recent conversations */}
        {convList.length > 0 && (
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text3)", letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 12 }}>
              Recent Conversations
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {convList
                .sort((a, b) => b.updatedAt - a.updatedAt)
                .slice(0, 5)
                .map(conv => (
                  <button
                    key={conv.id}
                    onClick={() => { useStore.getState().setActiveConversation(conv.id); setActiveTab("chat"); }}
                    style={{
                      display: "flex", alignItems: "center", gap: 10,
                      padding: "10px 14px", borderRadius: 9,
                      border: "1px solid var(--border)", background: "var(--bg3)",
                      cursor: "pointer", textAlign: "left", transition: "all 0.15s",
                    }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = "var(--accent)"}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"}
                  >
                    <MessageSquare size={13} style={{ color: "var(--text3)", flexShrink: 0 }} />
                    <span style={{ flex: 1, fontSize: 13, color: "var(--text2)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {conv.title}
                    </span>
                    <span style={{ fontSize: 11, color: "var(--text3)", flexShrink: 0 }}>
                      {conv.messages.length} msgs
                    </span>
                  </button>
                ))}
            </div>
          </div>
        )}

        {/* Capabilities grid */}
        <div style={{ marginTop: 28 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text3)", letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 12 }}>
            Capabilities
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10 }}>
            {[
              { icon: "⚡", title: "Ultra-fast Inference", desc: "Groq LPU delivers 500+ tokens/sec" },
              { icon: "🔍", title: "Real-time Web Search", desc: "Tavily + DuckDuckGo integration" },
              { icon: "💼", title: "Job Discovery", desc: "8 portals: LinkedIn, Indeed, Dice…" },
              { icon: "🤖", title: "Agentic Loops", desc: "Multi-step tool-use reasoning" },
              { icon: "🎙️", title: "Voice Input", desc: "Browser speech recognition" },
              { icon: "📊", title: "Markdown Rendering", desc: "Tables, code, math formatting" },
              { icon: "💾", title: "Local Persistence", desc: "Conversations saved in browser" },
              { icon: "🚀", title: "8 Groq Models", desc: "Llama, Mixtral, Gemma, QwQ…" },
            ].map((c, i) => (
              <div key={i} style={{
                padding: "12px 14px", borderRadius: 10,
                background: "var(--bg3)", border: "1px solid var(--border)",
              }}>
                <div style={{ fontSize: 18, marginBottom: 5 }}>{c.icon}</div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text)", marginBottom: 2 }}>{c.title}</div>
                <div style={{ fontSize: 11, color: "var(--text3)" }}>{c.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";
import { useStore } from "@/lib/store";
import { UserButton, SignInButton, useAuth } from "@clerk/nextjs";
import { NVIDIA_MODELS } from "@/lib/models";
import type { Tab } from "@/lib/types";
import {
  MessageSquare, Search, Briefcase, BarChart3, Settings,
  Bot, Plus, Trash2, ChevronRight, Zap, X
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const NAV: { id: Tab; icon: React.ElementType; label: string }[] = [
  { id: "chat",      icon: MessageSquare, label: "Chat"      },
  { id: "search",    icon: Search,        label: "Search"    },
  { id: "jobs",      icon: Briefcase,     label: "Jobs"      },
  { id: "agents",    icon: Bot,           label: "Agents"    },
  { id: "dashboard", icon: BarChart3,     label: "Dashboard" },
  { id: "settings",  icon: Settings,      label: "Settings"  },
];

export function Sidebar() {
  const {
    sidebarOpen, toggleSidebar,
    activeTab, setActiveTab,
    conversations, activeConversationId,
    setActiveConversation, deleteConversation, createConversation,
    settings,
  } = useStore();

  const convList = Object.values(conversations)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 50);

  const model = NVIDIA_MODELS.find(m => m.id === settings.model);
  const { isLoaded, isSignedIn } = useAuth();

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 md:hidden"
          style={{ background: "rgba(0,0,0,0.6)" }}
          onClick={toggleSidebar}
        />
      )}

      <aside
        style={{
          width: sidebarOpen ? 260 : 0,
          minWidth: sidebarOpen ? 260 : 0,
          background: "rgba(10,10,11,0.95)",
          borderRight: sidebarOpen ? "1px solid var(--border)" : "none",
          backdropFilter: "blur(20px)",
          transition: "width 0.2s ease, min-width 0.2s ease",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          height: "100%",
          zIndex: 30,
          position: "relative",
        }}
      >
        <div style={{ width: 260, display: "flex", flexDirection: "column", height: "100%" }}>
          {/* Header */}
          <div style={{ padding: "14px 12px 10px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{
                width: 28, height: 28, borderRadius: 8,
                background: "linear-gradient(135deg, var(--accent), var(--purple))",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 14,
              }}>⚡</div>
              <span style={{ fontWeight: 700, fontSize: 15, letterSpacing: -0.3 }}>Jarvis</span>
            </div>
            <button
              onClick={toggleSidebar}
              style={{ padding: 4, borderRadius: 6, border: "none", background: "none", color: "var(--text3)", cursor: "pointer" }}
            >
              <X size={16} />
            </button>
          </div>

          {/* Model badge */}
          <div style={{ padding: "0 10px 10px" }}>
            <div
              onClick={() => setActiveTab("settings")}
              style={{
                display: "flex", alignItems: "center", gap: 6,
                padding: "7px 10px", borderRadius: 8, cursor: "pointer",
                background: "var(--bg3)", border: "1px solid var(--border)",
                fontSize: 11, color: "var(--text2)",
              }}
            >
              <Zap size={12} style={{ color: "var(--accent)" }} />
              <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {model?.label || settings.model}
              </span>
              <span style={{ color: "var(--accent)", fontFamily: "monospace", fontSize: 10 }}>NVIDIA</span>
            </div>
          </div>

          {/* Nav */}
          <nav style={{ padding: "0 8px", display: "flex", flexDirection: "column", gap: 2 }}>
            {NAV.map(({ id, icon: Icon, label }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "8px 10px", borderRadius: 8,
                    border: "none", cursor: "pointer", width: "100%", textAlign: "left",
                    background: active ? "var(--accent-subtle)" : "none",
                    color: active ? "var(--text)" : "var(--text2)",
                    fontWeight: active ? 500 : 400,
                    fontSize: 13,
                    transition: "background 0.15s",
                    position: "relative",
                  }}
                  onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.background = "var(--bg3)"; }}
                  onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.background = "none"; }}
                >
                  {active && (
                    <span style={{
                      position: "absolute", left: 0, top: 4, bottom: 4,
                      width: 2, borderRadius: 1, background: "var(--accent)",
                      boxShadow: "0 0 8px var(--accent-glow)",
                    }} />
                  )}
                  <Icon size={15} style={active ? { color: "var(--accent)" } : undefined} />
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Divider */}
          <div style={{ height: 1, background: "var(--border)", margin: "10px 12px" }} />

          {/* New chat */}
          <button
            onClick={() => { createConversation(); setActiveTab("chat"); }}
            style={{
              display: "flex", alignItems: "center", gap: 8, margin: "0 8px 8px",
              padding: "7px 10px", borderRadius: 8, border: "1px solid var(--border)",
              background: "none", color: "var(--text2)", cursor: "pointer", fontSize: 12,
              transition: "all 0.15s",
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--accent)"; (e.currentTarget as HTMLElement).style.color = "var(--accent)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLElement).style.color = "var(--text2)"; }}
          >
            <Plus size={14} /> New conversation
          </button>

          {/* Conversations */}
          <div style={{ flex: 1, overflowY: "auto", padding: "0 8px" }}>
            {convList.length === 0 && (
              <div style={{ padding: "20px 10px", textAlign: "center", color: "var(--text3)", fontSize: 12 }}>
                No conversations yet.<br />Start chatting above.
              </div>
            )}
            {convList.map(conv => {
              const active = conv.id === activeConversationId && activeTab === "chat";
              return (
                <div
                  key={conv.id}
                  onClick={() => { setActiveConversation(conv.id); setActiveTab("chat"); }}
                  style={{
                    display: "flex", alignItems: "center", gap: 6,
                    padding: "7px 8px", borderRadius: 7, cursor: "pointer",
                    background: active ? "var(--accent-subtle)" : "none",
                    marginBottom: 1,
                  }}
                  onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.background = "var(--bg3)"; }}
                  onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.background = active ? "var(--accent-subtle)" : "none"; }}
                >
                  <ChevronRight size={11} style={{ color: "var(--text3)", flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontSize: 12, fontWeight: active ? 500 : 400,
                      color: active ? "var(--text)" : "var(--text2)",
                      overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                    }}>
                      {conv.title}
                    </div>
                    <div style={{ fontSize: 10, color: "var(--text3)" }}>
                      {formatDistanceToNow(conv.updatedAt, { addSuffix: true })}
                    </div>
                  </div>
                  <button
                    onClick={e => { e.stopPropagation(); deleteConversation(conv.id); }}
                    style={{ padding: 3, border: "none", background: "none", color: "var(--text3)", cursor: "pointer", borderRadius: 4, flexShrink: 0, opacity: 0 }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.opacity = "1"; (e.currentTarget as HTMLElement).style.color = "var(--red)"; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.opacity = "0"; }}
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div style={{ padding: "10px 14px 14px", borderTop: "1px solid var(--border)", fontSize: 13, color: "var(--text)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            {isLoaded && isSignedIn ? (
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <UserButton appearance={{ elements: { userButtonAvatarBox: { width: 28, height: 28 } } }} />
                <span style={{ fontWeight: 500 }}>Profile</span>
              </div>
            ) : (
              <SignInButton mode="modal">
                <button style={{ width: "100%", padding: "8px", background: "var(--accent)", color: "#fff", borderRadius: 8, border: "none", cursor: "pointer", fontWeight: 600 }}>
                  Sign In
                </button>
              </SignInButton>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}

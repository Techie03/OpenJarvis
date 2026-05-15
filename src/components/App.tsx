"use client";
import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { Sidebar } from "@/components/Sidebar";
import { ChatPage } from "@/components/ChatPage";
import { SearchPage } from "@/components/SearchPage";
import { JobsPage } from "@/components/JobsPage";
import { AgentsPage } from "@/components/AgentsPage";
import { DashboardPage } from "@/components/DashboardPage";
import { SettingsPage } from "@/components/SettingsPage";
import { Menu, Zap } from "lucide-react";

const TAB_LABELS: Record<string, string> = {
  chat: "Chat",
  search: "Web Search",
  jobs: "Job Discovery",
  agents: "AI Agents",
  dashboard: "Dashboard",
  settings: "Settings",
};

export function App() {
  const {
    activeTab, sidebarOpen, toggleSidebar,
    activeConversationId, createConversation,
    settings,
  } = useStore();

  // Ensure there's always at least one conversation
  useEffect(() => {
    if (!activeConversationId) createConversation();
  }, [activeConversationId, createConversation]);

  const Content = () => {
    switch (activeTab) {
      case "chat":      return <ChatPage />;
      case "search":    return <SearchPage />;
      case "jobs":      return <JobsPage />;
      case "agents":    return <AgentsPage />;
      case "dashboard": return <DashboardPage />;
      case "settings":  return <SettingsPage />;
      default:          return <ChatPage />;
    }
  };

  return (
    <div style={{
      display: "flex", height: "100vh", overflow: "hidden",
      background: "var(--bg)",
    }}>
      {/* Sidebar */}
      <Sidebar />

      {/* Main content */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, overflow: "hidden" }}>
        {/* Top bar */}
        <div style={{
          display: "flex", alignItems: "center", gap: 10,
          padding: "0 16px", height: 52, flexShrink: 0,
          borderBottom: "1px solid var(--border)",
          background: "rgba(10,10,11,0.8)",
          backdropFilter: "blur(20px)",
        }}>
          <button
            onClick={toggleSidebar}
            style={{
              padding: 7, borderRadius: 7, border: "none",
              background: "none", color: "var(--text3)",
              cursor: "pointer", flexShrink: 0,
            }}
            title="Toggle sidebar"
          >
            <Menu size={17} />
          </button>

          <div style={{ flex: 1, fontSize: 14, fontWeight: 600, color: "var(--text)" }}>
            {TAB_LABELS[activeTab]}
          </div>

          {/* Groq badge */}
          <div style={{
            display: "flex", alignItems: "center", gap: 5,
            padding: "4px 10px", borderRadius: 20,
            background: settings.groqApiKey ? "rgba(0,212,255,0.08)" : "rgba(239,68,68,0.08)",
            border: `1px solid ${settings.groqApiKey ? "rgba(0,212,255,0.2)" : "rgba(239,68,68,0.2)"}`,
            fontSize: 11, color: settings.groqApiKey ? "var(--accent)" : "var(--red)",
            cursor: settings.groqApiKey ? "default" : "pointer",
          }}
            onClick={() => { if (!settings.groqApiKey) useStore.getState().setActiveTab("settings"); }}
          >
            <Zap size={11} />
            {settings.groqApiKey ? "Groq Active" : "Add API Key"}
          </div>

          {/* Live indicator */}
          <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "var(--text3)" }}>
            <div style={{
              width: 6, height: 6, borderRadius: "50%",
              background: "var(--green)",
              boxShadow: "0 0 6px var(--green)",
              animation: "pulse 2s ease-in-out infinite",
            }} />
            Live
          </div>
        </div>

        {/* Page content */}
        <div style={{ flex: 1, overflow: "hidden" }}>
          <Content />
        </div>
      </div>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
        @keyframes bounce { 0%,80%,100%{transform:translateY(0);opacity:0.4} 40%{transform:translateY(-6px);opacity:1} }
      `}</style>
    </div>
  );
}

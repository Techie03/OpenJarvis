import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Conversation, ChatMessage, GroqModel, SystemStats, Tab, JobResult, SearchResult } from './types';

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

interface StreamState {
  isStreaming: boolean;
  content: string;
  messageId: string | null;
}

interface Settings {
  groqApiKey: string;
  tavilyApiKey: string;
  model: string;
  theme: 'dark' | 'light' | 'system';
  ttsEnabled: boolean;
  streamingEnabled: boolean;
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
}

interface AppState {
  // Conversations
  conversations: Record<string, Conversation>;
  activeConversationId: string | null;

  // Streaming
  streamState: StreamState;

  // Models
  models: GroqModel[];
  modelsLoading: boolean;

  // UI
  sidebarOpen: boolean;
  activeTab: Tab;
  agentPanelOpen: boolean;

  // Settings
  settings: Settings;

  // Stats
  stats: SystemStats;

  // Search results cache
  lastSearchResults: SearchResult[];
  lastJobResults: JobResult[];

  // Actions
  createConversation: (model?: string) => string;
  setActiveConversation: (id: string) => void;
  deleteConversation: (id: string) => void;
  addMessage: (conversationId: string, msg: ChatMessage) => void;
  updateMessage: (conversationId: string, msgId: string, patch: Partial<ChatMessage>) => void;
  setStreamState: (s: Partial<StreamState>) => void;
  setModels: (m: GroqModel[]) => void;
  setModelsLoading: (v: boolean) => void;
  setSidebarOpen: (v: boolean) => void;
  toggleSidebar: () => void;
  setActiveTab: (t: Tab) => void;
  setAgentPanelOpen: (v: boolean) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  updateStats: (patch: Partial<SystemStats>) => void;
  setLastSearchResults: (r: SearchResult[]) => void;
  setLastJobResults: (r: JobResult[]) => void;
  getActiveMessages: () => ChatMessage[];
  updateConversationTitle: (id: string, title: string) => void;
}

const DEFAULT_SETTINGS: Settings = {
  groqApiKey: '', // Legacy
  tavilyApiKey: '', // Legacy
  model: 'meta/llama-3.1-70b-instruct',
  theme: 'dark',
  ttsEnabled: true,
  streamingEnabled: true,
  systemPrompt: `You are Jarvis, an elite AI assistant — real-time, tool-augmented, and running on Groq's ultra-fast inference. You can search the web, find jobs, write code, analyze data, and hold extended strategic conversations. Be direct, precise, and genuinely helpful. When you use tools, explain what you found. Format with markdown when helpful.`,
  temperature: 0.7,
  maxTokens: 4096,
};

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      conversations: {},
      activeConversationId: null,
      streamState: { isStreaming: false, content: '', messageId: null },
      models: [],
      modelsLoading: false,
      sidebarOpen: true,
      activeTab: 'chat',
      agentPanelOpen: false,
      settings: DEFAULT_SETTINGS,
      stats: { tokensGenerated: 0, totalCost: 0, avgLatency: 0, searchCount: 0, conversationCount: 0 },
      lastSearchResults: [],
      lastJobResults: [],

      createConversation: (model) => {
        const id = genId();
        const { settings } = get();
        const conv: Conversation = {
          id,
          title: 'New conversation',
          messages: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
          model: model || settings.model,
        };
        set(s => ({
          conversations: { ...s.conversations, [id]: conv },
          activeConversationId: id,
        }));
        get().updateStats({ conversationCount: get().stats.conversationCount + 1 });
        return id;
      },

      setActiveConversation: (id) => set({ activeConversationId: id }),

      deleteConversation: (id) => {
        set(s => {
          const convs = { ...s.conversations };
          delete convs[id];
          const ids = Object.keys(convs);
          return {
            conversations: convs,
            activeConversationId: s.activeConversationId === id ? (ids[0] ?? null) : s.activeConversationId,
          };
        });
      },

      addMessage: (conversationId, msg) => {
        set(s => {
          const conv = s.conversations[conversationId];
          if (!conv) return s;
          return {
            conversations: {
              ...s.conversations,
              [conversationId]: {
                ...conv,
                messages: [...conv.messages, msg],
                updatedAt: Date.now(),
              },
            },
          };
        });
      },

      updateMessage: (conversationId, msgId, patch) => {
        set(s => {
          const conv = s.conversations[conversationId];
          if (!conv) return s;
          return {
            conversations: {
              ...s.conversations,
              [conversationId]: {
                ...conv,
                messages: conv.messages.map(m => m.id === msgId ? { ...m, ...patch } : m),
              },
            },
          };
        });
      },

      updateConversationTitle: (id, title) => {
        set(s => {
          const conv = s.conversations[id];
          if (!conv) return s;
          return { conversations: { ...s.conversations, [id]: { ...conv, title } } };
        });
      },

      setStreamState: (patch) => set(s => ({ streamState: { ...s.streamState, ...patch } })),
      setModels: (models) => set({ models }),
      setModelsLoading: (v) => set({ modelsLoading: v }),
      setSidebarOpen: (v) => set({ sidebarOpen: v }),
      toggleSidebar: () => set(s => ({ sidebarOpen: !s.sidebarOpen })),
      setActiveTab: (t) => set({ activeTab: t }),
      setAgentPanelOpen: (v) => set({ agentPanelOpen: v }),
      updateSettings: (patch) => set(s => ({ settings: { ...s.settings, ...patch } })),
      updateStats: (patch) => set(s => ({ stats: { ...s.stats, ...patch } })),
      setLastSearchResults: (r) => set({ lastSearchResults: r }),
      setLastJobResults: (r) => set({ lastJobResults: r }),

      getActiveMessages: () => {
        const { activeConversationId, conversations } = get();
        if (!activeConversationId) return [];
        return conversations[activeConversationId]?.messages ?? [];
      },
    }),
    {
      name: 'jarvis-store',
      partialize: (s) => ({
        conversations: s.conversations,
        activeConversationId: s.activeConversationId,
        settings: s.settings,
        stats: s.stats,
        sidebarOpen: s.sidebarOpen,
      }),
    }
  )
);

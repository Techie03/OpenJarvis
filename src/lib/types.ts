export type Role = 'user' | 'assistant' | 'system' | 'tool';

export interface ToolCall {
  id: string;
  name: string;
  arguments: string;
  result?: string;
  status?: 'running' | 'done' | 'error';
}

export interface ChatMessage {
  id: string;
  role: Role;
  content: string;
  timestamp: number;
  model?: string;
  toolCalls?: ToolCall[];
  tokens?: number;
  latencyMs?: number;
  sources?: SearchResult[];
  jobResults?: JobResult[];
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
  model: string;
}

export interface GroqModel {
  id: string;
  owned_by: string;
  context_window: number;
  created: number;
}

export interface SearchResult {
  title: string;
  url: string;
  content: string;
  score?: number;
  publishedDate?: string;
}

export interface JobResult {
  id: string;
  title: string;
  company: string;
  location: string;
  salary?: string;
  type?: string;
  description: string;
  url: string;
  portal: string;
  postedAt?: string;
  remote?: boolean;
}

export interface AgentStep {
  id: string;
  type: 'think' | 'tool_call' | 'search' | 'job_search' | 'result' | 'error';
  label: string;
  detail?: string;
  timestamp: number;
  duration?: number;
}

export interface SystemStats {
  tokensGenerated: number;
  totalCost: number;
  avgLatency: number;
  searchCount: number;
  conversationCount: number;
}

export type Tab = 'chat' | 'search' | 'jobs' | 'agents' | 'dashboard' | 'settings';

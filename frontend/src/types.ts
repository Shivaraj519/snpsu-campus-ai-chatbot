export interface SourceCitation {
  title: string;
  category: string;
  url: string;
  source_type: string;
  score: number;
  snippet: string;
}

export interface DecisionMeta {
  strategy: string;
  used_web_search: boolean;
  used_llm: boolean;
  sources_checked: number;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender: 'user' | 'assistant';
  content: string;
  thinking?: string;
  decision_meta?: DecisionMeta;
  sources?: SourceCitation[];
  confidence?: number;
  helpful?: number | null;
  timestamp?: string;
  suggestions?: string[];
  isStreaming?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  created_at?: string;
  updated_at?: string;
}

export interface KnowledgeDocument {
  id: string;
  title: string;
  source_type: string;
  source_url: string;
  chunk_count: number;
  content_length: number;
  added_at?: string;
  category?: string;
  is_system?: boolean;
}

export interface AdminStats {
  total_queries: number;
  total_conversations: number;
  total_chunks: number;
  unanswered_count: number;
  satisfaction_rate: number;
  helpful_count: number;
  unhelpful_count: number;
  category_breakdown: Array<{ category: string; cnt: number }>;
  frequent_faqs: Array<{ content: string; cnt: number }>;
}

export interface UnansweredQuery {
  id: number;
  query: string;
  asked_at: string;
  status: 'pending' | 'resolved';
  resolved_answer?: string;
}

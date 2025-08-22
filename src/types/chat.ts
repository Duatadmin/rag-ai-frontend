export interface Source {
  chunk_id: string
  content: string
  relevance_score: number
  document_id?: string
  filename?: string
  chunk_index?: number
}

export interface Citation {
  source_id: string
  loc: string
}

export interface TimingBreakdown {
  retrieval_time_ms?: number
  generation_time_ms?: number
  rewrite_time_ms?: number
  rerank_time_ms?: number
  verification_time_ms?: number
}

export interface VerificationResult {
  supported: boolean
  problems: string[]
  missing_citations: string[]
  confidence: 'high' | 'medium' | 'low'
  verification_method: string
}

export interface ChatMessage {
  id: string
  content: string
  isUser: boolean
  timestamp: Date
  sources?: Source[]
  responseTimeMs?: number
  citations?: Citation[]
  confidence?: 'high' | 'medium' | 'low'
  verification?: VerificationResult
  timingBreakdown?: TimingBreakdown
}

export interface EnhancedMessageProps {
  message: ChatMessage
  showDetails?: boolean
}
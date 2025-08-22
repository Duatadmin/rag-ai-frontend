import api from './api'
import { retryWithBackoff } from '../utils/errorHandler'

export interface ChatRequest {
  message: string
  session_id: string
}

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

export interface ChatResponse {
  response: string
  sources: Source[]
  response_time_ms: number
  citations?: Citation[]
  confidence?: 'high' | 'medium' | 'low'
  verification?: VerificationResult
  timing_breakdown?: TimingBreakdown
  model_provider?: string
  model_name?: string
}

export const chatService = {
  sendMessage: async (
    message: string, 
    sessionId: string,
    onRetry?: (attempt: number, delay: number) => void
  ): Promise<ChatResponse> => {
    if (!message || message.trim().length === 0) {
      throw new Error('Message cannot be empty')
    }

    if (message.length > 2000) {
      throw new Error('Message exceeds 2000 character limit')
    }

    if (!sessionId) {
      throw new Error('Session ID is required')
    }

    // Use retry logic for transient failures
    return retryWithBackoff(
      async () => {
        const { data } = await api.post<ChatResponse>('/api/chat', {
          message: message.trim(),
          session_id: sessionId,
        }, {
          timeout: 60000, // 60 seconds for chat completions
        })
        return data
      },
      {
        maxRetries: 3,
        initialDelay: 1000,
        maxDelay: 4000,
        onRetry,
      }
    )
  },
}

export default chatService

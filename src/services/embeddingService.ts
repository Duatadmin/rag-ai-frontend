import api from './api'

export interface EmbeddingStatus {
  session_id: string
  has_documents: boolean
  document_count: number
  documents: Array<{
    id: string
    filename: string
    processed: boolean
    size_bytes: number
  }>
  has_embeddings: boolean
  embedding_count: number
  all_processed: boolean
  collection_exists: boolean
  collection_name: string
  ready_for_chat: boolean
}

export interface SessionInfo {
  session_id: string
  collection_name: string
  embedding_count: number
  created_at: string
  has_embeddings?: boolean  // Make this optional for backward compatibility
}

export interface SessionsListResponse {
  sessions: SessionInfo[]
  total_sessions: number
  sessions_with_data: number
}

class EmbeddingService {
  async listSessions(): Promise<SessionsListResponse> {
    try {
      const response = await api.get<SessionsListResponse>('/api/embeddings/sessions')
      return response.data
    } catch (error) {
      console.error('Failed to list sessions:', error)
      throw error
    }
  }

  async checkStatus(sessionId: string): Promise<EmbeddingStatus> {
    try {
      const response = await api.get<EmbeddingStatus>(`/api/embeddings/status/${sessionId}`)
      return response.data
    } catch (error) {
      console.error('Failed to check embedding status:', error)
      throw error
    }
  }

  async clearEmbeddings(sessionId: string): Promise<void> {
    try {
      await api.delete(`/api/embeddings/clear/${sessionId}`)
    } catch (error) {
      console.error('Failed to clear embeddings:', error)
      throw error
    }
  }
}

export default new EmbeddingService()
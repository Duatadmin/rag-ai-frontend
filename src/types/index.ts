export interface User {
  id: string
  sessionId: string
}

export interface Message {
  id: string
  content: string
  isUser: boolean
  timestamp: Date
  documents?: Document[]
}

export interface Document {
  id: string
  filename: string
  content: string
  source: string
  uploadedAt: Date
}

export interface Session {
  id: string
  createdAt: Date
  lastActivity: Date
  documentCount: number
}

export interface ApiError {
  message: string
  code?: string
  details?: unknown
}

import { useState, useCallback } from 'react'
import { useSession } from '../contexts/SessionContext'
import chatService, { ChatResponse } from '../services/chatService'
import type { ChatMessage } from '../types/chat'

// Convert ChatResponse to ChatMessage format
const createChatMessage = (response: ChatResponse, isUser: boolean = false): ChatMessage => {
  return {
    id: crypto.randomUUID(),
    content: response.response,
    isUser,
    timestamp: new Date(),
    sources: response.sources,
    responseTimeMs: response.response_time_ms,
    citations: response.citations,
    confidence: response.confidence,
    verification: response.verification,
    timingBreakdown: response.timing_breakdown,
  }
}

// Legacy format function for compatibility with react-chatbotify
const formatEnhancedResponse = (response: ChatResponse): string => {
  let formatted = ''
  
  // Clean the main response - extract and process it
  let cleanedResponse = response.response
  
  // Remove citation patterns like [source_id:location] from inline text
  cleanedResponse = cleanedResponse.replace(/\[([^:\]]+:[^\]]+)\]/g, '')
  
  // Process markdown formatting for better display with simpler HTML
  // Convert ### headers
  cleanedResponse = cleanedResponse.replace(/^###\s+(.+)$/gm, '<br/><b style="font-size: 1.1em; color: #1f2937;">$1</b><br/>')
  // Convert ## headers  
  cleanedResponse = cleanedResponse.replace(/^##\s+(.+)$/gm, '<br/><b style="font-size: 1.2em; color: #111827;">$1</b><br/>')
  // Convert bullet points
  cleanedResponse = cleanedResponse.replace(/^[-•]\s+(.+)$/gm, '• $1<br/>')
  // Convert bold text
  cleanedResponse = cleanedResponse.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
  // Convert italic text
  cleanedResponse = cleanedResponse.replace(/\*([^*]+)\*/g, '<i>$1</i>')
  // Convert line breaks
  cleanedResponse = cleanedResponse.replace(/\n\n/g, '<br/><br/>')
  cleanedResponse = cleanedResponse.replace(/\n/g, '<br/>')
  
  // Main answer section
  formatted += cleanedResponse
  formatted += '<br/><br/>'
  
  // Citations section
  if (response.citations && response.citations.length > 0) {
    formatted += '<div style="border-top: 1px solid #d1d5db; padding-top: 12px; margin-top: 12px;">'
    formatted += '<b style="color: #374151; font-size: 0.9em;">📚 Citations</b><br/>'
    
    const uniqueCitations = Array.from(new Map(
      response.citations.map(c => [`${c.source_id}:${c.loc}`, c])
    ).values())
    
    uniqueCitations.forEach(citation => {
      formatted += `<span style="display: inline-block; margin: 2px; padding: 2px 6px; background: #dbeafe; color: #1d4ed8; font-size: 0.85em; border-radius: 4px;">`
      formatted += `[${citation.source_id}:${citation.loc}]`
      formatted += `</span>`
    })
    formatted += '</div>'
  }
  
  // Sources section with excerpts
  if (response.sources && response.sources.length > 0) {
    formatted += '<br/>'
    formatted += '<details style="margin-top: 12px; cursor: pointer;">'
    formatted += `<summary style="color: #4b5563; font-size: 0.9em; font-weight: 500;">📄 Source Excerpts (${response.sources.length})</summary>`
    formatted += '<div style="margin-top: 8px;">'
    
    response.sources.forEach((source, index) => {
      formatted += '<div style="padding: 8px; background: #f9fafb; border-radius: 4px; margin-bottom: 8px; font-size: 0.85em;">'
      formatted += `<div style="font-weight: 600; color: #374151;">`
      formatted += `${source.filename || 'Document'} - Chunk ${source.chunk_index ?? index + 1}`
      formatted += ` <span style="color: #10b981;">(${(source.relevance_score * 100).toFixed(0)}% relevant)</span>`
      formatted += `</div>`
      formatted += `<div style="margin-top: 4px; color: #6b7280;">`
      formatted += source.content.substring(0, 150)
      formatted += source.content.length > 150 ? '...' : ''
      formatted += '</div>'
      formatted += '</div>'
    })
    
    formatted += '</div>'
    formatted += '</details>'
  }
  
  // Metadata section (confidence and verification)
  formatted += '<div style="border-top: 1px solid #e5e7eb; padding-top: 12px; margin-top: 12px; display: flex; justify-content: space-between; align-items: center; font-size: 0.85em;">'
  
  // Confidence badge
  if (response.confidence) {
    const confidenceStyles = {
      high: 'background: #d1fae5; color: #065f46;',
      medium: 'background: #fef3c7; color: #92400e;',
      low: 'background: #fee2e2; color: #991b1b;'
    }
    formatted += `<span style="padding: 2px 8px; border-radius: 4px; ${confidenceStyles[response.confidence]}">`
    formatted += `Confidence: ${response.confidence.toUpperCase()}`
    formatted += '</span>'
  }
  
  // Verification status
  if (response.verification) {
    const verificationIcon = response.verification.supported ? '✓' : '⚠'
    const verificationColor = response.verification.supported ? '#10b981' : '#f59e0b'
    formatted += `<span style="color: ${verificationColor};">`
    formatted += `${verificationIcon} ${response.verification.supported ? 'Verified' : 'Needs Review'}`
    formatted += '</span>'
  }
  
  // Response time
  if (response.response_time_ms) {
    formatted += `<span style="color: #6b7280;">⏱ ${(response.response_time_ms / 1000).toFixed(1)}s</span>`
  }
  
  formatted += '</div>'
  
  // Detailed timing (collapsible)
  if (response.timing_breakdown) {
    formatted += '<details style="margin-top: 8px; cursor: pointer;">'
    formatted += '<summary style="font-size: 0.75em; color: #9ca3af;">Performance Details</summary>'
    formatted += '<div style="margin-top: 4px; font-size: 0.75em; color: #6b7280;">'
    
    const timing = response.timing_breakdown
    if (timing.rewrite_time_ms) {
      formatted += `• Query Expansion: ${(timing.rewrite_time_ms / 1000).toFixed(2)}s<br/>`
    }
    if (timing.retrieval_time_ms) {
      formatted += `• Retrieval: ${(timing.retrieval_time_ms / 1000).toFixed(2)}s<br/>`
    }
    if (timing.rerank_time_ms) {
      formatted += `• Reranking: ${(timing.rerank_time_ms / 1000).toFixed(2)}s<br/>`
    }
    if (timing.generation_time_ms) {
      formatted += `• Generation: ${(timing.generation_time_ms / 1000).toFixed(2)}s<br/>`
    }
    if (timing.verification_time_ms) {
      formatted += `• Verification: ${(timing.verification_time_ms / 1000).toFixed(2)}s<br/>`
    }
    
    formatted += '</div>'
    formatted += '</details>'
  }
  
  return formatted
}


export const useChat = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { sessionId } = useSession()

  const sendMessage = useCallback(
    async (content: string): Promise<string> => {
      if (!sessionId) {
        const errorMsg = 'No active session. Please upload a document first.'
        setError(errorMsg)
        return errorMsg
      }

      const userMessage: ChatMessage = {
        id: crypto.randomUUID(),
        content,
        isUser: true,
        timestamp: new Date(),
      }

      setMessages(prev => [...prev, userMessage])
      setIsLoading(true)
      setError(null)

      try {
        const response = await chatService.sendMessage(content, sessionId)

        const botMessage = createChatMessage(response, false)
        setMessages(prev => [...prev, botMessage])

        // Format the enhanced response
        let fullResponse = formatEnhancedResponse(response)
        return fullResponse
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Failed to send message'
        console.error('Error sending message:', error)
        setError(errorMessage)

        const errorBotMessage: ChatMessage = {
          id: crypto.randomUUID(),
          content: `Error: ${errorMessage}`,
          isUser: false,
          timestamp: new Date(),
        }

        setMessages(prev => [...prev, errorBotMessage])
        return `Error: ${errorMessage}`
      } finally {
        setIsLoading(false)
      }
    },
    [sessionId]
  )

  const clearMessages = useCallback(() => {
    setMessages([])
    setError(null)
  }, [])

  return {
    messages,
    sendMessage,
    clearMessages,
    isLoading,
    error,
  }
}

export default useChat

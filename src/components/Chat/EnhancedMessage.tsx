import React, { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { ChevronDown, ChevronUp, Clock, CheckCircle, AlertTriangle, BookOpen, Zap, FileText } from 'lucide-react'
import clsx from 'clsx'
import type { ChatMessage, Citation, Source, TimingBreakdown, VerificationResult } from '../../types/chat'

interface EnhancedMessageProps {
  message: ChatMessage
}

// Citation badges component
const CitationBadges: React.FC<{ citations: Citation[] }> = ({ citations }) => {
  if (!citations || citations.length === 0) return null

  const uniqueCitations = Array.from(
    new Map(citations.map(c => [`${c.source_id}:${c.loc}`, c])).values()
  )

  return (
    <div className="mt-4 pt-4 border-t border-gray-200">
      <div className="flex items-center gap-2 mb-2">
        <BookOpen className="w-4 h-4 text-gray-600" />
        <span className="text-sm font-medium text-gray-700">Citations</span>
      </div>
      <div className="flex flex-wrap gap-1">
        {uniqueCitations.map((citation, idx) => (
          <span
            key={idx}
            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 hover:bg-blue-200 transition-colors"
          >
            {citation.source_id}:{citation.loc}
          </span>
        ))}
      </div>
    </div>
  )
}

// Source excerpts component
const SourceExcerpts: React.FC<{ sources: Source[] }> = ({ sources }) => {
  const [isExpanded, setIsExpanded] = useState(false)

  if (!sources || sources.length === 0) return null

  return (
    <div className="mt-4">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
      >
        <FileText className="w-4 h-4" />
        <span>Source Excerpts ({sources.length})</span>
        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>
      
      {isExpanded && (
        <div className="mt-3 space-y-2">
          {sources.map((source, idx) => (
            <div
              key={idx}
              className="p-3 bg-gray-50 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="font-medium text-sm text-gray-900">
                  {source.filename || 'Document'} - Chunk {source.chunk_index ?? idx + 1}
                </div>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                  {(source.relevance_score * 100).toFixed(0)}% relevant
                </span>
              </div>
              <p className="text-sm text-gray-600 line-clamp-3">
                {source.content}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// Confidence indicator component
const ConfidenceIndicator: React.FC<{ level?: 'high' | 'medium' | 'low' }> = ({ level }) => {
  if (!level) return null

  const configs = {
    high: { bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-200' },
    medium: { bg: 'bg-yellow-100', text: 'text-yellow-800', border: 'border-yellow-200' },
    low: { bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-200' }
  }

  const config = configs[level]

  return (
    <span className={clsx(
      'inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium border',
      config.bg, config.text, config.border
    )}>
      Confidence: {level.toUpperCase()}
    </span>
  )
}

// Verification status component
const VerificationStatus: React.FC<{ verification?: VerificationResult }> = ({ verification }) => {
  if (!verification) return null

  return (
    <span className={clsx(
      'inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium',
      verification.supported
        ? 'text-green-700 bg-green-50'
        : 'text-amber-700 bg-amber-50'
    )}>
      {verification.supported ? (
        <>
          <CheckCircle className="w-3.5 h-3.5" />
          Verified
        </>
      ) : (
        <>
          <AlertTriangle className="w-3.5 h-3.5" />
          Needs Review
        </>
      )}
    </span>
  )
}

// Performance metrics component
const PerformanceMetrics: React.FC<{ 
  responseTimeMs?: number
  timingBreakdown?: TimingBreakdown 
}> = ({ responseTimeMs, timingBreakdown }) => {
  const [isExpanded, setIsExpanded] = useState(false)

  if (!responseTimeMs) return null

  return (
    <div className="text-xs text-gray-500">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="inline-flex items-center gap-1 hover:text-gray-700 transition-colors"
      >
        <Clock className="w-3.5 h-3.5" />
        <span>{(responseTimeMs / 1000).toFixed(1)}s</span>
        {timingBreakdown && (
          isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
        )}
      </button>
      
      {isExpanded && timingBreakdown && (
        <div className="mt-2 p-2 bg-gray-50 rounded text-xs space-y-0.5">
          <div className="flex items-center gap-1">
            <Zap className="w-3 h-3 text-gray-400" />
            <span className="font-medium">Performance Breakdown:</span>
          </div>
          {timingBreakdown.rewrite_time_ms && (
            <div className="ml-4">Query Expansion: {(timingBreakdown.rewrite_time_ms / 1000).toFixed(2)}s</div>
          )}
          {timingBreakdown.retrieval_time_ms && (
            <div className="ml-4">Retrieval: {(timingBreakdown.retrieval_time_ms / 1000).toFixed(2)}s</div>
          )}
          {timingBreakdown.rerank_time_ms && (
            <div className="ml-4">Reranking: {(timingBreakdown.rerank_time_ms / 1000).toFixed(2)}s</div>
          )}
          {timingBreakdown.generation_time_ms && (
            <div className="ml-4">Generation: {(timingBreakdown.generation_time_ms / 1000).toFixed(2)}s</div>
          )}
          {timingBreakdown.verification_time_ms && (
            <div className="ml-4">Verification: {(timingBreakdown.verification_time_ms / 1000).toFixed(2)}s</div>
          )}
        </div>
      )}
    </div>
  )
}

// Main enhanced message component
export const EnhancedMessage: React.FC<EnhancedMessageProps> = ({ message }) => {
  // Remove inline citations from the content for cleaner display
  const cleanContent = message.content.replace(/\[([^:\]]+:[^\]]+)\]/g, '')

  return (
    <div className={clsx(
      'flex mb-4',
      message.isUser ? 'justify-end' : 'justify-start'
    )}>
      <div className={clsx(
        'max-w-[85%] rounded-2xl px-4 py-3 shadow-sm',
        message.isUser 
          ? 'bg-blue-600 text-white' 
          : 'bg-white border border-gray-200'
      )}>
        {/* Main message content */}
        <div className={clsx(
          'prose prose-sm max-w-none',
          message.isUser && 'prose-invert'
        )}>
          {message.isUser ? (
            <p className="m-0">{message.content}</p>
          ) : (
            <ReactMarkdown 
              remarkPlugins={[remarkGfm]}
              className="m-0"
              components={{
                p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                ul: ({ children }) => <ul className="mb-2 ml-4">{children}</ul>,
                ol: ({ children }) => <ol className="mb-2 ml-4">{children}</ol>,
                li: ({ children }) => <li className="mb-1">{children}</li>,
                h1: ({ children }) => <h1 className="text-lg font-bold mb-2 mt-3 first:mt-0">{children}</h1>,
                h2: ({ children }) => <h2 className="text-base font-bold mb-2 mt-3 first:mt-0">{children}</h2>,
                h3: ({ children }) => <h3 className="text-sm font-bold mb-1 mt-2 first:mt-0">{children}</h3>,
                code: ({ children }) => {
                  const isInline = !String(children).includes('\n')
                  return isInline ? (
                    <code className="px-1 py-0.5 bg-gray-100 text-gray-800 rounded text-xs">{children}</code>
                  ) : (
                    <code className="block p-2 bg-gray-100 text-gray-800 rounded text-xs overflow-x-auto">{children}</code>
                  )
                },
                blockquote: ({ children }) => (
                  <blockquote className="border-l-4 border-gray-300 pl-3 my-2 italic">{children}</blockquote>
                ),
              }}
            >
              {cleanContent}
            </ReactMarkdown>
          )}
        </div>

        {/* Enhanced sections for assistant messages */}
        {!message.isUser && (
          <>
            {/* Citations */}
            <CitationBadges citations={message.citations || []} />

            {/* Source excerpts */}
            <SourceExcerpts sources={message.sources || []} />

            {/* Metadata footer */}
            <div className="mt-4 pt-3 border-t border-gray-200 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <ConfidenceIndicator level={message.confidence} />
                <VerificationStatus verification={message.verification} />
              </div>
              <PerformanceMetrics 
                responseTimeMs={message.responseTimeMs}
                timingBreakdown={message.timingBreakdown}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default EnhancedMessage
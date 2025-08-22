import React, { useEffect, useState, useCallback } from 'react'
import api from '../../services/api'

interface ProcessingStatusProps {
  isVisible: boolean
  fileName?: string
  fileSize?: number
  documentId?: string
  sessionId?: string
  estimatedTimeMs?: number
  estimatedTimeHuman?: string
  tokenCount?: number
  estimatedChunks?: number
  onComplete?: () => void
  onError?: (error: string) => void
  onRetry?: () => void
}

const ProcessingStatus: React.FC<ProcessingStatusProps> = ({
  isVisible,
  fileName,
  fileSize = 0,
  documentId,
  sessionId,
  estimatedTimeMs = 0,
  estimatedTimeHuman = '',
  tokenCount = 0,
  estimatedChunks = 0,
  onComplete,
  onError,
  onRetry,
}) => {
  const [elapsedTime, setElapsedTime] = useState(0)
  const [status, setStatus] = useState<'processing' | 'success' | 'error'>('processing')
  const [errorMessage, setErrorMessage] = useState<string>('')
  const [progress, setProgress] = useState(0)
  const [processedChunks, setProcessedChunks] = useState(0)
  const [currentStep, setCurrentStep] = useState('Initializing...')

  // Use actual estimated time if provided, otherwise fallback to size-based estimate
  const estimatedTime = estimatedTimeMs ? Math.ceil(estimatedTimeMs / 1000) : Math.ceil(fileSize / 102400)

  const processDocument = useCallback(async () => {
    if (!documentId || !sessionId) return

    // Set up SSE for progress tracking
    const eventSource = new EventSource(
      `${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/api/process/progress/${sessionId}/${documentId}`
    )

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        
        if (data.type === 'progress') {
          setProcessedChunks(data.processed_chunks || 0)
          setCurrentStep(data.current_step || 'Processing...')
          
          // Use SSE percentage if available, otherwise calculate from chunks
          if (data.percentage !== undefined) {
            setProgress(data.percentage)
          } else if (data.processed_chunks && estimatedChunks > 0) {
            setProgress(Math.min(95, (data.processed_chunks / estimatedChunks) * 100))
          }
          
          if (data.status === 'completed') {
            setStatus('success')
            setProgress(100)
            eventSource.close()
            setTimeout(() => {
              onComplete?.()
            }, 2000)
          } else if (data.status === 'failed') {
            setStatus('error')
            setErrorMessage(data.error_message || 'Processing failed')
            eventSource.close()
            onError?.(data.error_message || 'Processing failed')
          }
        }
      } catch (err) {
        console.error('Error parsing SSE data:', err)
      }
    }

    eventSource.onerror = (error) => {
      console.error('SSE error:', error)
      eventSource.close()
    }

    try {
      const response = await api.post('/api/process', {
        document_id: documentId,
        session_id: sessionId,
      }, {
        timeout: 1800000, // 30 minutes for processing (for very large documents like EPUBs)
      })

      if (response.data.status === 'completed') {
        setStatus('success')
        setTimeout(() => {
          onComplete?.()
        }, 2000)
      } else if (response.data.status === 'failed') {
        throw new Error('Document processing failed')
      }
    } catch (error: any) {
      setStatus('error')
      const message = error.response?.data?.detail || error.message || 'Processing failed'
      setErrorMessage(message)
      onError?.(message)
    } finally {
      eventSource.close()
    }
  }, [documentId, sessionId, onComplete, onError])

  useEffect(() => {
    if (!isVisible) {
      setElapsedTime(0)
      setProgress(0)
      setStatus('processing')
      setErrorMessage('')
      return
    }

    const timer = setInterval(() => {
      setElapsedTime(prev => prev + 1)
    }, 1000)

    if (documentId && sessionId) {
      processDocument()
    }

    return () => clearInterval(timer)
  }, [isVisible, documentId, sessionId, processDocument, estimatedTime])

  const remainingTime = Math.max(0, estimatedTime - elapsedTime)

  const formatTime = (seconds: number): string => {
    if (seconds === 0) return 'Finalizing...'
    if (seconds === 1) return 'About 1 second remaining'
    if (seconds < 60) return `About ${seconds} seconds remaining`
    const minutes = Math.ceil(seconds / 60)
    return minutes === 1 ? 'About 1 minute remaining' : `About ${minutes} minutes remaining`
  }

  if (!isVisible) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center transition-opacity duration-300 animate-fadeIn">
      <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4 shadow-xl animate-slideUp">
        <div className="text-center">
          {status === 'processing' && (
            <>
              <div className="inline-flex items-center justify-center w-16 h-16 mb-4">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              </div>
              <h2 className="text-xl font-semibold text-gray-800 mb-2">
                {fileName?.endsWith('.epub') ? 'Processing ebook...' : 'Processing document...'}
              </h2>
              {fileName && (
                <p className="text-sm text-gray-600 mb-2">
                  {fileName?.endsWith('.epub') && '📚 '}
                  {fileName}
                </p>
              )}
              
              {/* Token and chunk information */}
              {tokenCount > 0 && (
                <div className="mb-4 text-sm text-gray-600">
                  <p>{tokenCount.toLocaleString()} tokens • {estimatedChunks} chunks</p>
                  {estimatedTimeHuman && <p className="mt-1">Estimated time: {estimatedTimeHuman}</p>}
                </div>
              )}
              
              {/* Current processing step */}
              {currentStep && (
                <div className="mb-2">
                  <p className="text-sm font-medium text-blue-600">
                    {/* Show EPUB-specific messages if file is EPUB */}
                    {fileName?.endsWith('.epub') && currentStep.includes('Chunks created') 
                      ? 'Extracting chapters and generating embeddings...'
                      : currentStep}
                  </p>
                  {estimatedChunks > 0 && processedChunks > 0 && (
                    <p className="text-xs text-gray-500 mt-1">
                      {fileName?.endsWith('.epub') 
                        ? `Processing chapter ${processedChunks} of ${estimatedChunks} chunks`
                        : `Processed ${processedChunks} of ${estimatedChunks} chunks`}
                    </p>
                  )}
                </div>
              )}
              
              {/* Progress bar */}
              <div className="w-full bg-gray-200 rounded-full h-2 mb-3">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              
              <p className="text-sm text-gray-500">{formatTime(remainingTime)}</p>
            </>
          )}

          {status === 'success' && (
            <>
              <div className="inline-flex items-center justify-center w-16 h-16 mb-4">
                <svg
                  className="w-12 h-12 text-green-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-gray-800 mb-2">Document ready for chat!</h2>
            </>
          )}

          {status === 'error' && (
            <>
              <div className="inline-flex items-center justify-center w-16 h-16 mb-4">
                <svg
                  className="w-12 h-12 text-red-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-gray-800 mb-2">Processing failed</h2>
              <p className="text-sm text-red-600 mb-4">
                {errorMessage || 'An error occurred while processing your document'}
              </p>
              <button
                onClick={() => {
                  setStatus('processing')
                  setElapsedTime(0)
                  setErrorMessage('')
                  if (onRetry) {
                    onRetry()
                  } else if (documentId && sessionId) {
                    processDocument()
                  }
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
              >
                Retry
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default ProcessingStatus

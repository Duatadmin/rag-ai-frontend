import { useState, useEffect } from 'react'
import { DropZone } from './components/Upload/DropZone'
import ProcessingStatus from './components/Upload/ProcessingStatus'
import ChatInterface from './components/Chat/ChatInterface'
import ChatInterfaceSimple from './components/Chat/ChatInterfaceSimple'
import ModernChatInterface from './components/Chat/ModernChatInterface'
import SessionSelector from './components/SessionSelector/SessionSelector'
import Header from './components/Layout/Header'
import { SessionProvider, useSession } from './contexts/SessionContext'
import { ModelProviderProvider } from './contexts/ModelProviderContext'
import uploadService from './services/uploadService'
import embeddingService from './services/embeddingService'

function AppContent() {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [showChat, setShowChat] = useState(false)
  const [showSessionSelector, setShowSessionSelector] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [chatInterfaceMode, setChatInterfaceMode] = useState<'modern' | 'simple' | 'classic'>('modern')
  const [processSessionId, setProcessSessionId] = useState<string | null>(null)
  const [uploadMetadata, setUploadMetadata] = useState<{
    tokenCount: number
    estimatedChunks: number
    estimatedTimeMs: number
    estimatedTimeHuman: string
  } | null>(null)
  const { sessionId, createSession, updateSessionId, processingState, setProcessingState, clearProcessingState } =
    useSession()

  useEffect(() => {
    if (!sessionId) {
      createSession()
    } else {
      // Check if this session already has embeddings
      checkExistingEmbeddings(sessionId)
    }
  }, [sessionId, createSession])

  useEffect(() => {
    if (processingState.isProcessing && processingState.fileName) {
      setUploadedFile(new File([], processingState.fileName))
    }
  }, [processingState])

  const checkExistingEmbeddings = async (sessionId: string) => {
    try {
      const status = await embeddingService.checkStatus(sessionId)
      if (status.ready_for_chat) {
        console.log(`Session ${sessionId} already has ${status.embedding_count} embeddings ready`)
        setShowChat(true)
      }
    } catch (error) {
      console.log('No existing embeddings found')
    }
  }

  const handleFileUpload = async (file: File) => {
    if (!sessionId) {
      setErrorMessage('No session available. Please refresh the page.')
      return
    }

    setUploadedFile(file)
    setErrorMessage(null)

    try {
      const response = await uploadService.uploadFile(file, sessionId)

      // Update session ID if backend created a new one
      if (response.session_id && response.session_id !== sessionId) {
        updateSessionId(response.session_id)
      }

      // Check if this document is already processed
      const embeddingStatus = await embeddingService.checkStatus(response.session_id)
      
      if (embeddingStatus.ready_for_chat && embeddingStatus.all_processed) {
        // Documents already processed, skip to chat
        console.log('Documents already processed, skipping to chat')
        setShowChat(true)
        return
      }

      // Store the session ID for processing
      setProcessSessionId(response.session_id)
      
      // Store upload metadata
      setUploadMetadata({
        tokenCount: response.token_count,
        estimatedChunks: response.estimated_chunks,
        estimatedTimeMs: response.estimated_time_ms,
        estimatedTimeHuman: response.estimated_time_human,
      })

      setProcessingState({
        isProcessing: true,
        documentId: response.document_id,
        fileName: file.name,
        fileSize: file.size,
      })
    } catch (error) {
      console.error('Upload failed:', error)
      setErrorMessage(error instanceof Error ? error.message : 'Upload failed')
      clearProcessingState()
    }
  }

  const handleProcessingComplete = () => {
    clearProcessingState()
    setProcessSessionId(null)
    setUploadMetadata(null)
    setTimeout(() => {
      setShowChat(true)
    }, 500)
  }

  const handleProcessingError = (error: string) => {
    setErrorMessage(error)
    clearProcessingState()
    setProcessSessionId(null)
    setUploadMetadata(null)
  }

  const handleRetry = async () => {
    if (uploadedFile) {
      await handleFileUpload(uploadedFile)
    }
  }

  const handleSelectSession = async (selectedSessionId: string) => {
    try {
      // Update the session ID in context to switch to the selected database
      updateSessionId(selectedSessionId)
      
      // Check if the selected session is ready for chat
      const status = await embeddingService.checkStatus(selectedSessionId)
      
      if (status.has_embeddings && status.embedding_count > 0) {
        // Session has embeddings, go directly to chat with this specific session
        setShowSessionSelector(false)
        setShowChat(true)
      } else {
        setErrorMessage('Selected session has no embeddings')
      }
    } catch (error) {
      console.error('Failed to switch session:', error)
      setErrorMessage('Failed to switch to selected session')
    }
  }

  if (showChat) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        {/* Interface mode selector */}
        <div className="fixed top-20 right-4 z-50 bg-white rounded-lg shadow-lg p-2 border border-gray-200">
          <div className="flex flex-col gap-1">
            <button
              onClick={() => setChatInterfaceMode('modern')}
              className={`px-3 py-1.5 text-sm rounded transition-colors ${
                chatInterfaceMode === 'modern'
                  ? 'bg-blue-600 text-white'
                  : 'hover:bg-gray-100 text-gray-700'
              }`}
            >
              Modern UI
            </button>
            <button
              onClick={() => setChatInterfaceMode('simple')}
              className={`px-3 py-1.5 text-sm rounded transition-colors ${
                chatInterfaceMode === 'simple'
                  ? 'bg-blue-600 text-white'
                  : 'hover:bg-gray-100 text-gray-700'
              }`}
            >
              Simple UI
            </button>
            <button
              onClick={() => setChatInterfaceMode('classic')}
              className={`px-3 py-1.5 text-sm rounded transition-colors ${
                chatInterfaceMode === 'classic'
                  ? 'bg-blue-600 text-white'
                  : 'hover:bg-gray-100 text-gray-700'
              }`}
            >
              Classic UI
            </button>
          </div>
        </div>
        <div className="transition-opacity duration-500 animate-fadeIn">
          {chatInterfaceMode === 'modern' && <ModernChatInterface />}
          {chatInterfaceMode === 'simple' && <ChatInterfaceSimple />}
          {chatInterfaceMode === 'classic' && <ChatInterface />}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="container mx-auto p-8">
        <header className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">RAG AI Application</h1>
          <p className="text-gray-600">Upload your documents to start chatting</p>
          <button
            onClick={() => setShowSessionSelector(true)}
            className="mt-4 px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors inline-flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
            </svg>
            Use Existing Database
          </button>
        </header>

        {!processingState.isProcessing && !uploadedFile && (
          <div className="transition-opacity duration-300">
            <DropZone onFileUpload={handleFileUpload} />
          </div>
        )}

        {errorMessage && !processingState.isProcessing && (
          <div className="max-w-2xl mx-auto mt-4 p-4 bg-red-50 border border-red-200 rounded-lg animate-slideUp">
            <p className="text-red-600">{errorMessage}</p>
            <button
              onClick={() => {
                setUploadedFile(null)
                setErrorMessage(null)
                clearProcessingState()
              }}
              className="mt-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        )}
      </div>

      {showSessionSelector && (
        <SessionSelector
          onSelectSession={handleSelectSession}
          onClose={() => setShowSessionSelector(false)}
        />
      )}

      <ProcessingStatus
        isVisible={processingState.isProcessing}
        fileName={processingState.fileName}
        fileSize={processingState.fileSize}
        documentId={processingState.documentId}
        sessionId={processSessionId || sessionId || undefined}
        tokenCount={uploadMetadata?.tokenCount}
        estimatedChunks={uploadMetadata?.estimatedChunks}
        estimatedTimeMs={uploadMetadata?.estimatedTimeMs}
        estimatedTimeHuman={uploadMetadata?.estimatedTimeHuman}
        onComplete={handleProcessingComplete}
        onError={handleProcessingError}
        onRetry={handleRetry}
      />
    </div>
  )
}

function App() {
  return (
    <SessionProvider>
      <ModelProviderProvider>
        <AppContent />
      </ModelProviderProvider>
    </SessionProvider>
  )
}

export default App

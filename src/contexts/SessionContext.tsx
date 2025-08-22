import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

interface ProcessingState {
  isProcessing: boolean
  documentId?: string
  fileName?: string
  fileSize?: number
  timestamp?: number
}

interface SessionContextType {
  sessionId: string | null
  processingState: ProcessingState
  createSession: () => Promise<void>
  updateSessionId: (newSessionId: string) => void
  clearSession: () => void
  setProcessingState: (state: ProcessingState) => void
  clearProcessingState: () => void
}

const SessionContext = createContext<SessionContextType | undefined>(undefined)

export const useSession = () => {
  const context = useContext(SessionContext)
  if (!context) {
    throw new Error('useSession must be used within a SessionProvider')
  }
  return context
}

interface SessionProviderProps {
  children: ReactNode
}

const PROCESSING_STATE_KEY = 'processingState'
const SESSION_ID_KEY = 'sessionId'

export const SessionProvider = ({ children }: SessionProviderProps) => {
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [processingState, setProcessingStateInternal] = useState<ProcessingState>({
    isProcessing: false,
  })

  useEffect(() => {
    // Load or create session ID
    const storedSessionId = localStorage.getItem(SESSION_ID_KEY)
    if (storedSessionId) {
      setSessionId(storedSessionId)
    } else {
      // Generate new session ID if none exists
      const newSessionId = crypto.randomUUID()
      setSessionId(newSessionId)
      localStorage.setItem(SESSION_ID_KEY, newSessionId)
    }

    // Load processing state with 5-minute timeout
    const storedProcessingState = localStorage.getItem(PROCESSING_STATE_KEY)
    if (storedProcessingState) {
      try {
        const state = JSON.parse(storedProcessingState)
        const now = Date.now()
        const stateAge = now - (state.timestamp || 0)

        // 5-minute timeout (300000ms)
        if (state.isProcessing && stateAge < 300000) {
          setProcessingStateInternal(state)
        } else {
          localStorage.removeItem(PROCESSING_STATE_KEY)
        }
      } catch (error) {
        console.error('Error loading processing state:', error)
        localStorage.removeItem(PROCESSING_STATE_KEY)
      }
    }
  }, [])

  const createSession = async () => {
    const newSessionId = crypto.randomUUID()
    setSessionId(newSessionId)
    localStorage.setItem(SESSION_ID_KEY, newSessionId)
  }

  const updateSessionId = (newSessionId: string) => {
    setSessionId(newSessionId)
    localStorage.setItem(SESSION_ID_KEY, newSessionId)
  }

  const clearSession = () => {
    setSessionId(null)
    localStorage.removeItem(SESSION_ID_KEY)
    clearProcessingState()
  }

  const setProcessingState = (state: ProcessingState) => {
    const stateWithTimestamp = {
      ...state,
      timestamp: Date.now(),
    }
    setProcessingStateInternal(stateWithTimestamp)

    if (state.isProcessing) {
      localStorage.setItem(PROCESSING_STATE_KEY, JSON.stringify(stateWithTimestamp))
    } else {
      localStorage.removeItem(PROCESSING_STATE_KEY)
    }
  }

  const clearProcessingState = () => {
    setProcessingStateInternal({ isProcessing: false })
    localStorage.removeItem(PROCESSING_STATE_KEY)
  }

  return (
    <SessionContext.Provider
      value={{
        sessionId,
        processingState,
        createSession,
        updateSessionId,
        clearSession,
        setProcessingState,
        clearProcessingState,
      }}
    >
      {children}
    </SessionContext.Provider>
  )
}

export default SessionProvider
export { SessionContext }

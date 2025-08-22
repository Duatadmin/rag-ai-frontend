import { AxiosError } from 'axios'

export interface ErrorResponse {
  error?: string
  detail?: string
  status_code?: number
  message?: string
}

export interface UserFriendlyError {
  title: string
  message: string
  actionable?: string
  retryable: boolean
}

// Error code mappings
const ERROR_CODE_MAP: Record<string, UserFriendlyError> = {
  'RAG-001': {
    title: 'Upload Failed',
    message: 'Could not upload your document. Please check the file format and try again.',
    retryable: true
  },
  'RAG-002': {
    title: 'Processing Failed',
    message: 'Document processing encountered an error. Please try uploading again.',
    retryable: true
  },
  'RAG-003': {
    title: 'AI Service Unavailable',
    message: 'The AI service is temporarily unavailable.',
    actionable: 'Please ensure Ollama is running on your system. You can start it with: ollama serve',
    retryable: true
  },
  'RAG-004': {
    title: 'Session Expired',
    message: 'Your session has expired. The page will refresh to start a new session.',
    retryable: false
  },
  'RAG-005': {
    title: 'Invalid Request',
    message: 'The request was invalid. Please check your input and try again.',
    retryable: false
  }
}

// HTTP status code mappings
const STATUS_CODE_MAP: Record<number, UserFriendlyError> = {
  400: {
    title: 'Invalid Request',
    message: 'The request was invalid. Please check your input and try again.',
    retryable: false
  },
  401: {
    title: 'Session Expired',
    message: 'Your session has expired. The page will refresh to start a new session.',
    retryable: false
  },
  403: {
    title: 'Access Denied',
    message: 'You do not have permission to perform this action.',
    retryable: false
  },
  404: {
    title: 'Not Found',
    message: 'The requested resource was not found.',
    retryable: false
  },
  413: {
    title: 'File Too Large',
    message: 'The file is too large. Maximum file size is 50MB.',
    retryable: false
  },
  429: {
    title: 'Too Many Requests',
    message: 'You are making too many requests. Please wait a moment and try again.',
    retryable: true
  },
  500: {
    title: 'Server Error',
    message: 'An unexpected error occurred on the server. Please try again.',
    retryable: true
  },
  502: {
    title: 'Service Unavailable',
    message: 'The service is temporarily unavailable. Please try again in a few moments.',
    retryable: true
  },
  503: {
    title: 'Service Unavailable',
    message: 'The service is currently undergoing maintenance. Please try again later.',
    retryable: true
  }
}

// Ollama-specific error patterns
const OLLAMA_ERROR_PATTERNS = [
  {
    pattern: /connection refused.*11434/i,
    error: {
      title: 'Ollama Not Running',
      message: 'Cannot connect to Ollama service.',
      actionable: 'Please start Ollama with: ollama serve',
      retryable: true
    }
  },
  {
    pattern: /model.*not found/i,
    error: {
      title: 'AI Model Not Available',
      message: 'The required AI model is not installed.',
      actionable: 'Please install the model with: ollama pull llama3.1:8b',
      retryable: false
    }
  },
  {
    pattern: /embedding.*failed/i,
    error: {
      title: 'Embedding Generation Failed',
      message: 'Could not generate document embeddings.',
      actionable: 'Please ensure the embedding model is installed: ollama pull nomic-embed-text',
      retryable: true
    }
  }
]

export function parseError(error: unknown): UserFriendlyError {
  // Handle network errors
  if (error instanceof Error && error.message === 'Network Error') {
    return {
      title: 'Connection Failed',
      message: 'Could not connect to the server. Please check your internet connection.',
      retryable: true
    }
  }

  // Handle Axios errors
  if (error && typeof error === 'object' && 'isAxiosError' in error) {
    const axiosError = error as AxiosError<ErrorResponse>
    
    // Check for response
    if (axiosError.response) {
      const { data, status } = axiosError.response
      
      // Check for error code in response
      if (data?.error && data.error.startsWith('RAG-')) {
        const errorCode = data.error.split(':')[0]
        if (ERROR_CODE_MAP[errorCode]) {
          return ERROR_CODE_MAP[errorCode]
        }
      }
      
      // Check for Ollama-specific errors in detail
      if (data?.detail) {
        for (const { pattern, error } of OLLAMA_ERROR_PATTERNS) {
          if (pattern.test(data.detail)) {
            return error
          }
        }
      }
      
      // Fall back to status code mapping
      if (STATUS_CODE_MAP[status]) {
        return STATUS_CODE_MAP[status]
      }
      
      // Generic error with detail
      if (data?.detail || data?.message) {
        return {
          title: 'Request Failed',
          message: data.detail || data.message || 'An error occurred while processing your request.',
          retryable: status >= 500
        }
      }
    }
    
    // Handle timeout
    if (axiosError.code === 'ECONNABORTED') {
      return {
        title: 'Request Timeout',
        message: 'The request took too long to complete. Please try again.',
        retryable: true
      }
    }
  }
  
  // Default error
  return {
    title: 'Unexpected Error',
    message: 'An unexpected error occurred. Please try again.',
    retryable: true
  }
}

// Retry logic with exponential backoff
export interface RetryOptions {
  maxRetries?: number
  initialDelay?: number
  maxDelay?: number
  onRetry?: (attempt: number, delay: number) => void
}

export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxRetries = 3,
    initialDelay = 1000,
    maxDelay = 8000,
    onRetry
  } = options
  
  let lastError: unknown
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error
      
      // Check if error is retryable
      const userError = parseError(error)
      if (!userError.retryable || attempt === maxRetries) {
        throw error
      }
      
      // Calculate delay with exponential backoff
      const delay = Math.min(initialDelay * Math.pow(2, attempt - 1), maxDelay)
      
      if (onRetry) {
        onRetry(attempt, delay)
      }
      
      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
  
  throw lastError
}

// Helper to format error for display
export function formatErrorForDisplay(error: UserFriendlyError): string {
  let message = `${error.title}: ${error.message}`
  
  if (error.actionable) {
    message += `\n\n${error.actionable}`
  }
  
  if (error.retryable) {
    message += '\n\nThis error may be temporary. Please try again.'
  }
  
  return message
}
import axios from 'axios'
import { parseError, formatErrorForDisplay } from '../utils/errorHandler'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 30 second default timeout
})

// Request interceptor to add session ID and handle FormData
api.interceptors.request.use(
  config => {
    const sessionId = localStorage.getItem('sessionId')
    if (sessionId) {
      config.headers['X-Session-ID'] = sessionId
    }
    
    // Handle Content-Type based on data type
    if (config.data instanceof FormData) {
      // Don't set Content-Type for FormData - browser will set it with boundary
      delete config.headers['Content-Type']
    } else if (config.data && !config.headers['Content-Type']) {
      // Set JSON content type for non-FormData requests
      config.headers['Content-Type'] = 'application/json'
    }
    
    return config
  },
  error => {
    return Promise.reject(error)
  }
)

// Response interceptor for error handling
api.interceptors.response.use(
  response => response,
  error => {
    // Parse error for user-friendly message
    const userError = parseError(error)
    
    if (error.response?.status === 401) {
      // Session expired or invalid
      localStorage.removeItem('sessionId')
      window.location.reload()
    }
    
    // Attach parsed error to the error object for components to use
    if (error.isAxiosError) {
      error.userError = userError
      error.displayMessage = formatErrorForDisplay(userError)
    }
    
    return Promise.reject(error)
  }
)

export default api
export { parseError, formatErrorForDisplay } from '../utils/errorHandler'

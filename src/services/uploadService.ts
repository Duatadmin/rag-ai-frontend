import { api } from './api'
import { retryWithBackoff } from '../utils/errorHandler'

export interface UploadResponse {
  document_id: string
  filename: string
  session_id: string
  status: string
  token_count: number
  estimated_chunks: number
  estimated_time_ms: number
  estimated_time_human: string
}

export const uploadService = {
  uploadFile: async (
    file: File, 
    sessionId: string,
    onRetry?: (attempt: number, delay: number) => void
  ): Promise<UploadResponse> => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('session_id', sessionId)

    // Use retry logic for transient failures
    return retryWithBackoff(
      async () => {
        // Use api instance which handles FormData properly
        const { data } = await api.post<UploadResponse>(
          '/api/upload',
          formData,
          {
            timeout: 120000, // 2 minutes for file upload (increased for large files)
            // Don't set any headers here - let the interceptor handle it
          }
        )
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

  uploadMultipleFiles: async (
    files: FileList, 
    sessionId: string,
    onRetry?: (attempt: number, delay: number) => void
  ): Promise<UploadResponse[]> => {
    const uploadPromises = Array.from(files).map(file => 
      uploadService.uploadFile(file, sessionId, onRetry)
    )

    return Promise.all(uploadPromises)
  },
}

export default uploadService

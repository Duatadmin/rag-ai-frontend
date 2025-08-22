import { useState, useCallback } from 'react'
import uploadService from '../services/uploadService'
import { useSession } from '../contexts/SessionContext'

interface UploadStatus {
  fileName: string
  status: 'uploading' | 'processing' | 'completed' | 'error'
  progress: number
  documentId?: string
  errorMessage?: string
}

interface ProcessingInfo {
  isProcessing: boolean
  fileName?: string
  fileSize?: number
  documentId?: string
}

export const useFileUpload = () => {
  const [uploadStatuses, setUploadStatuses] = useState<UploadStatus[]>([])
  const [processingInfo, setProcessingInfo] = useState<ProcessingInfo>({
    isProcessing: false,
  })
  const { sessionId } = useSession()

  const uploadFiles = useCallback(
    async (files: FileList) => {
      if (!sessionId) {
        console.error('No session ID available')
        return
      }

      const filesArray = Array.from(files)

      const initialStatuses: UploadStatus[] = filesArray.map(file => ({
        fileName: file.name,
        status: 'uploading',
        progress: 0,
      }))

      setUploadStatuses(initialStatuses)

      for (let i = 0; i < filesArray.length; i++) {
        const file = filesArray[i]

        try {
          for (let progress = 0; progress < 100; progress += 20) {
            await new Promise(resolve => setTimeout(resolve, 200))

            setUploadStatuses(prev =>
              prev.map((status, index) => (index === i ? { ...status, progress } : status))
            )
          }

          const response = await uploadService.uploadFile(file, sessionId)

          setUploadStatuses(prev =>
            prev.map((status, index) =>
              index === i
                ? {
                    ...status,
                    status: 'processing',
                    progress: 100,
                    documentId: response.document_id,
                  }
                : status
            )
          )

          setProcessingInfo({
            isProcessing: true,
            fileName: file.name,
            fileSize: file.size,
            documentId: response.document_id,
          })
        } catch (error: any) {
          console.error(`Error uploading ${file.name}:`, error)

          const errorMessage = error.response?.data?.detail || error.message || 'Upload failed'

          setUploadStatuses(prev =>
            prev.map((status, index) =>
              index === i ? { ...status, status: 'error', errorMessage } : status
            )
          )

          setProcessingInfo({
            isProcessing: false,
          })
        }
      }
    },
    [sessionId]
  )

  const clearStatuses = useCallback(() => {
    setUploadStatuses([])
  }, [])

  const clearProcessing = useCallback(() => {
    setProcessingInfo({
      isProcessing: false,
    })
  }, [])

  const retryUpload = useCallback(
    async (files: FileList) => {
      clearStatuses()
      clearProcessing()
      await uploadFiles(files)
    },
    [uploadFiles, clearStatuses, clearProcessing]
  )

  return {
    uploadStatuses,
    uploadFiles,
    clearStatuses,
    processingInfo,
    clearProcessing,
    retryUpload,
  }
}

export default useFileUpload

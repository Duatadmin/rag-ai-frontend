export interface ValidationResult {
  isValid: boolean
  error?: string
}

export const validateFile = (file: File): ValidationResult => {
  const fileName = file.name.toLowerCase()
  const fileExtension = fileName.substring(fileName.lastIndexOf('.'))

  const allowedExtensions = ['.json', '.md', '.epub']
  if (!allowedExtensions.includes(fileExtension)) {
    return {
      isValid: false,
      error: `File type not supported. Please upload .json, .md, or .epub files only. You uploaded: ${fileExtension}`,
    }
  }

  // Different size limits for different file types
  const isEpub = fileExtension === '.epub'
  const maxSizeMB = isEpub ? 20 : 10
  const maxSizeBytes = maxSizeMB * 1024 * 1024
  
  if (file.size > maxSizeBytes) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(2)
    return {
      isValid: false,
      error: `File size (${sizeMB}MB) exceeds the ${maxSizeMB}MB limit`,
    }
  }

  return { isValid: true }
}

export const validators = {
  isValidFileType: (file: File): boolean => {
    const fileName = file.name.toLowerCase()
    const fileExtension = fileName.substring(fileName.lastIndexOf('.'))
    const allowedExtensions = ['.json', '.md', '.epub']
    return allowedExtensions.includes(fileExtension)
  },

  isValidFileSize: (file: File, maxSizeMB?: number): boolean => {
    // If not specified, use file type specific limits
    if (!maxSizeMB) {
      const fileName = file.name.toLowerCase()
      const isEpub = fileName.endsWith('.epub')
      maxSizeMB = isEpub ? 20 : 10
    }
    const maxSizeBytes = maxSizeMB * 1024 * 1024
    return file.size <= maxSizeBytes
  },

  isValidMessage: (message: string): boolean => {
    return message.trim().length > 0 && message.length <= 4000
  },

  isValidSessionId: (sessionId: string): boolean => {
    // UUID v4 format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    return uuidRegex.test(sessionId)
  },
}

export default validators

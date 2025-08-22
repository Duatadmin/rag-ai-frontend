import { useState, useRef, useEffect } from 'react'
import { validateFile } from '../../utils/validators'

interface DropZoneProps {
  onFileUpload: (file: File) => void
}

export const DropZone = ({ onFileUpload }: DropZoneProps) => {
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dragCounter = useRef(0)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounter.current += 1
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounter.current -= 1
    if (dragCounter.current === 0) {
      setIsDragging(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    dragCounter.current = 0
    setError(null)

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      if (e.dataTransfer.files.length > 1) {
        setError('Please upload one file at a time')
        return
      }

      const file = e.dataTransfer.files[0]
      const validation = validateFile(file)

      if (validation.isValid) {
        onFileUpload(file)
      } else {
        setError(validation.error || 'Invalid file')
      }
    }
  }

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null)
    if (e.target.files && e.target.files.length > 0) {
      if (e.target.files.length > 1) {
        setError('Please upload one file at a time')
        e.target.value = ''
        return
      }

      const file = e.target.files[0]
      const validation = validateFile(file)

      if (validation.isValid) {
        onFileUpload(file)
      } else {
        setError(validation.error || 'Invalid file')
        e.target.value = ''
      }
    }
  }

  const handleClick = () => {
    fileInputRef.current?.click()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      handleClick()
    }
  }

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setError(null)
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [error])

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Upload drop zone. Drag and drop .json, .md, or .epub files here, or press Enter to browse"
      aria-describedby="upload-instructions"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={`
        w-full max-w-2xl mx-auto
        min-h-[300px] 
        border-4 border-dashed rounded-2xl 
        flex flex-col items-center justify-center
        p-12
        cursor-pointer
        transition-all duration-200 ease-in-out
        focus:outline-none focus:ring-4 focus:ring-blue-400 focus:ring-opacity-50
        ${
          error
            ? 'border-red-300 bg-red-50'
            : isDragging
              ? 'border-blue-500 bg-blue-50 scale-105 shadow-lg'
              : 'border-gray-300 bg-white hover:border-gray-400 hover:bg-gray-50 hover:shadow-md'
        }
      `}
    >
      <input
        ref={fileInputRef}
        type="file"
        onChange={handleFileInput}
        className="hidden"
        id="file-upload"
        accept=".json,.md,.epub"
        multiple={false}
        aria-hidden="true"
      />

      <svg
        className={`w-16 h-16 mb-4 ${isDragging ? 'text-blue-500' : 'text-gray-400'}`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
        />
      </svg>

      <p
        id="upload-instructions"
        className={`text-xl font-medium mb-2 ${isDragging ? 'text-blue-700' : 'text-gray-700'}`}
      >
        Drag your .json, .md, or .epub files here
      </p>
      <p className="text-sm text-gray-500">or click to browse from your computer</p>
      <p className="sr-only">
        Accepted file types: JSON and Markdown (10MB max), EPUB (20MB max).
      </p>

      {error && (
        <div
          role="alert"
          aria-live="assertive"
          className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg"
        >
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}
    </div>
  )
}

export default DropZone

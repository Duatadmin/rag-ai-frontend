import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { DropZone } from '../../../src/components/Upload/DropZone'

describe('DropZone Component', () => {
  const mockOnFileUpload = jest.fn()

  beforeEach(() => {
    mockOnFileUpload.mockClear()
  })

  describe('Component Rendering', () => {
    it('renders with correct initial state', () => {
      render(<DropZone onFileUpload={mockOnFileUpload} />)

      expect(screen.getByText('Drag your .json or .md files here')).toBeInTheDocument()
      expect(screen.getByText('or click to browse from your computer')).toBeInTheDocument()

      const dropZone = screen.getByRole('button', { name: /upload drop zone/i })
      expect(dropZone).toBeInTheDocument()
      expect(dropZone).toHaveAttribute('tabIndex', '0')
    })

    it('has proper ARIA attributes for accessibility', () => {
      render(<DropZone onFileUpload={mockOnFileUpload} />)

      const dropZone = screen.getByRole('button')
      expect(dropZone).toHaveAttribute('aria-label')
      expect(dropZone).toHaveAttribute('aria-describedby', 'upload-instructions')
    })
  })

  describe('Drag Event Handlers', () => {
    it('shows visual feedback on drag over', () => {
      render(<DropZone onFileUpload={mockOnFileUpload} />)

      const dropZone = screen.getByRole('button')

      const dragEvent = new Event('dragenter', { bubbles: true })
      Object.defineProperty(dragEvent, 'dataTransfer', {
        value: { items: [{ kind: 'file' }] },
      })

      fireEvent(dropZone, dragEvent)

      expect(dropZone).toHaveClass('border-blue-500')
      expect(dropZone).toHaveClass('bg-blue-50')
    })

    it('resets visual feedback on drag leave', () => {
      render(<DropZone onFileUpload={mockOnFileUpload} />)

      const dropZone = screen.getByRole('button')

      const dragEnterEvent = new Event('dragenter', { bubbles: true })
      Object.defineProperty(dragEnterEvent, 'dataTransfer', {
        value: { items: [{ kind: 'file' }] },
      })
      fireEvent(dropZone, dragEnterEvent)

      const dragLeaveEvent = new Event('dragleave', { bubbles: true })
      fireEvent(dropZone, dragLeaveEvent)

      expect(dropZone).not.toHaveClass('border-blue-500')
      expect(dropZone).toHaveClass('border-gray-300')
    })

    it('handles file drop with valid file', () => {
      render(<DropZone onFileUpload={mockOnFileUpload} />)

      const dropZone = screen.getByRole('button')
      const file = new File(['test content'], 'test.json', { type: 'application/json' })

      const dropEvent = new Event('drop', { bubbles: true })
      Object.defineProperty(dropEvent, 'dataTransfer', {
        value: { files: [file] },
      })

      fireEvent(dropZone, dropEvent)

      expect(mockOnFileUpload).toHaveBeenCalledWith(file)
    })
  })

  describe('File Validation', () => {
    it('validates and accepts .json files', () => {
      render(<DropZone onFileUpload={mockOnFileUpload} />)

      const dropZone = screen.getByRole('button')
      const file = new File(['{}'], 'data.json', { type: 'application/json' })

      const dropEvent = new Event('drop', { bubbles: true })
      Object.defineProperty(dropEvent, 'dataTransfer', {
        value: { files: [file] },
      })

      fireEvent(dropZone, dropEvent)

      expect(mockOnFileUpload).toHaveBeenCalledWith(file)
    })

    it('validates and accepts .md files', () => {
      render(<DropZone onFileUpload={mockOnFileUpload} />)

      const dropZone = screen.getByRole('button')
      const file = new File(['# Test'], 'document.md', { type: 'text/markdown' })

      const dropEvent = new Event('drop', { bubbles: true })
      Object.defineProperty(dropEvent, 'dataTransfer', {
        value: { files: [file] },
      })

      fireEvent(dropZone, dropEvent)

      expect(mockOnFileUpload).toHaveBeenCalledWith(file)
    })

    it('shows error for unsupported file types', async () => {
      render(<DropZone onFileUpload={mockOnFileUpload} />)

      const dropZone = screen.getByRole('button')
      const file = new File(['test'], 'test.pdf', { type: 'application/pdf' })

      const dropEvent = new Event('drop', { bubbles: true })
      Object.defineProperty(dropEvent, 'dataTransfer', {
        value: { files: [file] },
      })

      fireEvent(dropZone, dropEvent)

      expect(mockOnFileUpload).not.toHaveBeenCalled()

      await waitFor(() => {
        expect(screen.getByText(/File type not supported/)).toBeInTheDocument()
      })
    })

    it('shows error for files exceeding size limit', async () => {
      render(<DropZone onFileUpload={mockOnFileUpload} />)

      const dropZone = screen.getByRole('button')

      const largeContent = new Array(11 * 1024 * 1024).fill('a').join('')
      const file = new File([largeContent], 'large.json', { type: 'application/json' })
      Object.defineProperty(file, 'size', { value: 11 * 1024 * 1024 })

      const dropEvent = new Event('drop', { bubbles: true })
      Object.defineProperty(dropEvent, 'dataTransfer', {
        value: { files: [file] },
      })

      fireEvent(dropZone, dropEvent)

      expect(mockOnFileUpload).not.toHaveBeenCalled()

      await waitFor(() => {
        expect(screen.getByText(/exceeds the 10MB limit/)).toBeInTheDocument()
      })
    })
  })

  describe('Multiple File Handling', () => {
    it('shows error when multiple files are dropped', async () => {
      render(<DropZone onFileUpload={mockOnFileUpload} />)

      const dropZone = screen.getByRole('button')
      const file1 = new File(['test1'], 'test1.json', { type: 'application/json' })
      const file2 = new File(['test2'], 'test2.json', { type: 'application/json' })

      const dropEvent = new Event('drop', { bubbles: true })
      Object.defineProperty(dropEvent, 'dataTransfer', {
        value: { files: [file1, file2] },
      })

      fireEvent(dropZone, dropEvent)

      expect(mockOnFileUpload).not.toHaveBeenCalled()

      await waitFor(() => {
        expect(screen.getByText('Please upload one file at a time')).toBeInTheDocument()
      })
    })
  })

  describe('Click to Browse', () => {
    it('opens file dialog on click', () => {
      render(<DropZone onFileUpload={mockOnFileUpload} />)

      const dropZone = screen.getByRole('button')
      const fileInput = document.getElementById('file-upload') as HTMLInputElement

      const clickSpy = jest.spyOn(fileInput, 'click')

      fireEvent.click(dropZone)

      expect(clickSpy).toHaveBeenCalled()
    })

    it('handles file selection through file input', () => {
      render(<DropZone onFileUpload={mockOnFileUpload} />)

      const fileInput = document.getElementById('file-upload') as HTMLInputElement
      const file = new File(['test'], 'test.json', { type: 'application/json' })

      fireEvent.change(fileInput, { target: { files: [file] } })

      expect(mockOnFileUpload).toHaveBeenCalledWith(file)
    })
  })

  describe('Keyboard Navigation', () => {
    it('opens file dialog on Enter key', () => {
      render(<DropZone onFileUpload={mockOnFileUpload} />)

      const dropZone = screen.getByRole('button')
      const fileInput = document.getElementById('file-upload') as HTMLInputElement

      const clickSpy = jest.spyOn(fileInput, 'click')

      fireEvent.keyDown(dropZone, { key: 'Enter' })

      expect(clickSpy).toHaveBeenCalled()
    })

    it('opens file dialog on Space key', () => {
      render(<DropZone onFileUpload={mockOnFileUpload} />)

      const dropZone = screen.getByRole('button')
      const fileInput = document.getElementById('file-upload') as HTMLInputElement

      const clickSpy = jest.spyOn(fileInput, 'click')

      fireEvent.keyDown(dropZone, { key: ' ' })

      expect(clickSpy).toHaveBeenCalled()
    })

    it('has proper focus indicators', () => {
      render(<DropZone onFileUpload={mockOnFileUpload} />)

      const dropZone = screen.getByRole('button')

      dropZone.focus()

      expect(dropZone).toHaveClass('focus:ring-4')
      expect(dropZone).toHaveClass('focus:ring-blue-400')
    })
  })

  describe('Error Display', () => {
    it('displays error message with proper ARIA attributes', async () => {
      render(<DropZone onFileUpload={mockOnFileUpload} />)

      const dropZone = screen.getByRole('button')
      const file = new File(['test'], 'test.txt', { type: 'text/plain' })

      const dropEvent = new Event('drop', { bubbles: true })
      Object.defineProperty(dropEvent, 'dataTransfer', {
        value: { files: [file] },
      })

      fireEvent(dropZone, dropEvent)

      await waitFor(() => {
        const errorAlert = screen.getByRole('alert')
        expect(errorAlert).toBeInTheDocument()
        expect(errorAlert).toHaveAttribute('aria-live', 'assertive')
      })
    })

    it('clears error message after 5 seconds', async () => {
      jest.useFakeTimers()

      render(<DropZone onFileUpload={mockOnFileUpload} />)

      const dropZone = screen.getByRole('button')
      const file = new File(['test'], 'test.txt', { type: 'text/plain' })

      const dropEvent = new Event('drop', { bubbles: true })
      Object.defineProperty(dropEvent, 'dataTransfer', {
        value: { files: [file] },
      })

      fireEvent(dropZone, dropEvent)

      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeInTheDocument()
      })

      jest.advanceTimersByTime(5000)

      await waitFor(() => {
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })

      jest.useRealTimers()
    })
  })
})

import React from 'react'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'
import ProcessingStatus from '../../../src/components/Upload/ProcessingStatus'
import api from '../../../src/services/api'

jest.mock('../../../src/services/api')

describe('ProcessingStatus', () => {
  const mockOnComplete = jest.fn()
  const mockOnError = jest.fn()
  const mockOnRetry = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  describe('Overlay display and visibility', () => {
    it('should not render when isVisible is false', () => {
      const { container } = render(
        <ProcessingStatus
          isVisible={false}
          fileName="test.pdf"
          fileSize={102400}
          onComplete={mockOnComplete}
          onError={mockOnError}
        />
      )

      expect(container.firstChild).toBeNull()
    })

    it('should render overlay when isVisible is true', () => {
      render(
        <ProcessingStatus
          isVisible={true}
          fileName="test.pdf"
          fileSize={102400}
          onComplete={mockOnComplete}
          onError={mockOnError}
        />
      )

      expect(screen.getByText('Processing document...')).toBeInTheDocument()
      expect(screen.getByText('test.pdf')).toBeInTheDocument()
    })

    it('should display with proper z-index and overlay styles', () => {
      render(
        <ProcessingStatus
          isVisible={true}
          fileName="test.pdf"
          fileSize={102400}
          onComplete={mockOnComplete}
          onError={mockOnError}
        />
      )

      const overlay = screen.getByText('Processing document...').closest('.fixed')
      expect(overlay).toHaveClass('z-50', 'bg-black', 'bg-opacity-50')
    })
  })

  describe('Time estimation calculations', () => {
    it('should calculate estimated time based on file size', () => {
      render(
        <ProcessingStatus
          isVisible={true}
          fileName="test.pdf"
          fileSize={512000} // 500KB should estimate 5 seconds
          onComplete={mockOnComplete}
          onError={mockOnError}
        />
      )

      expect(screen.getByText('About 5 seconds remaining')).toBeInTheDocument()
    })

    it('should update remaining time as elapsed time increases', () => {
      render(
        <ProcessingStatus
          isVisible={true}
          fileName="test.pdf"
          fileSize={307200} // 300KB should estimate 3 seconds
          onComplete={mockOnComplete}
          onError={mockOnError}
        />
      )

      expect(screen.getByText('About 3 seconds remaining')).toBeInTheDocument()

      jest.advanceTimersByTime(1000)
      expect(screen.getByText('About 2 seconds remaining')).toBeInTheDocument()

      jest.advanceTimersByTime(1000)
      expect(screen.getByText('About 1 second remaining')).toBeInTheDocument()

      jest.advanceTimersByTime(1000)
      expect(screen.getByText('Finalizing...')).toBeInTheDocument()
    })

    it('should format time in minutes for large files', () => {
      render(
        <ProcessingStatus
          isVisible={true}
          fileName="large.pdf"
          fileSize={6144000} // 6MB should estimate 60 seconds = 1 minute
          onComplete={mockOnComplete}
          onError={mockOnError}
        />
      )

      expect(screen.getByText('About 1 minute remaining')).toBeInTheDocument()
    })

    it('should format time in plural minutes for very large files', () => {
      render(
        <ProcessingStatus
          isVisible={true}
          fileName="huge.pdf"
          fileSize={12288000} // 12MB should estimate 120 seconds = 2 minutes
          onComplete={mockOnComplete}
          onError={mockOnError}
        />
      )

      expect(screen.getByText('About 2 minutes remaining')).toBeInTheDocument()
    })
  })

  describe('Error message display', () => {
    it('should display error state when API call fails', async () => {
      const errorMessage = 'Document processing failed'
      ;(api.post as jest.Mock).mockRejectedValueOnce({
        response: { data: { detail: errorMessage } },
      })

      render(
        <ProcessingStatus
          isVisible={true}
          fileName="test.pdf"
          fileSize={102400}
          documentId="doc-123"
          sessionId="session-123"
          onComplete={mockOnComplete}
          onError={mockOnError}
        />
      )

      await waitFor(() => {
        expect(screen.getByText('Processing failed')).toBeInTheDocument()
        expect(screen.getByText(errorMessage)).toBeInTheDocument()
      })

      expect(mockOnError).toHaveBeenCalledWith(errorMessage)
    })

    it('should display retry button on error', async () => {
      ;(api.post as jest.Mock).mockRejectedValueOnce(new Error('Network error'))

      render(
        <ProcessingStatus
          isVisible={true}
          fileName="test.pdf"
          fileSize={102400}
          documentId="doc-123"
          sessionId="session-123"
          onComplete={mockOnComplete}
          onError={mockOnError}
          onRetry={mockOnRetry}
        />
      )

      await waitFor(() => {
        expect(screen.getByText('Retry')).toBeInTheDocument()
      })

      const retryButton = screen.getByText('Retry')
      fireEvent.click(retryButton)

      expect(mockOnRetry).toHaveBeenCalled()
    })

    it('should retry processing when retry button is clicked without onRetry prop', async () => {
      ;(api.post as jest.Mock)
        .mockRejectedValueOnce(new Error('First attempt failed'))
        .mockResolvedValueOnce({ data: { status: 'completed' } })

      render(
        <ProcessingStatus
          isVisible={true}
          fileName="test.pdf"
          fileSize={102400}
          documentId="doc-123"
          sessionId="session-123"
          onComplete={mockOnComplete}
          onError={mockOnError}
        />
      )

      await waitFor(() => {
        expect(screen.getByText('Retry')).toBeInTheDocument()
      })

      const retryButton = screen.getByText('Retry')
      fireEvent.click(retryButton)

      await waitFor(() => {
        expect(screen.getByText('Processing document...')).toBeInTheDocument()
      })

      expect(api.post).toHaveBeenCalledTimes(2)
    })
  })

  describe('Transition animations', () => {
    it('should display success state before calling onComplete', async () => {
      ;(api.post as jest.Mock).mockResolvedValueOnce({
        data: { status: 'completed' },
      })

      render(
        <ProcessingStatus
          isVisible={true}
          fileName="test.pdf"
          fileSize={102400}
          documentId="doc-123"
          sessionId="session-123"
          onComplete={mockOnComplete}
          onError={mockOnError}
        />
      )

      await waitFor(() => {
        expect(screen.getByText('Document ready for chat!')).toBeInTheDocument()
      })

      expect(mockOnComplete).not.toHaveBeenCalled()

      jest.advanceTimersByTime(2000)

      await waitFor(() => {
        expect(mockOnComplete).toHaveBeenCalledTimes(1)
      })
    })

    it('should have fade-in animation class on overlay', () => {
      render(
        <ProcessingStatus
          isVisible={true}
          fileName="test.pdf"
          fileSize={102400}
          onComplete={mockOnComplete}
          onError={mockOnError}
        />
      )

      const overlay = screen.getByText('Processing document...').closest('.fixed')
      expect(overlay).toHaveClass('animate-fadeIn')
    })

    it('should have slide-up animation class on content', () => {
      render(
        <ProcessingStatus
          isVisible={true}
          fileName="test.pdf"
          fileSize={102400}
          onComplete={mockOnComplete}
          onError={mockOnError}
        />
      )

      const content = screen.getByText('Processing document...').closest('.bg-white')
      expect(content).toHaveClass('animate-slideUp')
    })
  })

  describe('API integration', () => {
    it('should call process endpoint with correct parameters', async () => {
      ;(api.post as jest.Mock).mockResolvedValueOnce({
        data: { status: 'completed' },
      })

      render(
        <ProcessingStatus
          isVisible={true}
          fileName="test.pdf"
          fileSize={102400}
          documentId="doc-123"
          sessionId="session-123"
          onComplete={mockOnComplete}
          onError={mockOnError}
        />
      )

      await waitFor(() => {
        expect(api.post).toHaveBeenCalledWith('/api/process', {
          document_id: 'doc-123',
          session_id: 'session-123',
        })
      })
    })

    it('should handle failed processing status from API', async () => {
      ;(api.post as jest.Mock).mockResolvedValueOnce({
        data: { status: 'failed' },
      })

      render(
        <ProcessingStatus
          isVisible={true}
          fileName="test.pdf"
          fileSize={102400}
          documentId="doc-123"
          sessionId="session-123"
          onComplete={mockOnComplete}
          onError={mockOnError}
        />
      )

      await waitFor(() => {
        expect(screen.getByText('Processing failed')).toBeInTheDocument()
        expect(mockOnError).toHaveBeenCalledWith('Document processing failed')
      })
    })

    it('should not call API if documentId or sessionId is missing', () => {
      render(
        <ProcessingStatus
          isVisible={true}
          fileName="test.pdf"
          fileSize={102400}
          onComplete={mockOnComplete}
          onError={mockOnError}
        />
      )

      expect(api.post).not.toHaveBeenCalled()
      expect(screen.getByText('Processing document...')).toBeInTheDocument()
    })
  })

  describe('State reset', () => {
    it('should reset state when isVisible changes from false to true', () => {
      const { rerender } = render(
        <ProcessingStatus
          isVisible={false}
          fileName="test.pdf"
          fileSize={102400}
          onComplete={mockOnComplete}
          onError={mockOnError}
        />
      )

      rerender(
        <ProcessingStatus
          isVisible={true}
          fileName="test.pdf"
          fileSize={102400}
          onComplete={mockOnComplete}
          onError={mockOnError}
        />
      )

      expect(screen.getByText('Processing document...')).toBeInTheDocument()
      expect(screen.getByText('About 1 second remaining')).toBeInTheDocument()
    })

    it('should clear timer when component unmounts', () => {
      const { unmount } = render(
        <ProcessingStatus
          isVisible={true}
          fileName="test.pdf"
          fileSize={102400}
          onComplete={mockOnComplete}
          onError={mockOnError}
        />
      )

      const clearIntervalSpy = jest.spyOn(global, 'clearInterval')

      unmount()

      expect(clearIntervalSpy).toHaveBeenCalled()
    })
  })
})

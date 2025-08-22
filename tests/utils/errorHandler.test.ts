import { parseError, formatErrorForDisplay, retryWithBackoff } from '../../src/utils/errorHandler'
import { AxiosError } from 'axios'

describe('errorHandler', () => {
  describe('parseError', () => {
    it('handles network errors', () => {
      const error = new Error('Network Error')
      const result = parseError(error)
      
      expect(result.title).toBe('Connection Failed')
      expect(result.message).toContain('internet connection')
      expect(result.retryable).toBe(true)
    })

    it('handles Ollama connection errors', () => {
      const axiosError = {
        isAxiosError: true,
        response: {
          status: 500,
          data: {
            detail: 'Connection refused on port 11434'
          }
        }
      } as AxiosError

      const result = parseError(axiosError)
      
      expect(result.title).toBe('Ollama Not Running')
      expect(result.actionable).toContain('ollama serve')
      expect(result.retryable).toBe(true)
    })

    it('handles model not found errors', () => {
      const axiosError = {
        isAxiosError: true,
        response: {
          status: 500,
          data: {
            detail: 'Model llama3.1:8b not found'
          }
        }
      } as AxiosError

      const result = parseError(axiosError)
      
      expect(result.title).toBe('AI Model Not Available')
      expect(result.actionable).toContain('ollama pull')
      expect(result.retryable).toBe(false)
    })

    it('handles embedding errors', () => {
      const axiosError = {
        isAxiosError: true,
        response: {
          status: 500,
          data: {
            detail: 'Embedding generation failed'
          }
        }
      } as AxiosError

      const result = parseError(axiosError)
      
      expect(result.title).toBe('Embedding Generation Failed')
      expect(result.actionable).toContain('nomic-embed-text')
      expect(result.retryable).toBe(true)
    })

    it('handles RAG error codes', () => {
      const axiosError = {
        isAxiosError: true,
        response: {
          status: 400,
          data: {
            error: 'RAG-001: Upload failed'
          }
        }
      } as AxiosError

      const result = parseError(axiosError)
      
      expect(result.title).toBe('Upload Failed')
      expect(result.retryable).toBe(true)
    })

    it('handles session expired (401)', () => {
      const axiosError = {
        isAxiosError: true,
        response: {
          status: 401,
          data: {}
        }
      } as AxiosError

      const result = parseError(axiosError)
      
      expect(result.title).toBe('Session Expired')
      expect(result.retryable).toBe(false)
    })

    it('handles file too large (413)', () => {
      const axiosError = {
        isAxiosError: true,
        response: {
          status: 413,
          data: {}
        }
      } as AxiosError

      const result = parseError(axiosError)
      
      expect(result.title).toBe('File Too Large')
      expect(result.message).toContain('50MB')
      expect(result.retryable).toBe(false)
    })

    it('handles timeout errors', () => {
      const axiosError = {
        isAxiosError: true,
        code: 'ECONNABORTED'
      } as AxiosError

      const result = parseError(axiosError)
      
      expect(result.title).toBe('Request Timeout')
      expect(result.retryable).toBe(true)
    })

    it('handles unknown errors', () => {
      const error = { unknown: 'error' }
      const result = parseError(error)
      
      expect(result.title).toBe('Unexpected Error')
      expect(result.retryable).toBe(true)
    })
  })

  describe('formatErrorForDisplay', () => {
    it('formats basic error', () => {
      const error = {
        title: 'Test Error',
        message: 'Test message',
        retryable: false
      }

      const result = formatErrorForDisplay(error)
      expect(result).toBe('Test Error: Test message')
    })

    it('formats error with actionable', () => {
      const error = {
        title: 'Test Error',
        message: 'Test message',
        actionable: 'Do this action',
        retryable: false
      }

      const result = formatErrorForDisplay(error)
      expect(result).toContain('Test Error: Test message')
      expect(result).toContain('Do this action')
    })

    it('formats retryable error', () => {
      const error = {
        title: 'Test Error',
        message: 'Test message',
        retryable: true
      }

      const result = formatErrorForDisplay(error)
      expect(result).toContain('may be temporary')
    })
  })

  describe('retryWithBackoff', () => {
    it('succeeds on first attempt', async () => {
      const fn = jest.fn().mockResolvedValue('success')
      const result = await retryWithBackoff(fn)
      
      expect(result).toBe('success')
      expect(fn).toHaveBeenCalledTimes(1)
    })

    it('retries on failure and succeeds', async () => {
      const fn = jest.fn()
        .mockRejectedValueOnce(new Error('Fail 1'))
        .mockResolvedValue('success')

      const onRetry = jest.fn()
      const result = await retryWithBackoff(fn, { onRetry })
      
      expect(result).toBe('success')
      expect(fn).toHaveBeenCalledTimes(2)
      expect(onRetry).toHaveBeenCalledTimes(1)
    })

    it('stops retrying after max attempts', async () => {
      const error = new Error('Always fails')
      const fn = jest.fn().mockRejectedValue(error)

      const onRetry = jest.fn()
      await expect(
        retryWithBackoff(fn, { maxRetries: 2, initialDelay: 10, onRetry })
      ).rejects.toThrow('Always fails')
      
      expect(fn).toHaveBeenCalledTimes(2)
      expect(onRetry).toHaveBeenCalledTimes(1)
    })

    it('does not retry non-retryable errors', async () => {
      const axiosError = {
        isAxiosError: true,
        response: {
          status: 413,
          data: {}
        }
      } as AxiosError

      const fn = jest.fn().mockRejectedValue(axiosError)
      
      await expect(retryWithBackoff(fn)).rejects.toEqual(axiosError)
      expect(fn).toHaveBeenCalledTimes(1)
    })

    it('uses exponential backoff', async () => {
      const fn = jest.fn()
        .mockRejectedValueOnce(new Error('Fail 1'))
        .mockRejectedValueOnce(new Error('Fail 2'))
        .mockResolvedValue('success')

      const delays: number[] = []
      const onRetry = (attempt: number, delay: number) => {
        delays.push(delay)
      }

      await retryWithBackoff(fn, { 
        initialDelay: 100, 
        maxDelay: 1000,
        onRetry 
      })
      
      expect(delays[0]).toBe(100)  // First retry: 100ms
      expect(delays[1]).toBe(200)  // Second retry: 200ms (doubled)
    })
  })
})
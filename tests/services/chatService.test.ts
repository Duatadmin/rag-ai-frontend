import chatService from '../../src/services/chatService'
import api from '../../src/services/api'

jest.mock('../../src/services/api')

const mockApi = api as jest.Mocked<typeof api>

describe('chatService', () => {
  const mockSessionId = 'test-session-123'
  const mockMessage = 'Test message'

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('sendMessage', () => {
    test('sends message successfully with correct payload', async () => {
      const mockResponse = {
        response: 'Test response',
        sources: [
          {
            chunk_id: 'chunk-1',
            content: 'Test content',
            relevance_score: 0.9,
          },
        ],
        response_time_ms: 100,
      }

      mockApi.post.mockResolvedValue({ data: mockResponse })

      const result = await chatService.sendMessage(mockMessage, mockSessionId)

      expect(mockApi.post).toHaveBeenCalledWith('/api/chat', {
        message: mockMessage,
        session_id: mockSessionId,
      })
      expect(result).toEqual(mockResponse)
    })

    test('trims whitespace from message', async () => {
      const messageWithWhitespace = '  Test message  '
      const mockResponse = {
        response: 'Test response',
        sources: [],
        response_time_ms: 50,
      }

      mockApi.post.mockResolvedValue({ data: mockResponse })

      await chatService.sendMessage(messageWithWhitespace, mockSessionId)

      expect(mockApi.post).toHaveBeenCalledWith('/api/chat', {
        message: 'Test message',
        session_id: mockSessionId,
      })
    })

    test('throws error for empty message', async () => {
      await expect(chatService.sendMessage('', mockSessionId)).rejects.toThrow(
        'Message cannot be empty'
      )

      await expect(chatService.sendMessage('   ', mockSessionId)).rejects.toThrow(
        'Message cannot be empty'
      )

      expect(mockApi.post).not.toHaveBeenCalled()
    })

    test('throws error for message exceeding character limit', async () => {
      const longMessage = 'a'.repeat(2001)

      await expect(chatService.sendMessage(longMessage, mockSessionId)).rejects.toThrow(
        'Message exceeds 2000 character limit'
      )

      expect(mockApi.post).not.toHaveBeenCalled()
    })

    test('throws error for missing session ID', async () => {
      await expect(chatService.sendMessage(mockMessage, '')).rejects.toThrow(
        'Session ID is required'
      )

      await expect(chatService.sendMessage(mockMessage, null as any)).rejects.toThrow(
        'Session ID is required'
      )

      expect(mockApi.post).not.toHaveBeenCalled()
    })

    test('handles 404 error - session not found', async () => {
      mockApi.post.mockRejectedValue({
        response: {
          status: 404,
          data: { detail: 'Session not found' },
        },
      })

      await expect(chatService.sendMessage(mockMessage, mockSessionId)).rejects.toThrow(
        'Session not found. Please upload a document first.'
      )
    })

    test('handles 400 error - validation error', async () => {
      mockApi.post.mockRejectedValue({
        response: {
          status: 400,
          data: { detail: 'Invalid message format' },
        },
      })

      await expect(chatService.sendMessage(mockMessage, mockSessionId)).rejects.toThrow(
        'Invalid message format'
      )
    })

    test('handles 400 error without detail', async () => {
      mockApi.post.mockRejectedValue({
        response: {
          status: 400,
          data: {},
        },
      })

      await expect(chatService.sendMessage(mockMessage, mockSessionId)).rejects.toThrow(
        'Invalid request'
      )
    })

    test('handles generic server error', async () => {
      mockApi.post.mockRejectedValue({
        response: {
          status: 500,
          data: { detail: 'Internal server error' },
        },
      })

      await expect(chatService.sendMessage(mockMessage, mockSessionId)).rejects.toThrow(
        'Internal server error'
      )
    })

    test('handles network error', async () => {
      mockApi.post.mockRejectedValue(new Error('Network error'))

      await expect(chatService.sendMessage(mockMessage, mockSessionId)).rejects.toThrow(
        'Network error'
      )
    })

    test('handles error without response object', async () => {
      mockApi.post.mockRejectedValue({})

      await expect(chatService.sendMessage(mockMessage, mockSessionId)).rejects.toThrow(
        'Failed to send message'
      )
    })

    test('accepts message at character limit', async () => {
      const maxMessage = 'a'.repeat(2000)
      const mockResponse = {
        response: 'Test response',
        sources: [],
        response_time_ms: 50,
      }

      mockApi.post.mockResolvedValue({ data: mockResponse })

      const result = await chatService.sendMessage(maxMessage, mockSessionId)

      expect(mockApi.post).toHaveBeenCalled()
      expect(result).toEqual(mockResponse)
    })

    test('handles response with multiple sources', async () => {
      const mockResponse = {
        response: 'Response with multiple sources',
        sources: [
          {
            chunk_id: 'chunk-1',
            content: 'First source content',
            relevance_score: 0.95,
          },
          {
            chunk_id: 'chunk-2',
            content: 'Second source content',
            relevance_score: 0.85,
          },
          {
            chunk_id: 'chunk-3',
            content: 'Third source content',
            relevance_score: 0.75,
          },
        ],
        response_time_ms: 150,
      }

      mockApi.post.mockResolvedValue({ data: mockResponse })

      const result = await chatService.sendMessage(mockMessage, mockSessionId)

      expect(result.sources).toHaveLength(3)
      expect(result.sources[0].relevance_score).toBe(0.95)
      expect(result.response_time_ms).toBe(150)
    })

    test('handles response without sources', async () => {
      const mockResponse = {
        response: 'Response without sources',
        sources: [],
        response_time_ms: 75,
      }

      mockApi.post.mockResolvedValue({ data: mockResponse })

      const result = await chatService.sendMessage(mockMessage, mockSessionId)

      expect(result.sources).toEqual([])
      expect(result.response).toBe('Response without sources')
    })
  })
})

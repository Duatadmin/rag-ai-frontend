import { renderHook, act, waitFor } from '@testing-library/react'
import React, { ReactNode } from 'react'
import useChat from '../../src/hooks/useChat'
import { SessionContext } from '../../src/contexts/SessionContext'
import chatService from '../../src/services/chatService'

jest.mock('../../src/services/chatService')

const mockChatService = chatService as jest.Mocked<typeof chatService>

describe('useChat', () => {
  const mockSessionId = 'test-session-123'

  const wrapper = ({ children }: { children: ReactNode }) => (
    <SessionContext.Provider
      value={{ sessionId: mockSessionId, createSession: jest.fn(), clearSession: jest.fn() }}
    >
      {children}
    </SessionContext.Provider>
  )

  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('initializes with empty messages and no loading state', () => {
    const { result } = renderHook(() => useChat(), { wrapper })

    expect(result.current.messages).toEqual([])
    expect(result.current.isLoading).toBe(false)
    expect(result.current.error).toBe(null)
  })

  test('sends message successfully and updates messages', async () => {
    const mockResponse = {
      response: 'This is a test response',
      sources: [
        {
          chunk_id: 'chunk-1',
          content: 'Test source content',
          relevance_score: 0.9,
        },
      ],
      response_time_ms: 100,
    }

    mockChatService.sendMessage.mockResolvedValue(mockResponse)

    const { result } = renderHook(() => useChat(), { wrapper })

    await act(async () => {
      const response = await result.current.sendMessage('Test message')
      expect(response).toContain('This is a test response')
      expect(response).toContain('Sources (1)')
    })

    await waitFor(() => {
      expect(result.current.messages).toHaveLength(2)
      expect(result.current.messages[0]).toMatchObject({
        content: 'Test message',
        isUser: true,
      })
      expect(result.current.messages[1]).toMatchObject({
        content: 'This is a test response',
        isUser: false,
        sources: mockResponse.sources,
        responseTimeMs: 100,
      })
    })

    expect(result.current.isLoading).toBe(false)
    expect(result.current.lastSources).toEqual(mockResponse.sources)
  })

  test('handles API error and displays error message', async () => {
    const errorMessage = 'Network error occurred'
    mockChatService.sendMessage.mockRejectedValue(new Error(errorMessage))

    const { result } = renderHook(() => useChat(), { wrapper })

    await act(async () => {
      const response = await result.current.sendMessage('Test message')
      expect(response).toBe(`Error: ${errorMessage}`)
    })

    await waitFor(() => {
      expect(result.current.messages).toHaveLength(2)
      expect(result.current.messages[1]).toMatchObject({
        content: `Error: ${errorMessage}`,
        isUser: false,
      })
    })

    expect(result.current.error).toBe(errorMessage)
    expect(result.current.isLoading).toBe(false)
  })

  test('handles session not found error', async () => {
    const noSessionWrapper = ({ children }: { children: ReactNode }) => (
      <SessionContext.Provider
        value={{ sessionId: null, createSession: jest.fn(), clearSession: jest.fn() }}
      >
        {children}
      </SessionContext.Provider>
    )

    const { result } = renderHook(() => useChat(), { wrapper: noSessionWrapper })

    await act(async () => {
      const response = await result.current.sendMessage('Test message')
      expect(response).toBe('No active session. Please upload a document first.')
    })

    expect(result.current.error).toBe('No active session. Please upload a document first.')
    expect(mockChatService.sendMessage).not.toHaveBeenCalled()
  })

  test('clears messages and error when clearMessages is called', () => {
    const { result } = renderHook(() => useChat(), { wrapper })

    act(() => {
      result.current.clearMessages()
    })

    expect(result.current.messages).toEqual([])
    expect(result.current.error).toBe(null)
  })

  test('sets loading state while sending message', async () => {
    let resolvePromise: (value: any) => void
    const promise = new Promise(resolve => {
      resolvePromise = resolve
    })

    mockChatService.sendMessage.mockReturnValue(promise as any)

    const { result } = renderHook(() => useChat(), { wrapper })

    act(() => {
      result.current.sendMessage('Test message')
    })

    expect(result.current.isLoading).toBe(true)

    await act(async () => {
      resolvePromise!({
        response: 'Response',
        sources: [],
        response_time_ms: 50,
      })
      await promise
    })

    expect(result.current.isLoading).toBe(false)
  })

  test('formats sources with relevance scores', async () => {
    const mockResponse = {
      response: 'Test response',
      sources: [
        {
          chunk_id: 'chunk-1',
          content:
            'A very long source content that should be truncated after 200 characters. This is additional text to make it longer than the limit. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
          relevance_score: 0.956,
        },
      ],
      response_time_ms: 75,
    }

    mockChatService.sendMessage.mockResolvedValue(mockResponse)

    const { result } = renderHook(() => useChat(), { wrapper })

    await act(async () => {
      const response = await result.current.sendMessage('Test message')
      expect(response).toContain('Source 1 (Relevance: 95.6%)')
      expect(response).toContain('...')
    })
  })

  test('handles multiple sources correctly', async () => {
    const mockResponse = {
      response: 'Response with multiple sources',
      sources: [
        {
          chunk_id: 'chunk-1',
          content: 'First source',
          relevance_score: 0.9,
        },
        {
          chunk_id: 'chunk-2',
          content: 'Second source',
          relevance_score: 0.85,
        },
        {
          chunk_id: 'chunk-3',
          content: 'Third source',
          relevance_score: 0.8,
        },
      ],
      response_time_ms: 120,
    }

    mockChatService.sendMessage.mockResolvedValue(mockResponse)

    const { result } = renderHook(() => useChat(), { wrapper })

    await act(async () => {
      const response = await result.current.sendMessage('Test message')
      expect(response).toContain('Sources (3)')
      expect(response).toContain('Source 1')
      expect(response).toContain('Source 2')
      expect(response).toContain('Source 3')
    })

    expect(result.current.lastSources).toHaveLength(3)
  })

  test('handles response without sources', async () => {
    const mockResponse = {
      response: 'Response without sources',
      sources: [],
      response_time_ms: 50,
    }

    mockChatService.sendMessage.mockResolvedValue(mockResponse)

    const { result } = renderHook(() => useChat(), { wrapper })

    await act(async () => {
      const response = await result.current.sendMessage('Test message')
      expect(response).toBe('Response without sources')
      expect(response).not.toContain('Sources')
    })

    expect(result.current.lastSources).toEqual([])
  })
})

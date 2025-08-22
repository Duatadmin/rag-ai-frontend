import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ChatInterface from '../../../src/components/Chat/ChatInterface'
import { SessionContext } from '../../../src/contexts/SessionContext'
import * as chatService from '../../../src/services/chatService'

jest.mock('../../../src/services/chatService')
jest.mock('react-chatbotify', () => ({
  __esModule: true,
  default: ({ flow, settings }: any) => {
    const handleSendMessage = async (message: string) => {
      if (flow.user_query?.message) {
        const response = await flow.user_query.message({ userInput: message })
        const botMessage = document.createElement('div')
        botMessage.setAttribute('data-testid', 'bot-message')
        botMessage.innerHTML = response
        document.body.appendChild(botMessage)
      }
    }

    return (
      <div data-testid="chat-interface">
        <div data-testid="chat-header">{settings?.header?.title}</div>
        <div data-testid="chat-window">
          <div data-testid="chat-messages"></div>
        </div>
        <div data-testid="chat-input-container">
          <input
            data-testid="chat-input"
            placeholder={settings?.chatInput?.enabledPlaceholderText}
            maxLength={settings?.chatInput?.characterLimit}
            onKeyPress={e => {
              if (e.key === 'Enter' && settings?.chatInput?.sendWithEnter) {
                handleSendMessage((e.target as HTMLInputElement).value)
              }
            }}
          />
          <button
            data-testid="send-button"
            onClick={() => {
              const input = document.querySelector('[data-testid="chat-input"]') as HTMLInputElement
              if (input) {
                handleSendMessage(input.value)
              }
            }}
          >
            {settings?.chatInput?.sendButtonIcon}
          </button>
        </div>
      </div>
    )
  },
  Flow: {},
}))

const mockChatService = chatService as jest.Mocked<typeof chatService>

describe('ChatInterface', () => {
  const mockSessionId = 'test-session-123'

  beforeEach(() => {
    jest.clearAllMocks()
    mockChatService.default = {
      sendMessage: jest.fn(),
    }
  })

  const renderWithSession = (sessionId: string | null = mockSessionId) => {
    return render(
      <SessionContext.Provider
        value={{ sessionId, createSession: jest.fn(), clearSession: jest.fn() }}
      >
        <ChatInterface />
      </SessionContext.Provider>
    )
  }

  test('renders chat interface with react-chatbotify', () => {
    renderWithSession()

    expect(screen.getByTestId('chat-interface')).toBeInTheDocument()
    expect(screen.getByTestId('chat-header')).toHaveTextContent('Document Assistant')
    expect(screen.getByTestId('chat-input')).toBeInTheDocument()
    expect(screen.getByTestId('send-button')).toBeInTheDocument()
  })

  test('displays correct placeholder text in input', () => {
    renderWithSession()

    const input = screen.getByTestId('chat-input')
    expect(input).toHaveAttribute('placeholder', 'Ask me about your documents...')
  })

  test('enforces character limit on input', () => {
    renderWithSession()

    const input = screen.getByTestId('chat-input')
    expect(input).toHaveAttribute('maxLength', '2000')
  })

  test('sends message when send button is clicked', async () => {
    const mockResponse = {
      response: 'This is a test response',
      sources: [],
      response_time_ms: 100,
    }

    mockChatService.default.sendMessage = jest.fn().mockResolvedValue(mockResponse)

    renderWithSession()

    const input = screen.getByTestId('chat-input') as HTMLInputElement
    const sendButton = screen.getByTestId('send-button')

    await userEvent.type(input, 'Test message')
    await userEvent.click(sendButton)

    await waitFor(() => {
      expect(mockChatService.default.sendMessage).toHaveBeenCalledWith(
        'Test message',
        mockSessionId
      )
    })
  })

  test('sends message when Enter key is pressed', async () => {
    const mockResponse = {
      response: 'This is a test response',
      sources: [],
      response_time_ms: 100,
    }

    mockChatService.default.sendMessage = jest.fn().mockResolvedValue(mockResponse)

    renderWithSession()

    const input = screen.getByTestId('chat-input')

    await userEvent.type(input, 'Test message{Enter}')

    await waitFor(() => {
      expect(mockChatService.default.sendMessage).toHaveBeenCalledWith(
        'Test message',
        mockSessionId
      )
    })
  })

  test('displays error message when API call fails', async () => {
    mockChatService.default.sendMessage = jest.fn().mockRejectedValue(new Error('Network error'))

    renderWithSession()

    const input = screen.getByTestId('chat-input')
    await userEvent.type(input, 'Test message{Enter}')

    await waitFor(() => {
      const errorMessage = screen.getByTestId('bot-message')
      expect(errorMessage).toHaveTextContent('Error: Network error')
    })
  })

  test('displays sources when available in response', async () => {
    const mockResponse = {
      response: 'This is a response with sources',
      sources: [
        {
          chunk_id: 'chunk-1',
          content: 'Source content 1',
          relevance_score: 0.95,
        },
        {
          chunk_id: 'chunk-2',
          content: 'Source content 2',
          relevance_score: 0.85,
        },
      ],
      response_time_ms: 150,
    }

    mockChatService.default.sendMessage = jest.fn().mockResolvedValue(mockResponse)

    renderWithSession()

    const input = screen.getByTestId('chat-input')
    await userEvent.type(input, 'Test message{Enter}')

    await waitFor(() => {
      const botMessage = screen.getByTestId('bot-message')
      expect(botMessage).toHaveTextContent('Sources (2)')
      expect(botMessage).toHaveTextContent('Source 1 (Relevance: 95.0%)')
      expect(botMessage).toHaveTextContent('Source 2 (Relevance: 85.0%)')
    })
  })

  test('renders markdown content correctly', async () => {
    const mockResponse = {
      response: '**Bold text** and *italic text* with `code`',
      sources: [],
      response_time_ms: 100,
    }

    mockChatService.default.sendMessage = jest.fn().mockResolvedValue(mockResponse)

    renderWithSession()

    const input = screen.getByTestId('chat-input')
    await userEvent.type(input, 'Test message{Enter}')

    await waitFor(() => {
      const botMessage = screen.getByTestId('bot-message')
      expect(botMessage.innerHTML).toContain('<strong>Bold text</strong>')
      expect(botMessage.innerHTML).toContain('<em>italic text</em>')
      expect(botMessage.innerHTML).toContain('<code')
    })
  })

  test('handles empty message validation', async () => {
    renderWithSession()

    const input = screen.getByTestId('chat-input')
    await userEvent.type(input, '   {Enter}')

    await waitFor(() => {
      const botMessage = screen.getByTestId('bot-message')
      expect(botMessage).toHaveTextContent('Please enter a message')
    })

    expect(mockChatService.default.sendMessage).not.toHaveBeenCalled()
  })

  test('handles session not found error', async () => {
    renderWithSession(null)

    const input = screen.getByTestId('chat-input')
    await userEvent.type(input, 'Test message{Enter}')

    await waitFor(() => {
      const botMessage = screen.getByTestId('bot-message')
      expect(botMessage).toHaveTextContent('No active session')
    })
  })

  test('displays initial greeting message', () => {
    renderWithSession()

    expect(screen.getByTestId('chat-interface')).toBeInTheDocument()
  })
})

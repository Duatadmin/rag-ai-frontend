import React, { useState, useEffect, useMemo } from 'react'
import ChatBot, { Flow } from 'react-chatbotify'
import HtmlRenderer from '@rcb-plugins/html-renderer'
import { useSession } from '../../contexts/SessionContext'
import { useChat } from '../../hooks/useChat'
import { useModelProvider } from '../../contexts/ModelProviderContext'

const ChatInterface: React.FC = () => {
  const { sessionId } = useSession()
  const { sendMessage } = useChat()
  const { currentProvider, modelInfo } = useModelProvider()
  const [flow, setFlow] = useState<Flow>({})
  
  // Initialize HTML renderer plugin
  const plugins = useMemo(() => [HtmlRenderer()], [])
  
  // Debug logging
  console.log('ChatInterface - sessionId:', sessionId, 'type:', typeof sessionId)
  console.log('ChatInterface - currentProvider:', currentProvider, 'modelInfo:', modelInfo)

  useEffect(() => {
    const providerName = currentProvider === 'openai' ? 'OpenAI' : 'Local (Ollama)'
    const modelName = modelInfo?.chat_model || 'Loading...'
    
    const chatFlow: Flow = {
      start: {
        message: `Hello! I'm ready to help you with your documents using ${providerName} (${modelName}). What would you like to know?`,
        path: 'user_query',
      },
      user_query: {
        message: async (params: any) => {
          if (!params?.userInput || String(params.userInput).trim() === '') {
            return 'Please enter a message.'
          }

          const response = await sendMessage(String(params.userInput))
          const modelIndicator = currentProvider === 'openai' ? ' [OpenAI]' : ' [Local]'
          
          // The response is already formatted with inline styles, just add model indicator
          const formattedResponse = response + `<br/><span style="font-size: 0.75em; color: #9ca3af;">${modelIndicator}</span>`
          return formattedResponse
        },
        path: 'user_query',
      },
    }
    
    console.log('ChatInterface - flow object:', chatFlow)
    setFlow(chatFlow)
  }, [sendMessage, currentProvider, modelInfo])

  const settings = useMemo(() => {
    const settingsObj = {
    general: {
      primaryColor: '#3b82f6',
      secondaryColor: '#e5e7eb',
      fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
      embedded: false,
      desktopEnabled: true,
      mobileEnabled: true,
      showHeader: true,
      showFooter: false,
      showInputRow: true,
      actionDisabledIcon: '⏳',
    },
    notification: {
      disabled: false,
      sound: false,
      showCount: true,
    },
    header: {
      title: `Document Assistant (${currentProvider === 'openai' ? 'OpenAI' : 'Local'})`,
      showAvatar: true,
      avatar: currentProvider === 'openai' ? '🌐' : '🏠',
    },
    chatWindow: {
      showScrollbar: true,
      autoJumpToBottom: true,
      showMessagePrompt: true,
    },
    chatInput: {
      enabledPlaceholderText: 'Ask me about your documents...',
      disabledPlaceholderText: 'Processing...',
      characterLimit: 2000,
      showCharacterCount: true,
      botDelay: 0,
      sendButtonIcon: '➤',
      blockSpam: true,
      sendWithEnter: true,
      sendWithShift: false,
    },
    chatHistory: {
      disabled: false,
      maxEntries: 50,
      storageKey: `rag-chat-history-${String(sessionId || 'default')}`,
      viewChatHistoryButtonText: 'Load Chat History',
      chatHistoryLineBreakText: '----- Previous Conversation -----',
    },
    botBubble: {
      showAvatar: true,
      avatar: '🤖',
      simStream: true,
      streamSpeed: 30,
    },
    userBubble: {
      showAvatar: true,
      avatar: '👤',
      dangerouslySetInnerHtml: false,
    },
    voice: {
      disabled: true,
    },
    footer: {
      text: '',
    },
    fileAttachment: {
      disabled: true,
    },
    emoji: {
      disabled: false,
    },
  }
    console.log('ChatInterface - settings object:', settingsObj)
    console.log('ChatInterface - storageKey:', settingsObj.chatHistory.storageKey, 'type:', typeof settingsObj.chatHistory.storageKey)
    return settingsObj
  }, [sessionId, currentProvider]) as any

  const styles = useMemo(() => ({
    headerStyle: {
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: 'white',
      padding: '15px',
      borderRadius: '10px 10px 0 0',
    },
    chatWindowStyle: {
      backgroundColor: '#f9fafb',
    },
    chatInputContainerStyle: {
      backgroundColor: 'white',
      borderTop: '1px solid #e5e7eb',
    },
    chatInputAreaStyle: {
      fontSize: '14px',
      padding: '10px',
      resize: 'none' as const,
    },
    userBubbleStyle: {
      backgroundColor: '#3b82f6',
      color: 'white',
      borderRadius: '18px',
      padding: '10px 15px',
      maxWidth: '70%',
      wordWrap: 'break-word' as const,
    },
    botBubbleStyle: {
      backgroundColor: '#e5e7eb',
      color: '#1f2937',
      borderRadius: '18px',
      padding: '10px 15px',
      maxWidth: '70%',
      wordWrap: 'break-word' as const,
    },
    sendButtonStyle: {
      backgroundColor: '#3b82f6',
      color: 'white',
      borderRadius: '50%',
      width: '35px',
      height: '35px',
      border: 'none',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    sendButtonHoveredStyle: {
      backgroundColor: '#2563eb',
      filter: 'brightness(1.1)',
    },
    chatHistoryButtonStyle: {
      backgroundColor: '#3b82f6',
      color: 'white',
      border: 'none',
      padding: '8px 12px',
      borderRadius: '5px',
      cursor: 'pointer',
      fontSize: '13px',
    },
    chatHistoryButtonHoveredStyle: {
      backgroundColor: '#2563eb',
    },
    loadingSpinnerStyle: {
      borderColor: '#3b82f6',
    },
    chatWindowMaxHeight: 500,
  }), []) as any

  // Don't render the chatbot until we have a valid session and flow
  if (!sessionId || Object.keys(flow).length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 p-4">
        <div className="w-full max-w-2xl text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Initializing chat session...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 p-4">
      <div className="w-full max-w-2xl">
        <ChatBot flow={flow} settings={settings} styles={styles} plugins={plugins} />
      </div>
    </div>
  )
}

export default ChatInterface

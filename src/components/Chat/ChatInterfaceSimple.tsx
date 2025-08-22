import React from 'react'
import ChatBot from 'react-chatbotify'
import { useChat } from '../../hooks/useChat'
import { useSession } from '../../contexts/SessionContext'

const ChatInterfaceSimple: React.FC = () => {
  const { sendMessage } = useChat()
  const { sessionId } = useSession()

  const flow = {
    start: {
      message: "Hello! I'm ready to help you with your documents. What would you like to know?",
      path: "loop"
    },
    loop: {
      message: async (params: any) => {
        if (!params?.userInput || String(params.userInput).trim() === '') {
          return 'Please enter a message.'
        }
        
        if (!sessionId) {
          return 'No active session. Please upload a document first.'
        }

        try {
          console.log('Sending message to RAG:', params.userInput)
          const response = await sendMessage(String(params.userInput))
          return response
        } catch (error) {
          console.error('Error sending message:', error)
          return 'Sorry, there was an error processing your request. Please try again.'
        }
      },
      path: "loop"
    }
  }

  // Basic settings that should work
  const settings = {
    general: {
      primaryColor: '#3b82f6',
      secondaryColor: '#e5e7eb',
      fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
      showHeader: true,
      showFooter: false,
      showInputRow: true,
    },
    header: {
      title: 'Document Assistant',
      showAvatar: true,
      avatar: '🤖',
    },
    chatInput: {
      enabledPlaceholderText: 'Ask me about your documents...',
      disabledPlaceholderText: 'Processing...',
      characterLimit: 2000,
      showCharacterCount: true,
      botDelay: 0,
      sendButtonIcon: '➤',
      sendWithEnter: true,
    },
    botBubble: {
      showAvatar: true,
      avatar: '🤖',
      simStream: true,
      streamSpeed: 30,
      dangerouslySetInnerHtml: true,
    },
    userBubble: {
      showAvatar: true,
      avatar: '👤',
    },
  }

  // Basic styles
  const styles = {
    headerStyle: {
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: 'white',
      padding: '15px',
      borderRadius: '10px 10px 0 0',
    },
    chatWindowStyle: {
      backgroundColor: '#f9fafb',
    },
    userBubbleStyle: {
      backgroundColor: '#3b82f6',
      color: 'white',
      borderRadius: '18px',
      padding: '10px 15px',
      maxWidth: '70%',
    },
    botBubbleStyle: {
      backgroundColor: '#e5e7eb',
      color: '#1f2937',
      borderRadius: '18px',
      padding: '10px 15px',
      maxWidth: '70%',
    },
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 p-4">
      <div className="w-full max-w-2xl">
        <ChatBot flow={flow} settings={settings} styles={styles} />
      </div>
    </div>
  )
}

export default ChatInterfaceSimple
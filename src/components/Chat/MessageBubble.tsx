interface MessageBubbleProps {
  message: string
  isUser: boolean
}

export const MessageBubble = ({ message, isUser }: MessageBubbleProps) => {
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      <div
        className={`max-w-[70%] p-3 rounded-lg ${
          isUser ? 'bg-primary-500 text-white' : 'bg-gray-100 text-gray-800'
        }`}
      >
        {message}
      </div>
    </div>
  )
}

export default MessageBubble

import { render, screen } from '@testing-library/react'
import MessageBubble from '../../src/components/Chat/MessageBubble'

describe('MessageBubble Component', () => {
  it('renders user message with correct styling', () => {
    render(<MessageBubble message="Hello from user" isUser={true} />)
    const message = screen.getByText('Hello from user')
    expect(message).toBeInTheDocument()
    expect(message.parentElement).toHaveClass('bg-primary-500', 'text-white')
  })

  it('renders bot message with correct styling', () => {
    render(<MessageBubble message="Hello from bot" isUser={false} />)
    const message = screen.getByText('Hello from bot')
    expect(message).toBeInTheDocument()
    expect(message.parentElement).toHaveClass('bg-gray-100', 'text-gray-800')
  })

  it('aligns user messages to the right', () => {
    const { container } = render(<MessageBubble message="User message" isUser={true} />)
    const wrapper = container.firstChild
    expect(wrapper).toHaveClass('justify-end')
  })

  it('aligns bot messages to the left', () => {
    const { container } = render(<MessageBubble message="Bot message" isUser={false} />)
    const wrapper = container.firstChild
    expect(wrapper).toHaveClass('justify-start')
  })
})

import { render, screen } from '@testing-library/react'
import App from '../../src/App'

describe('App Component', () => {
  it('renders the main heading', () => {
    render(<App />)
    const heading = screen.getByText('RAG AI Application')
    expect(heading).toBeInTheDocument()
  })

  it('renders the description text', () => {
    render(<App />)
    const description = screen.getByText('React + TypeScript + Tailwind CSS Foundation')
    expect(description).toBeInTheDocument()
  })

  it('renders the test button', () => {
    render(<App />)
    const button = screen.getByRole('button', { name: /test button/i })
    expect(button).toBeInTheDocument()
  })

  it('has correct CSS classes for layout', () => {
    const { container } = render(<App />)
    const mainDiv = container.firstChild
    expect(mainDiv).toHaveClass('min-h-screen', 'bg-gray-50')
  })
})

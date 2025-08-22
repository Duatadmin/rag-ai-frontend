import React from 'react'
import ModelToggle from '../ModelToggle/ModelToggle'

export const Header: React.FC = () => {
  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo and Title */}
          <div className="flex items-center">
            <h1 className="text-2xl font-bold text-gray-800">RAG AI Assistant</h1>
            <span className="ml-2 text-sm text-gray-500">Document Q&A System</span>
          </div>

          {/* Navigation and Model Toggle */}
          <div className="flex items-center gap-4">
            <nav className="flex gap-4">
              <button className="text-gray-600 hover:text-primary-600 transition-colors">Chat</button>
              <button className="text-gray-600 hover:text-primary-600 transition-colors">
                Documents
              </button>
            </nav>
            <div className="border-l border-gray-300 pl-4">
              <ModelToggle />
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

export default Header

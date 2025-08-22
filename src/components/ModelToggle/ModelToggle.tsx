import React, { useState, useEffect } from 'react'
import { useModelProvider } from '../../contexts/ModelProviderContext'
import ApiKeyModal from '../Settings/ApiKeyModal'
import { settingsService } from '../../services/settingsService'

const ModelToggle: React.FC = () => {
  const { currentProvider, modelInfo, settings, isLoading, error, switchProvider } = useModelProvider()
  const [isSwitching, setIsSwitching] = useState(false)
  const [showApiKeyModal, setShowApiKeyModal] = useState(false)
  const [openAIKeyStatus, setOpenAIKeyStatus] = useState<{ isConfigured: boolean; isValid: boolean } | null>(null)

  useEffect(() => {
    // Check OpenAI API key status on mount
    checkOpenAIKeyStatus()
  }, [])

  const checkOpenAIKeyStatus = async () => {
    try {
      const status = await settingsService.getApiKeyStatus('openai')
      setOpenAIKeyStatus({
        isConfigured: status.is_configured,
        isValid: status.is_valid,
      })
    } catch (err) {
      console.error('Failed to check OpenAI key status:', err)
    }
  }

  const handleToggle = async () => {
    const newProvider = currentProvider === 'ollama' ? 'openai' : 'ollama'
    
    // Check if switching to OpenAI and key is not configured
    if (newProvider === 'openai') {
      // First check the current API key status
      await checkOpenAIKeyStatus()
      
      if (!openAIKeyStatus?.isConfigured || !openAIKeyStatus?.isValid) {
        // Show API key modal instead of switching
        setShowApiKeyModal(true)
        return
      }
    }

    setIsSwitching(true)
    try {
      await switchProvider(newProvider)
    } catch (err) {
      console.error('Failed to switch provider:', err)
    } finally {
      setIsSwitching(false)
    }
  }

  // Don't show toggle if switching is not allowed
  if (settings && !settings.allow_model_switching) {
    return null
  }

  const isOpenAI = currentProvider === 'openai'
  const statusColor = modelInfo?.status === 'active' ? 'text-green-500' : 'text-red-500'

  const handleApiKeySuccess = async () => {
    // After successfully setting API key, check status and switch to OpenAI
    await checkOpenAIKeyStatus()
    await switchProvider('openai')
  }

  return (
    <>
      <div className="flex items-center space-x-3 bg-white rounded-lg shadow-sm p-3">
      {/* Model Label */}
      <span className="text-sm font-medium text-gray-700">
        Model:
      </span>

      {/* Toggle Switch */}
      <button
        onClick={handleToggle}
        disabled={isLoading || isSwitching}
        className={`
          relative inline-flex h-6 w-11 items-center rounded-full
          transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
          ${isOpenAI ? 'bg-green-600' : 'bg-gray-600'}
          ${isLoading || isSwitching ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        `}
        aria-label="Toggle model provider"
      >
        <span
          className={`
            inline-block h-4 w-4 transform rounded-full bg-white transition-transform
            ${isOpenAI ? 'translate-x-6' : 'translate-x-1'}
          `}
        />
      </button>

      {/* Provider Name */}
      <div className="flex flex-col">
        <span className={`text-sm font-semibold ${isOpenAI ? 'text-green-600' : 'text-gray-600'}`}>
          {isOpenAI ? 'OpenAI' : 'Local (Ollama)'}
        </span>
        {modelInfo && (
          <span className="text-xs text-gray-500">
            {modelInfo.chat_model}
          </span>
        )}
      </div>

      {/* Settings Button (for OpenAI) */}
      {isOpenAI && (
        <button
          onClick={() => setShowApiKeyModal(true)}
          className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
          title="Configure OpenAI API Key"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>
      )}

      {/* Status Indicator */}
      {modelInfo && (
        <div className={`flex items-center space-x-1`}>
          <div className={`h-2 w-2 rounded-full ${modelInfo.status === 'active' ? 'bg-green-500' : 'bg-red-500'}`} />
          <span className={`text-xs ${statusColor}`}>
            {modelInfo.status === 'active' ? 'Active' : 'Unhealthy'}
          </span>
        </div>
      )}

      {/* Loading Spinner */}
      {(isLoading || isSwitching) && (
        <div className="ml-2">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="absolute top-full left-0 mt-1 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-600 whitespace-nowrap">
          {error}
        </div>
      )}
      </div>

      {/* API Key Modal */}
      <ApiKeyModal
        isOpen={showApiKeyModal}
        onClose={() => setShowApiKeyModal(false)}
        onSuccess={handleApiKeySuccess}
        provider="openai"
      />
    </>
  )
}

export default ModelToggle
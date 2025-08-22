import React, { useState, useEffect } from 'react'
import Modal from '../Modal/Modal'
import { settingsService } from '../../services/settingsService'

interface ApiKeyModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
  provider?: 'openai'
}

const ApiKeyModal: React.FC<ApiKeyModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  provider = 'openai',
}) => {
  const [apiKey, setApiKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isValidating, setIsValidating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentKeyStatus, setCurrentKeyStatus] = useState<{
    isConfigured: boolean
    isValid: boolean
    maskedKey?: string
  } | null>(null)

  useEffect(() => {
    if (isOpen) {
      // Check current API key status when modal opens
      checkCurrentKeyStatus()
    } else {
      // Reset form when modal closes
      setApiKey('')
      setShowKey(false)
      setError(null)
    }
  }, [isOpen])

  const checkCurrentKeyStatus = async () => {
    try {
      const status = await settingsService.getApiKeyStatus(provider)
      setCurrentKeyStatus({
        isConfigured: status.is_configured,
        isValid: status.is_valid,
        maskedKey: status.masked_key,
      })
    } catch (err) {
      console.error('Failed to check API key status:', err)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!apiKey.trim()) {
      setError('Please enter an API key')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const result = await settingsService.setApiKey(provider, apiKey)
      
      if (result.is_valid) {
        // Success
        if (onSuccess) {
          onSuccess()
        }
        onClose()
      } else {
        setError('Invalid API key. Please check your key and try again.')
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.detail || 'Failed to set API key'
      setError(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  const handleTestConnection = async () => {
    if (!apiKey.trim()) {
      setError('Please enter an API key to test')
      return
    }

    setIsValidating(true)
    setError(null)

    try {
      // Set the API key temporarily to test it
      const result = await settingsService.setApiKey(provider, apiKey)
      
      if (result.is_valid) {
        setError(null)
        alert('Connection successful! The API key is valid.')
      } else {
        setError('Connection failed. The API key appears to be invalid.')
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.detail || 'Failed to test connection'
      setError(errorMessage)
    } finally {
      setIsValidating(false)
    }
  }

  const handleRemoveKey = async () => {
    if (!confirm('Are you sure you want to remove the current API key?')) {
      return
    }

    try {
      await settingsService.deleteApiKey(provider)
      await checkCurrentKeyStatus()
      setApiKey('')
    } catch (err) {
      console.error('Failed to remove API key:', err)
      setError('Failed to remove API key')
    }
  }

  const providerName = provider === 'openai' ? 'OpenAI' : provider

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`${providerName} API Key Configuration`} size="md">
      <div className="space-y-4">
        {/* Current Status */}
        {currentKeyStatus && currentKeyStatus.isConfigured && (
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-700">Current API Key</p>
                <p className="text-sm text-gray-500">
                  {currentKeyStatus.maskedKey || 'Configured'}
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    currentKeyStatus.isValid
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {currentKeyStatus.isValid ? 'Valid' : 'Invalid'}
                </span>
                <button
                  onClick={handleRemoveKey}
                  className="text-sm text-red-600 hover:text-red-700"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Instructions */}
        <div className="bg-blue-50 rounded-lg p-3">
          <p className="text-sm text-blue-800">
            {provider === 'openai' && (
              <>
                You can get your OpenAI API key from{' '}
                <a
                  href="https://platform.openai.com/api-keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-medium"
                >
                  platform.openai.com/api-keys
                </a>
              </>
            )}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="apiKey" className="block text-sm font-medium text-gray-700 mb-1">
              API Key
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                id="apiKey"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={`Enter your ${providerName} API key`}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 pr-10"
                disabled={isLoading || isValidating}
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute inset-y-0 right-0 px-3 flex items-center"
              >
                {showKey ? (
                  <svg
                    className="w-5 h-5 text-gray-400"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg
                    className="w-5 h-5 text-gray-400"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-between">
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={isLoading || isValidating || !apiKey.trim()}
              className="px-4 py-2 text-sm font-medium text-blue-600 bg-white border border-blue-600 rounded-lg hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isValidating ? (
                <span className="flex items-center">
                  <svg
                    className="animate-spin -ml-1 mr-2 h-4 w-4 text-blue-600"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Testing...
                </span>
              ) : (
                'Test Connection'
              )}
            </button>

            <div className="space-x-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading || isValidating || !apiKey.trim()}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <span className="flex items-center">
                    <svg
                      className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Saving...
                  </span>
                ) : (
                  'Save API Key'
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </Modal>
  )
}

export default ApiKeyModal
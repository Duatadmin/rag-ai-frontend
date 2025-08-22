import React, { createContext, useContext, useState, useEffect } from 'react'
import { settingsService, ModelProviderInfo, SettingsInfo } from '../services/settingsService'

interface ModelProviderContextType {
  currentProvider: 'ollama' | 'openai'
  modelInfo: ModelProviderInfo | null
  settings: SettingsInfo | null
  isLoading: boolean
  error: string | null
  switchProvider: (provider: 'ollama' | 'openai') => Promise<void>
  refreshSettings: () => Promise<void>
}

const ModelProviderContext = createContext<ModelProviderContextType | undefined>(undefined)

export const useModelProvider = () => {
  const context = useContext(ModelProviderContext)
  if (!context) {
    throw new Error('useModelProvider must be used within ModelProviderProvider')
  }
  return context
}

interface ModelProviderProviderProps {
  children: React.ReactNode
}

export const ModelProviderProvider: React.FC<ModelProviderProviderProps> = ({ children }) => {
  const [currentProvider, setCurrentProvider] = useState<'ollama' | 'openai'>('ollama')
  const [modelInfo, setModelInfo] = useState<ModelProviderInfo | null>(null)
  const [settings, setSettings] = useState<SettingsInfo | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refreshSettings = async () => {
    try {
      setIsLoading(true)
      setError(null)
      
      const [settingsData, modelData] = await Promise.all([
        settingsService.getSettings(),
        settingsService.getModelProvider()
      ])
      
      setSettings(settingsData)
      setModelInfo(modelData)
      setCurrentProvider(modelData.provider as 'ollama' | 'openai')
      
      // Store in localStorage for persistence
      localStorage.setItem('modelProvider', modelData.provider)
    } catch (err) {
      console.error('Failed to load settings:', err)
      setError('Failed to load model settings')
    } finally {
      setIsLoading(false)
    }
  }

  const switchProvider = async (provider: 'ollama' | 'openai') => {
    // Check if there's an active chat session
    const sessionId = localStorage.getItem('sessionId')
    if (sessionId && currentProvider !== provider) {
      const confirmSwitch = window.confirm(
        'Switching models during an active chat session may affect response quality. Continue?'
      )
      if (!confirmSwitch) {
        return
      }
    }

    try {
      setIsLoading(true)
      setError(null)
      
      // Before switching to OpenAI, check if API key is configured
      if (provider === 'openai') {
        try {
          const keyStatus = await settingsService.getApiKeyStatus('openai')
          if (!keyStatus.is_configured) {
            setError('OpenAI API key is not configured. Please add your API key.')
            return
          }
          if (!keyStatus.is_valid) {
            setError('OpenAI API key is invalid. Please check your API key.')
            return
          }
        } catch (err) {
          console.error('Failed to check API key status:', err)
        }
      }
      
      const result = await settingsService.setModelProvider(provider)
      
      setModelInfo(result)
      setCurrentProvider(provider)
      
      // Store in localStorage
      localStorage.setItem('modelProvider', provider)
      
      // Refresh settings to get updated info
      await refreshSettings()
    } catch (err: any) {
      console.error('Failed to switch provider:', err)
      const errorMessage = err.response?.data?.detail || 'Failed to switch model provider'
      setError(errorMessage)
      throw new Error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  // Load initial settings
  useEffect(() => {
    // Check localStorage for saved provider preference
    const savedProvider = localStorage.getItem('modelProvider') as 'ollama' | 'openai' | null
    
    if (savedProvider) {
      setCurrentProvider(savedProvider)
    }
    
    refreshSettings()
  }, [])

  const value: ModelProviderContextType = {
    currentProvider,
    modelInfo,
    settings,
    isLoading,
    error,
    switchProvider,
    refreshSettings
  }

  return (
    <ModelProviderContext.Provider value={value}>
      {children}
    </ModelProviderContext.Provider>
  )
}
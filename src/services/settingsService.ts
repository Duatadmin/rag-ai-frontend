import api from './api'

export interface ModelProviderInfo {
  provider: 'ollama' | 'openai'
  chat_model: string
  embedding_model: string
  embedding_dimension: number
  status: 'active' | 'unhealthy'
}

export interface SettingsInfo {
  model_provider: string
  chat_model: string
  embedding_model: string
  embedding_dimension: number
  allow_model_switching: boolean
  available_providers: string[]
}

export interface ApiKeyStatus {
  provider: string
  is_configured: boolean
  is_valid: boolean
  masked_key?: string
}

export const settingsService = {
  async getSettings(): Promise<SettingsInfo> {
    const sessionId = localStorage.getItem('sessionId')
    const headers = sessionId ? { 'X-Session-ID': sessionId } : {}
    const response = await api.get('/api/settings', { headers })
    return response.data
  },

  async getModelProvider(): Promise<ModelProviderInfo> {
    const sessionId = localStorage.getItem('sessionId')
    const headers = sessionId ? { 'X-Session-ID': sessionId } : {}
    const response = await api.get('/api/settings/model-provider', { headers })
    return response.data
  },

  async setModelProvider(provider: 'ollama' | 'openai'): Promise<ModelProviderInfo> {
    const sessionId = localStorage.getItem('sessionId')
    const headers = sessionId ? { 'X-Session-ID': sessionId } : {}
    const response = await api.post('/api/settings/model-provider', { provider }, { headers })
    return response.data
  },

  async setApiKey(provider: 'openai', apiKey: string): Promise<ApiKeyStatus> {
    const sessionId = localStorage.getItem('sessionId')
    const headers = sessionId ? { 'X-Session-ID': sessionId } : {}
    const response = await api.post(
      '/api/settings/api-key',
      { provider, api_key: apiKey },
      { headers }
    )
    return response.data
  },

  async getApiKeyStatus(provider: 'openai'): Promise<ApiKeyStatus> {
    const sessionId = localStorage.getItem('sessionId')
    const headers = sessionId ? { 'X-Session-ID': sessionId } : {}
    const response = await api.get(`/api/settings/api-key/${provider}`, { headers })
    return response.data
  },

  async deleteApiKey(provider: 'openai'): Promise<void> {
    const sessionId = localStorage.getItem('sessionId')
    const headers = sessionId ? { 'X-Session-ID': sessionId } : {}
    await api.delete(`/api/settings/api-key/${provider}`, { headers })
  },
}
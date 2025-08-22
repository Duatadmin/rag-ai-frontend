import api from '../../src/services/api'

describe('API Service', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  describe('Base Configuration', () => {
    it('should have correct base URL', () => {
      expect(api.defaults.baseURL).toBe('http://localhost:8000')
    })

    it('should have correct default headers', () => {
      expect(api.defaults.headers['Content-Type']).toBe('application/json')
    })
  })

  describe('Request Interceptor', () => {
    it('should add session ID to request headers when available', () => {
      const sessionId = 'test-session-123'
      localStorage.setItem('sessionId', sessionId)

      // Access the request interceptor
      const requestInterceptor = api.interceptors.request.handlers[0]
      const config = { headers: {} }

      const modifiedConfig = requestInterceptor.fulfilled(config)
      expect(modifiedConfig.headers['X-Session-ID']).toBe(sessionId)
    })

    it('should not add session ID header when not available', () => {
      localStorage.removeItem('sessionId')

      const requestInterceptor = api.interceptors.request.handlers[0]
      const config = { headers: {} }

      const modifiedConfig = requestInterceptor.fulfilled(config)
      expect(modifiedConfig.headers['X-Session-ID']).toBeUndefined()
    })

    it('should handle request interceptor errors', () => {
      const requestInterceptor = api.interceptors.request.handlers[0]
      const error = new Error('Request error')

      return expect(requestInterceptor.rejected(error)).rejects.toEqual(error)
    })
  })

  describe('Response Interceptor', () => {
    it('should handle 401 errors by clearing session and reloading', () => {
      const sessionId = 'test-session-123'
      localStorage.setItem('sessionId', sessionId)

      // Mock window.location.reload
      const originalReload = window.location.reload
      window.location.reload = jest.fn()

      const responseInterceptor = api.interceptors.response.handlers[0]
      const error = {
        response: { status: 401 }
      }

      responseInterceptor.rejected(error).catch(() => {
        // Expected to reject
      })

      expect(localStorage.getItem('sessionId')).toBeNull()
      expect(window.location.reload).toHaveBeenCalled()

      // Restore original reload
      window.location.reload = originalReload
    })

    it('should pass through successful responses', () => {
      const responseInterceptor = api.interceptors.response.handlers[0]
      const response = { data: 'success' }

      expect(responseInterceptor.fulfilled(response)).toEqual(response)
    })

    it('should pass through non-401 errors', () => {
      const responseInterceptor = api.interceptors.response.handlers[0]
      const error = {
        response: { status: 500 }
      }

      return expect(responseInterceptor.rejected(error)).rejects.toEqual(error)
    })
  })
})

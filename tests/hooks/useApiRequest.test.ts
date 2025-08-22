import { renderHook, act, waitFor } from '@testing-library/react'
import { useApiRequest } from '../../src/hooks/useApiRequest'

describe('useApiRequest', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('initializes with idle state', () => {
    const apiFunction = jest.fn()
    const { result } = renderHook(() => useApiRequest(apiFunction))

    expect(result.current.state).toEqual({
      data: null,
      loading: false,
      error: null,
      isRetrying: false,
      retryAttempt: 0,
    })
    expect(result.current.isIdle).toBe(true)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.isError).toBe(false)
    expect(result.current.isSuccess).toBe(false)
  })

  it('handles successful API call', async () => {
    const mockData = { id: 1, name: 'Test' }
    const apiFunction = jest.fn().mockResolvedValue(mockData)
    const onSuccess = jest.fn()

    const { result } = renderHook(() => 
      useApiRequest(apiFunction, { onSuccess })
    )

    await act(async () => {
      await result.current.execute()
    })

    await waitFor(() => {
      expect(result.current.state.data).toEqual(mockData)
      expect(result.current.state.loading).toBe(false)
      expect(result.current.state.error).toBe(null)
      expect(result.current.isSuccess).toBe(true)
      expect(onSuccess).toHaveBeenCalledWith(mockData)
    })
  })

  it('handles API call failure', async () => {
    const error = new Error('API Error')
    const apiFunction = jest.fn().mockRejectedValue(error)
    const onError = jest.fn()

    const { result } = renderHook(() => 
      useApiRequest(apiFunction, { onError })
    )

    await act(async () => {
      await result.current.execute()
    })

    await waitFor(() => {
      expect(result.current.state.data).toBe(null)
      expect(result.current.state.loading).toBe(false)
      expect(result.current.state.error).toBeTruthy()
      expect(result.current.isError).toBe(true)
      expect(onError).toHaveBeenCalled()
    })
  })

  it('shows loading state during API call', async () => {
    const apiFunction = jest.fn(() => 
      new Promise(resolve => setTimeout(() => resolve({ data: 'test' }), 100))
    )

    const { result } = renderHook(() => useApiRequest(apiFunction))

    act(() => {
      result.current.execute()
    })

    expect(result.current.state.loading).toBe(true)
    expect(result.current.isLoading).toBe(true)

    await waitFor(() => {
      expect(result.current.state.loading).toBe(false)
    })
  })

  it('passes arguments to API function', async () => {
    const apiFunction = jest.fn().mockResolvedValue({ success: true })
    const { result } = renderHook(() => useApiRequest(apiFunction))

    await act(async () => {
      await result.current.execute('arg1', 'arg2', 123)
    })

    expect(apiFunction).toHaveBeenCalledWith('arg1', 'arg2', 123)
  })

  it('resets state when reset is called', async () => {
    const mockData = { id: 1 }
    const apiFunction = jest.fn().mockResolvedValue(mockData)
    const { result } = renderHook(() => useApiRequest(apiFunction))

    await act(async () => {
      await result.current.execute()
    })

    expect(result.current.state.data).toEqual(mockData)

    act(() => {
      result.current.reset()
    })

    expect(result.current.state).toEqual({
      data: null,
      loading: false,
      error: null,
      isRetrying: false,
      retryAttempt: 0,
    })
    expect(result.current.isIdle).toBe(true)
  })

  it('cancels previous request when new one is made', async () => {
    let resolveFirst: any
    let resolveSecond: any
    
    const firstPromise = new Promise(resolve => { resolveFirst = resolve })
    const secondPromise = new Promise(resolve => { resolveSecond = resolve })
    
    const apiFunction = jest.fn()
      .mockReturnValueOnce(firstPromise)
      .mockReturnValueOnce(secondPromise)

    const { result } = renderHook(() => useApiRequest(apiFunction))

    // Start first request
    act(() => {
      result.current.execute()
    })

    // Start second request before first completes
    act(() => {
      result.current.execute()
    })

    // Resolve both
    await act(async () => {
      resolveFirst({ data: 'first' })
      resolveSecond({ data: 'second' })
      await secondPromise
    })

    // Only second result should be set
    await waitFor(() => {
      expect(result.current.state.data).toEqual({ data: 'second' })
    })
  })

  it('respects resetOnExecute option', async () => {
    const apiFunction = jest.fn()
      .mockResolvedValueOnce({ data: 'first' })
      .mockResolvedValueOnce({ data: 'second' })

    const { result } = renderHook(() => 
      useApiRequest(apiFunction, { resetOnExecute: false })
    )

    // First execution
    await act(async () => {
      await result.current.execute()
    })

    expect(result.current.state.data).toEqual({ data: 'first' })

    // Second execution - data should remain until new data arrives
    act(() => {
      result.current.execute()
    })

    // Data should still be present during loading
    expect(result.current.state.data).toEqual({ data: 'first' })
    expect(result.current.state.loading).toBe(true)

    await waitFor(() => {
      expect(result.current.state.data).toEqual({ data: 'second' })
    })
  })

  it('handles retry callback', async () => {
    const onRetry = jest.fn()
    const apiFunction = jest.fn((callback) => {
      // Simulate retry
      callback(1, 1000)
      return Promise.resolve({ data: 'success' })
    })

    const { result } = renderHook(() => 
      useApiRequest(apiFunction, { onRetry })
    )

    await act(async () => {
      await result.current.execute()
    })

    expect(onRetry).toHaveBeenCalledWith(1, 1000)
    expect(result.current.state.isRetrying).toBe(false) // Reset after success
    expect(result.current.state.retryAttempt).toBe(0) // Reset after success
  })

  it('cleans up on unmount', async () => {
    const apiFunction = jest.fn(() => 
      new Promise(resolve => setTimeout(() => resolve({ data: 'test' }), 1000))
    )

    const { result, unmount } = renderHook(() => useApiRequest(apiFunction))

    act(() => {
      result.current.execute()
    })

    unmount()

    // No errors should occur after unmount
    expect(() => unmount()).not.toThrow()
  })
})
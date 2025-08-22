import { useState, useCallback, useRef, useEffect } from 'react'
import { UserFriendlyError, parseError } from '../utils/errorHandler'

export interface ApiRequestState<T> {
  data: T | null
  loading: boolean
  error: UserFriendlyError | null
  isRetrying: boolean
  retryAttempt: number
}

export interface UseApiRequestOptions {
  onSuccess?: (data: any) => void
  onError?: (error: UserFriendlyError) => void
  onRetry?: (attempt: number, delay: number) => void
  resetOnExecute?: boolean
}

export interface UseApiRequestResult<T> {
  state: ApiRequestState<T>
  execute: (...args: any[]) => Promise<T | null>
  reset: () => void
  isIdle: boolean
  isLoading: boolean
  isError: boolean
  isSuccess: boolean
}

export function useApiRequest<T = any>(
  apiFunction: (...args: any[]) => Promise<T>,
  options: UseApiRequestOptions = {}
): UseApiRequestResult<T> {
  const {
    onSuccess,
    onError,
    onRetry,
    resetOnExecute = true,
  } = options

  const [state, setState] = useState<ApiRequestState<T>>({
    data: null,
    loading: false,
    error: null,
    isRetrying: false,
    retryAttempt: 0,
  })

  const abortControllerRef = useRef<AbortController | null>(null)
  const isMountedRef = useRef(true)

  useEffect(() => {
    return () => {
      isMountedRef.current = false
      // Abort any pending requests on unmount
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [])

  const execute = useCallback(async (...args: any[]): Promise<T | null> => {
    // Cancel any previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    // Create new abort controller for this request
    abortControllerRef.current = new AbortController()

    // Reset state if requested
    if (resetOnExecute) {
      setState({
        data: null,
        loading: true,
        error: null,
        isRetrying: false,
        retryAttempt: 0,
      })
    } else {
      setState(prev => ({
        ...prev,
        loading: true,
        error: null,
      }))
    }

    try {
      // Create a wrapped function that includes retry callback
      const wrappedApiFunction = async () => {
        // If the original function supports onRetry, pass it through
        if (apiFunction.length > args.length && onRetry) {
          return apiFunction(...args, (attempt: number, delay: number) => {
            if (isMountedRef.current) {
              setState(prev => ({
                ...prev,
                isRetrying: true,
                retryAttempt: attempt,
              }))
              onRetry(attempt, delay)
            }
          })
        }
        return apiFunction(...args)
      }

      const result = await wrappedApiFunction()

      if (isMountedRef.current) {
        setState({
          data: result,
          loading: false,
          error: null,
          isRetrying: false,
          retryAttempt: 0,
        })

        if (onSuccess) {
          onSuccess(result)
        }
      }

      return result
    } catch (error) {
      // Don't update state if request was aborted
      if (error instanceof Error && error.name === 'AbortError') {
        return null
      }

      if (isMountedRef.current) {
        const userError = parseError(error)
        
        setState({
          data: null,
          loading: false,
          error: userError,
          isRetrying: false,
          retryAttempt: 0,
        })

        if (onError) {
          onError(userError)
        }
      }

      return null
    } finally {
      abortControllerRef.current = null
    }
  }, [apiFunction, onSuccess, onError, onRetry, resetOnExecute])

  const reset = useCallback(() => {
    // Cancel any pending request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    setState({
      data: null,
      loading: false,
      error: null,
      isRetrying: false,
      retryAttempt: 0,
    })
  }, [])

  // Computed states
  const isIdle = !state.loading && !state.data && !state.error
  const isLoading = state.loading
  const isError = !state.loading && !!state.error
  const isSuccess = !state.loading && !!state.data && !state.error

  return {
    state,
    execute,
    reset,
    isIdle,
    isLoading,
    isError,
    isSuccess,
  }
}

export default useApiRequest
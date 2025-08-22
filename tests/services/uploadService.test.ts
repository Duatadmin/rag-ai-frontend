import uploadService from '../../src/services/uploadService'
import api from '../../src/services/api'

jest.mock('../../src/services/api')

describe('uploadService', () => {
  const mockApi = api as jest.Mocked<typeof api>

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('uploadFile', () => {
    it('uploads a single file with session ID', async () => {
      const file = new File(['test content'], 'test.json', { type: 'application/json' })
      const sessionId = 'test-session-123'
      const mockResponse = {
        file_id: 'file-123',
        filename: 'test.json',
        chunk_count: 5,
        session_id: sessionId,
        message: 'File uploaded successfully',
      }

      mockApi.post.mockResolvedValue({ data: mockResponse })

      const result = await uploadService.uploadFile(file, sessionId)

      expect(mockApi.post).toHaveBeenCalledTimes(1)
      expect(mockApi.post).toHaveBeenCalledWith('/api/upload', expect.any(FormData))

      const formData = mockApi.post.mock.calls[0][1] as FormData
      expect(formData.get('file')).toBe(file)
      expect(formData.get('session_id')).toBe(sessionId)

      expect(result).toEqual(mockResponse)
    })

    it('handles upload errors properly', async () => {
      const file = new File(['test'], 'test.json', { type: 'application/json' })
      const sessionId = 'test-session-123'
      const errorMessage = 'Upload failed'

      mockApi.post.mockRejectedValue(new Error(errorMessage))

      await expect(uploadService.uploadFile(file, sessionId)).rejects.toThrow(errorMessage)
    })
  })

  describe('uploadMultipleFiles', () => {
    it('uploads multiple files in parallel', async () => {
      const file1 = new File(['content1'], 'file1.json', { type: 'application/json' })
      const file2 = new File(['content2'], 'file2.md', { type: 'text/markdown' })
      const files = [file1, file2] as unknown as FileList
      const sessionId = 'test-session-123'

      const mockResponses = [
        {
          file_id: 'file-1',
          filename: 'file1.json',
          chunk_count: 3,
          session_id: sessionId,
          message: 'File uploaded successfully',
        },
        {
          file_id: 'file-2',
          filename: 'file2.md',
          chunk_count: 2,
          session_id: sessionId,
          message: 'File uploaded successfully',
        },
      ]

      mockApi.post
        .mockResolvedValueOnce({ data: mockResponses[0] })
        .mockResolvedValueOnce({ data: mockResponses[1] })

      const result = await uploadService.uploadMultipleFiles(files, sessionId)

      expect(mockApi.post).toHaveBeenCalledTimes(2)
      expect(result).toEqual(mockResponses)
    })

    it('handles partial upload failures', async () => {
      const file1 = new File(['content1'], 'file1.json', { type: 'application/json' })
      const file2 = new File(['content2'], 'file2.md', { type: 'text/markdown' })
      const files = [file1, file2] as unknown as FileList
      const sessionId = 'test-session-123'

      const mockResponse = {
        file_id: 'file-1',
        filename: 'file1.json',
        chunk_count: 3,
        session_id: sessionId,
        message: 'File uploaded successfully',
      }

      mockApi.post
        .mockResolvedValueOnce({ data: mockResponse })
        .mockRejectedValueOnce(new Error('Upload failed'))

      await expect(uploadService.uploadMultipleFiles(files, sessionId)).rejects.toThrow(
        'Upload failed'
      )
    })
  })

  describe('FormData construction', () => {
    it('properly constructs FormData with file and session', async () => {
      const file = new File(['test'], 'test.json', { type: 'application/json' })
      const sessionId = 'session-456'

      mockApi.post.mockResolvedValue({
        data: {
          file_id: 'file-789',
          filename: 'test.json',
          chunk_count: 1,
          session_id: sessionId,
          message: 'Success',
        },
      })

      await uploadService.uploadFile(file, sessionId)

      const formData = mockApi.post.mock.calls[0][1] as FormData
      expect(formData).toBeInstanceOf(FormData)
      expect(formData.get('file')).toBe(file)
      expect(formData.get('session_id')).toBe(sessionId)
    })
  })
})

import { apiClient } from '../api-config'

export interface FileSystemItem {
  _id: string
  name: string
  nameAr?: string
  nameEn?: string
  documentNumber?: string
  notes?: string
  type: 'file' | 'folder'
  parentId?: string
  path: string
  mimeType?: string
  size?: number
  originalName?: string
  fileUrl?: string
  createdBy: {
    _id: string
    nameEn: string
    username: string
  }
  projectId: string
  isPublic: boolean
  createdAt: string
  updatedAt: string
}

export interface CreateFolderData {
  name: string
  nameAr?: string
  nameEn?: string
  parentId?: string
}

export interface UploadFileData {
  file: File
  parentId: string
  nameEn?: string
  nameAr?: string
  documentNumber?: string
  notes?: string
}

export interface UpdateItemData {
  name: string
  nameAr?: string
  nameEn?: string
  documentNumber?: string
  notes?: string
}

export const fileSystemService = {
  // Get complete folder tree
  getCompleteFolderTree: () => {
    return apiClient.get<{
      success: boolean
      data: FileSystemItem[]
      details?: string
      error?: string
      message?: string
    }>('/file-system')
  },

  // Get children of a folder
  getChildren: (parentId: string) => {
    return apiClient.get<{ success: boolean; data: FileSystemItem[] }>(`/file-system/${parentId}/children`)
  },

  // Get files directly from a folder
  getFilesFromFolder: (folderId: string) => {
    return apiClient.get<{ success: boolean; data: FileSystemItem[] }>(`/file-system/${folderId}/files`)
  },

  // Get item by ID
  getItemById: (id: string) => {
    return apiClient.get<{ success: boolean; data: FileSystemItem }>(`/file-system/${id}`)
  },

  // Create folder
  createFolder: (data: CreateFolderData) => {
    return apiClient.post<{ success: boolean; data: FileSystemItem; message: string }>('/file-system/folders', data)
  },

  // Upload file
  uploadFile: (data: FormData) => {
    return apiClient.post<{ success: boolean; data: FileSystemItem; message: string }>('/file-system/files', data, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  },

  // Update item (rename)
  updateItem: (id: string, data: UpdateItemData) => {
    return apiClient.put<{ success: boolean; data: FileSystemItem; message: string }>(`/file-system/${id}`, data)
  },

  // Replace file content
  replaceFile: (id: string, formData: FormData) => {
    return apiClient.put<{ success: boolean; data: FileSystemItem; message: string }>(`/file-system/${id}/replace`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  },

  // Delete item
  deleteItem: (id: string) => {
    return apiClient.delete<{ success: boolean; message: string }>(`/file-system/${id}`)
  },

  // Download file
  downloadFile: (id: string) => {
    return apiClient.get<{
      success: boolean
      data: { downloadUrl: string; filename: string; mimeType: string; size: number }
      message: string
    }>(`/file-system/${id}/download`)
  },

  // Get preview URL with token
  getPreviewUrl: (id: string): string => {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:5000/api'
    console.log('getPreviewUrl called for id:', id, 'baseUrl:', baseUrl)

    // Get auth token from localStorage
    let token = ''
    try {
      const authData = localStorage.getItem('pfc-auth')
      if (authData) {
        token = JSON.parse(authData).state.token
        console.log('Auth token found:', token ? 'Yes' : 'No')
      }
    } catch (error) {
      console.error('Error getting auth token:', error)
    }

    // Get project ID from localStorage
    let projectId = '688b7b2cff76a5839ef192c9' // fallback
    try {
      const selectedProjectData = localStorage.getItem('pfc-selected-project')
      if (selectedProjectData) {
        const parsed = JSON.parse(selectedProjectData)
        projectId = parsed.state?.selectedProject?._id || projectId
        console.log('Project ID from localStorage:', projectId)
      }
    } catch (error) {
      console.error('Error getting project ID:', error)
    }

    const previewUrl = `${baseUrl}/file-system/${id}/preview?token=${encodeURIComponent(token)}&projectId=${encodeURIComponent(
      projectId
    )}`
    console.log('Generated preview URL:', previewUrl)
    
    return previewUrl
  }
}

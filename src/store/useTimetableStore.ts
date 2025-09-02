import { create } from 'zustand'

import { Network, Urls } from '../api-config'
import { showErrorMessage, showSuccessMessage } from '../components'
import {
  ITimetable,
  ITimetableHistory,
  ITimetableFilter,
  ITimetableViewOptions,
  ITimetableUpload
} from 'src/types'
import i18n from 'src/configs/i18n'

// Helper function to get translated text
const t = (key: string) => i18n.t(key)

interface IPagination {
  current: number
  pages: number
  total: number
}

const initialPagination: IPagination = {
  current: 1,
  pages: 0,
  total: 0
}

const initialViewOptions: ITimetableViewOptions = {
  showCriticalPath: false,
  showBaseline: false,
  showOverlay: false,
  zoomLevel: 100,
  viewMode: 'gantt'
}

interface TimetableState {
  timetable: ITimetable | null
  timetableHistory: ITimetableHistory[]
  pagination: IPagination
  loading: boolean
  uploadLoading: boolean
  exportLoading: boolean
  historyLoading: boolean
  filter: ITimetableFilter
  viewOptions: ITimetableViewOptions

  // Actions
  setPagination: (pagination: Partial<IPagination>) => void
  resetPagination: () => void
  setFilter: (filter: Partial<ITimetableFilter>) => void
  resetFilter: () => void
  setViewOptions: (options: Partial<ITimetableViewOptions>) => void

  // API calls
  getTimetable: (headers?: any) => Promise<boolean>
  uploadTimetable: (file: File, headers?: any) => Promise<boolean>
  exportToExcel: (headers?: any) => Promise<void>
  exportTimetable: (format: string, headers?: any) => Promise<void>
  getTimetableHistory: (headers?: any) => Promise<boolean>

  // Gantt actions
  toggleCriticalPath: () => void
  toggleBaseline: () => void
  toggleOverlay: () => void
  zoomIn: () => void
  zoomOut: () => void
  collapseAll: () => void
  expandAll: () => void
}

const useTimetableStore = create<TimetableState>((set, get) => ({
  timetable: null,
  timetableHistory: [],
  pagination: initialPagination,
  loading: false,
  uploadLoading: false,
  exportLoading: false,
  historyLoading: false,
  filter: {},
  viewOptions: initialViewOptions,

  setPagination: (pagination: Partial<IPagination>) => {
    set({ pagination: { ...get().pagination, ...pagination } })
  },

  resetPagination: () => {
    set({ pagination: initialPagination })
  },

  setFilter: (filter: Partial<ITimetableFilter>) => {
    set({ filter: { ...get().filter, ...filter } })
  },

  resetFilter: () => {
    set({ filter: {} })
  },

  setViewOptions: (options: Partial<ITimetableViewOptions>) => {
    set({ viewOptions: { ...get().viewOptions, ...options } })
  },

  getTimetable: async (headers = {}) => {
    set({ loading: true })
    try {
      const response: any = await Network.get(Urls.timetable, headers, {})
      if (!response.ok) {
        showErrorMessage(response.data.message || t('Failed to fetch timetable'))
        return false
      }

      set({ timetable: response.data.data })
      return true
    } catch (error) {
      console.error('Get timetable error:', error)
      showErrorMessage(t('Failed to fetch timetable'))
      return false
    } finally {
      set({ loading: false })
    }
  },

  uploadTimetable: async (file: File, headers = {}) => {
    set({ uploadLoading: true })
    try {
      const formData = new FormData()
      formData.append('timetable', file)

      const response: any = await Network.postFormData(`${Urls.timetable}/upload`, formData, headers)

      if (!response.ok) {
        showErrorMessage(response.data.message || t('Failed to upload timetable'))
        return false
      }

      showSuccessMessage(t('Timetable uploaded and imported successfully'))
      // Refresh the timetable data
      await get().getTimetable(headers)
      return true
    } catch (error) {
      console.error('Upload timetable error:', error)
      showErrorMessage(t('Failed to upload timetable'))
      return false
    } finally {
      set({ uploadLoading: false })
    }
  },

  exportToExcel: async (headers = {}) => {
    set({ exportLoading: true })
    try {
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3001/api'

      // Get token and project ID the same way as in env.ts
      let token = localStorage.getItem('pfc-auth')
      if (token) {
        token = JSON.parse(token).state.token
      }

      // Get selected project ID from localStorage like env.ts does
      const getSelectedProjectId = (): string => {
        try {
          const selectedProjectData = localStorage.getItem('pfc-selected-project')
          if (selectedProjectData) {
            const parsed = JSON.parse(selectedProjectData)
            return parsed.state?.selectedProject?._id || '688b7b2cff76a5839ef192c9'
          }
        } catch (error) {
          console.error('Error parsing selected project:', error)
        }
        return '688b7b2cff76a5839ef192c9' // fallback to default project ID
      }

      const selectedProjectId = getSelectedProjectId()

      const response = await fetch(`${baseUrl}/${Urls.timetable}/export/excel`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'x-project-id': selectedProjectId, // This is the key header the middleware needs!
          ...headers
        }
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Export failed: ${response.status} - ${errorText}`)
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.style.display = 'none'
      a.href = url
      a.download = 'timetable.xlsx'
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      showSuccessMessage(t('Timetable exported successfully'))
    } catch (error) {
      console.error('Export timetable error:', error)
      showErrorMessage(`Failed to export timetable: ${error.message}`)
    } finally {
      set({ exportLoading: false })
    }
  },

  exportTimetable: async (format: string, headers = {}) => {
    set({ exportLoading: true })
    try {
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3001/api'

      // Get token and project ID the same way as in env.ts
      let token = localStorage.getItem('pfc-auth')
      if (token) {
        token = JSON.parse(token).state.token
      }

      // Get selected project ID from localStorage like env.ts does
      const getSelectedProjectId = (): string => {
        try {
          const selectedProjectData = localStorage.getItem('pfc-selected-project')
          if (selectedProjectData) {
            const parsed = JSON.parse(selectedProjectData)
            return parsed.state?.selectedProject?._id || '688b7b2cff76a5839ef192c9'
          }
        } catch (error) {
          console.error('Error parsing selected project:', error)
        }
        return '688b7b2cff76a5839ef192c9' // fallback to default project ID
      }

      const selectedProjectId = getSelectedProjectId()

      const response = await fetch(`${baseUrl}/${Urls.timetable}/export?exportFormat=${format}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'x-project-id': selectedProjectId,
          ...headers
        }
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Export failed: ${response.status} - ${errorText}`)
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.style.display = 'none'
      a.href = url
      
      // Set appropriate file extension based on format
      const fileExtensions = {
        'mpx': '.mpx',
        'xer': '.xer', 
        'xml': '.xml',
        'csv': '.csv',
        'xlsx': '.xlsx',
        'xls': '.xls'
      }
      const extension = fileExtensions[format] || `.${format}`
      a.download = `timetable${extension}`
      
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      showSuccessMessage(`Timetable exported successfully as ${format.toUpperCase()}`)
    } catch (error) {
      console.error('Export timetable error:', error)
      showErrorMessage(`Failed to export timetable: ${error.message}`)
    } finally {
      set({ exportLoading: false })
    }
  },

  getTimetableHistory: async (headers = {}) => {
    const { historyLoading } = get()
    if (historyLoading) {
      console.log('History already loading, skipping request')
      return false
    }
    
    set({ historyLoading: true })
    try {
      const response: any = await Network.get(`${Urls.timetable}/mpp-history`, headers, {})
      if (!response.ok) {
        showErrorMessage(response.data.message || t('Failed to fetch timetable history'))
        return false
      }

      set({ timetableHistory: response.data.data })
      return true
    } catch (error) {
      console.error('Get timetable history error:', error)
      showErrorMessage(t('Failed to fetch timetable history'))
      return false
    } finally {
      set({ historyLoading: false })
    }
  },

  // Gantt chart actions
  toggleCriticalPath: () => {
    const currentOptions = get().viewOptions
    set({ viewOptions: { ...currentOptions, showCriticalPath: !currentOptions.showCriticalPath } })
  },

  toggleBaseline: () => {
    const currentOptions = get().viewOptions
    set({ viewOptions: { ...currentOptions, showBaseline: !currentOptions.showBaseline } })
  },

  toggleOverlay: () => {
    const currentOptions = get().viewOptions
    set({ viewOptions: { ...currentOptions, showOverlay: !currentOptions.showOverlay } })
  },

  zoomIn: () => {
    const currentOptions = get().viewOptions
    const newZoom = Math.min(currentOptions.zoomLevel + 25, 200)
    set({ viewOptions: { ...currentOptions, zoomLevel: newZoom } })
  },

  zoomOut: () => {
    const currentOptions = get().viewOptions
    const newZoom = Math.max(currentOptions.zoomLevel - 25, 25)
    set({ viewOptions: { ...currentOptions, zoomLevel: newZoom } })
  },

  collapseAll: () => {
    // This functionality is managed by the Gantt chart component
    // We'll emit a custom event that the component can listen to
    window.dispatchEvent(new CustomEvent('timetable:collapseAll'))
  },

  expandAll: () => {
    // This functionality is managed by the Gantt chart component
    // We'll emit a custom event that the component can listen to
    window.dispatchEvent(new CustomEvent('timetable:expandAll'))
  }
}))

export default useTimetableStore

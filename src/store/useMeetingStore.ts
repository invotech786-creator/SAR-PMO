import { create } from 'zustand'

import { Network, Urls } from '../api-config'
import { showErrorMessage, showSuccessMessage } from '../components'
import { IMeeting, IMeetingFormData, calculateMeetingStatus } from 'src/types'
import i18n from 'src/configs/i18n'

// Helper function to get translated text
const t = (key: string) => i18n.t(key)

const capitalizeFirstLetter = (str: string): string => {
  if (!str) return str
  return str.charAt(0).toUpperCase() + str.slice(1)
}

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

interface MeetingState {
  meetings: IMeeting[]
  meeting: IMeeting | null
  pagination: IPagination
  loading: boolean

  setPagination: (pagination: Partial<IPagination>) => void
  resetPagination: () => void
  getMeetings: (filters?: any, headers?: any) => Promise<boolean>
  getMeeting: (id: string) => Promise<boolean>
  createMeeting: (body: IMeetingFormData) => Promise<{success: boolean, data: any}>
  updateMeeting: (id: string, body: Partial<IMeetingFormData>) => Promise<{success: boolean, data: any}>
  deleteMeeting: (id: string) => Promise<boolean>
  updateParticipantStatus: (meetingId: string, userId: string, status: string) => Promise<boolean>
}

const useMeetingStore = create<MeetingState>((set, get) => ({
  meetings: [],
  meeting: null,
  pagination: initialPagination,
  loading: false,

  setPagination: (pagination: Partial<IPagination>) => {
    set({ pagination: { ...get().pagination, ...pagination } })
  },

  resetPagination: () => {
    set({ pagination: initialPagination })
  },

  getMeetings: async (filters = {}, headers = {}) => {
    set({ loading: true })
    try {
      const response: any = await Network.get(Urls.meeting, headers, filters)
      if (!response.ok) {
        showErrorMessage(response.data.message)
        return false
      }

      // Handle the response structure where data is meetings array and pagination is separate
      const responseData = response.data
      const meetings = responseData.data || []
      const pagination = responseData.pagination || initialPagination

      set({
        meetings: meetings,
        pagination: pagination
      })

      return true
    } catch (error) {
      console.error('Get meetings error:', error)
      showErrorMessage(t('Failed to fetch meetings'))
      return false
    } finally {
      set({ loading: false })
    }
  },

  getMeeting: async (id: string) => {
    set({ loading: true })
    try {
      const response: any = await Network.get(`${Urls.meeting}/${id}`)
      if (!response.ok) {
        showErrorMessage(response.data.message)
        return false
      }

      set({ meeting: response.data.data })
      return true
    } catch (error) {
      console.error('Get meeting error:', error)
      showErrorMessage(t('Failed to fetch meeting'))
      return false
    } finally {
      set({ loading: false })
    }
  },

  createMeeting: async (body: IMeetingFormData) => {
    set({ loading: true })
    try {
      const response: any = await Network.post(Urls.meeting, body)
      if (!response.ok || (response.data && response.data.success == false)) {
        const errorMessage = response.data?.message || t('Failed to create meeting')
        console.error('Create meeting error:', errorMessage)
        return { success: false, data: null }
      }

      showSuccessMessage(response.data.message || t('Meeting created successfully'))
      await get().getMeetings()
      return { success: true, data: response.data }
    } catch (error) {
      console.error('Create meeting error:', error)
      showErrorMessage(t('Failed to create meeting'))
      return { success: false, data: null }
    } finally {
      set({ loading: false })
    }
  },

  updateMeeting: async (id: string, body: Partial<IMeetingFormData>) => {
    set({ loading: true })
    try {
      const response: any = await Network.put(`${Urls.meeting}/${id}`, body)

      if (!response.ok || (response.data && response.data.success === false)) {
        const errorMessage = response.data?.message || t('Failed to update meeting')
        showErrorMessage(errorMessage)
        return { success: false, data: response.data }
      }

      showSuccessMessage(t('Meeting updated successfully'))
      await get().getMeetings()
      return { success: true, data: response.data }
    } catch (error) {
      console.error('Update meeting error:', error)
      showErrorMessage(t('Failed to update meeting'))
      return { success: false, data: null }
    } finally {
      set({ loading: false })
    }
  },

  deleteMeeting: async (id: string) => {
    set({ loading: true })
    try {
      const response: any = await Network.delete(`${Urls.meeting}/${id}`)
      if (!response.ok) {
        showErrorMessage(response.data.message)
        return false
      }

      showSuccessMessage(t('Meeting deleted successfully'))
      await get().getMeetings()
      return true
    } catch (error) {
      console.error('Delete meeting error:', error)
      showErrorMessage(t('Failed to delete meeting'))
      return false
    } finally {
      set({ loading: false })
    }
  },

  updateParticipantStatus: async (meetingId: string, userId: string, status: string) => {
    try {
      const response: any = await Network.patch(`${Urls.meeting}/${meetingId}/participants/status`, {
        userId,
        status
      })

      if (!response.ok) {
        showErrorMessage(response.data.message)
        return false
      }


      showSuccessMessage(t('Participant status updated successfully'))
      await get().getMeetings()
      return true
    } catch (error) {
      console.error('Update participant status error:', error)
      showErrorMessage(t('Failed to update participant status'))
      return false
    }
  },

}))

export default useMeetingStore

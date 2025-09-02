import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

import { Network, Urls } from '../api-config'
import { showErrorMessage, showSuccessMessage } from '../components'
import { IProject } from 'src/types'

const capitalizeFirstLetter = (str: string): string => {
  if (!str) return str
  return str.charAt(0).toUpperCase() + str.slice(1)
}

interface IPagination {
  current: number
  pages: number
  total: number
}
const initalPagination: IPagination = {
  current: 1,
  pages: 0,
  total: 0
}

interface ProjectState {
  projects: IProject[]
  project: IProject | null
  selectedProject: IProject | null
  pagination: IPagination
  loading: boolean

  setPagination: (pagination: Partial<IPagination>) => void
  resetPagination: () => void
  setSelectedProject: (project: IProject | null) => void
  getProjects: (filters?: any) => Promise<boolean>
  getProject: (id: string) => Promise<boolean>
  createProject: (body: Partial<IProject>) => Promise<boolean>
  updateProject: (id: string, body: Partial<IProject>) => Promise<boolean>
  deleteProject: (id: string) => Promise<boolean>
  deleteBulkProjects: (projectIds: string[]) => Promise<boolean>
  toggleBulkProjectsActivity: (projectIds: string[], status: boolean) => Promise<boolean>
}

const useProjectStore = create<ProjectState>()(
  persist(
    (set, get) => ({
      projects: [],
      project: null,
      selectedProject: null,
      pagination: initalPagination,
      loading: false,

      setPagination: (pagination: Partial<IPagination>) => {
        set({ pagination: { ...get().pagination, ...pagination } })
      },

      resetPagination: () => {
        set({ pagination: initalPagination })
      },

      setSelectedProject: (project: IProject | null) => {
        // Validate project before setting
        if (project && !project._id) {
          console.warn('Attempting to set invalid project:', project)
          return
        }
        set({ selectedProject: project })
      },

      getProjects: async (filters = {}) => {
        set({ loading: true })
        try {
          const response: any = await Network.get(Urls.project, null, filters)
          if (!response.ok) {
            showErrorMessage(response.data.message)

            return false
          }

          const { projects, ...rest } = response.data.data

          set({ projects, pagination: rest })

          return true
        } finally {
          set({ loading: false })
        }
      },

      getProject: async (id: string) => {
        const response: any = await Network.get(`${Urls.project}/${id}`)
        if (!response.ok) {
          showErrorMessage(response.data.message)

          return false
        }
        set({ project: response.data.data.project })

        return true
      },

      createProject: async body => {
        const response: any = await Network.post(Urls.project, body)
        if (!response.ok) {
          showErrorMessage(response.data.message)

          return false
        }

        showSuccessMessage(capitalizeFirstLetter(response.data.message))
        await get().getProjects()

        return true
      },
      updateProject: async (id, body) => {
        const response: any = await Network.put(`${Urls.project}/${id}`, body)
        if (!response.ok) {
          showErrorMessage(response.data.message)

          return false
        }

        showSuccessMessage(capitalizeFirstLetter(response.data.message))
        await get().getProjects()

        return true
      },
      deleteProject: async id => {
        const response: any = await Network.delete(`${Urls.project}/${id}`)
        if (!response.ok) {
          showErrorMessage(response.data.message)

          return false
        }

        showSuccessMessage(capitalizeFirstLetter(response.data.message))
        await get().getProjects()

        return true
      },

      deleteBulkProjects: async (projectIds: string[]) => {
        const response: any = await Network.delete(`${Urls.project}/bulk/delete`, { ids: projectIds })
        if (!response.ok) {
          showErrorMessage(response.data.message)

          return false
        }

        showSuccessMessage(capitalizeFirstLetter(response.data.message))
        await get().getProjects()

        return true
      },

      toggleBulkProjectsActivity: async (projectIds: string[], status: boolean) => {
        const response: any = await Network.put(`${Urls.project}/bulk/toggle-activity`, { ids: projectIds, status })
        if (!response.ok) {
          showErrorMessage(response.data.message)

          return false
        }

        showSuccessMessage(capitalizeFirstLetter(response.data.message))
        await get().getProjects()

        return true
      }
    }),
    {
      name: 'pfc-selected-project',
      storage: createJSONStorage(() => localStorage),
      partialize: state => ({ selectedProject: state.selectedProject })
    }
  )
)

export default useProjectStore

import { create } from 'zustand'
import { api } from 'src/api-config'
import { showErrorMessage, showSuccessMessage } from '../components'
import useAuthStore from './useAuthStore'
import useProjectStore from './useProjectStore'
import i18n from 'src/configs/i18n'

// Helper function to get translated text
const t = (key: string) => i18n.t(key)

interface ApiResponse<T = any> {
  success: boolean
  data: T
  message?: string
  error?: string
}

interface ProjectInfo {
  _id: string
  nameEn: string
  nameAr: string
  projectId: string
  projectNo?: number
  owningEntity?: string
  consultant?: string
  consultantNameAr?: string
  consultantNameEn?: string
  projectManager?: string
  startDate?: Date
  endDate?: Date
  expectedEndDate?: Date
  plannedCompletionRate?: number
  actualCompletionRate?: number
  plannedCompletionPercentage?: number
  actualCompletionPercentage?: number
  expenseRate?: number
  disbursementPercentage?: number
  status?: string
  projectStatus?: number
  contractValue?: number
}

interface ProjectStatusTask {
  _id: string
  name: string
  wbs: string
  start: string
  finish: string
  duration: number
  percent_complete: number
  cost: number
  baseline_cost: number
  actual_cost: number
  remaining_cost: number
  baseline_duration: number
  actual_duration: number
  remaining_duration: number
  early_start: string
  early_finish: string
  late_start: string
  late_finish: string
  actual_start?: string
  baseline_start: string
  baseline_finish: string
  critical: boolean
  summary: boolean
  constraint_type: string
  priority: number
  type: string
  active: boolean
  scheduled_start: string
  scheduled_finish: string
  scheduled_duration: number
  outline_number: string
  text5?: string
  relationships: {
    predecessors: any[]
    successors: any[]
  }
  status?: 'on-track' | 'delayed' | 'completed'
}

interface Risk {
  _id: string
  nameAr: string
  nameEn: string
  descriptionAr: string
  descriptionEn: string
  category: string
  source: string
  effectField: string
  effect: string
  probability: string
  expectedDate: Date
  riskManagementStrategy: string
  procedures: string
  status: string
  comments: string
  responsiblePerson?: string
}

interface FinancialReport {
  contractValue: number
  totalAbstractUnderRequest: number
  totalAbstractUnderRequestPercentage: number
  totalAbstractApproval: number
  totalAbstractApprovalPercentage: number
  totalAbstractApprovedAndPendingDisbursement: number
  totalAbstractApprovedAndPendingDisbursementPercentage: number
  totalAbstractPendingApproval: number
  totalAbstractPendingApprovalPercentage: number
  totalAbstractDisbursed: number
  totalAbstractDisbursedPercentage: number
  contractValueLeft: number
  contractValueLeftPercentage: number
}

interface FinancialAbstract {
  _id: string
  abstractNo?: number
  startDate: Date
  endDate: Date
  AbstractValueWithoutVat: number
  AbstractValueWithVat: number
  vatValue: number
  status: string
  attachment?: string
  createdBy?: string
  modifiedBy?: string
  createdAt: Date
  updatedAt: Date
}

interface ReportState {
  loading: boolean
  error: string | null
  lastFailedProjectId: string | null
  loadedProjectId: string | null
  projectInfo: ProjectInfo | null
  getProjectInfo: () => Promise<boolean>
  projectStatusTasks: ProjectStatusTask[]
  getProjectStatusReport: () => Promise<boolean>
  risks: Risk[]
  riskPagination: {
    current: number
    pages: number
    total: number
    limit: number
  }
  getRisks: (params?: any) => Promise<boolean>
  createRisk: (riskData: any) => Promise<boolean>
  financialReport: FinancialReport | null
  financialData: FinancialAbstract[]
  getFinancialReport: () => Promise<boolean>
  getFinancialAbstracts: () => Promise<boolean>
  createFinancialAbstract: (abstractData: FormData) => Promise<boolean>
  updateFinancialAbstract: (id: string, abstractData: FormData) => Promise<boolean>
  deleteFinancialAbstract: (id: string) => Promise<boolean>
  fetchAllReports: (forceRefresh?: boolean) => Promise<boolean>
  clearAllData: () => void
  retryReports: () => void
  invalidateCache: (projectId?: string) => void
  clearError: () => void
}

const useReportStore = create<ReportState>((set, get) => ({
  loading: false,
  error: null,
  lastFailedProjectId: null,
  loadedProjectId: null,
  projectInfo: null,
  projectStatusTasks: [],
  risks: [],
  riskPagination: {
    current: 1,
    pages: 1,
    total: 0,
    limit: 10
  },
  financialReport: null,
  financialData: [],
  clearError: () => {
    set({ error: null, lastFailedProjectId: null })
  },
  retryReports: () => {
    const currentState = get()
    set({
      error: null,
      lastFailedProjectId: null,
      loading: false
    })
    currentState.fetchAllReports()
  },
  getProjectInfo: async () => {
    try {
      const authStore = useAuthStore.getState()
      if (!authStore.token || !authStore.user) {
        set({ loading: false, error: t('User not authenticated') })
        return false
      }
      const projectStore = useProjectStore.getState()
      const currentState = get()
      if (!projectStore.selectedProject) {
        set({ loading: false, error: t('No project selected') })
        return false
      }
      if (currentState.lastFailedProjectId === projectStore.selectedProject._id) {
        return false
      }
      if (currentState.loadedProjectId === projectStore.selectedProject._id && currentState.projectInfo) {
        return true
      }
      if (currentState.loading) {
        return false
      }
      set({ loading: true, error: null })
      const response = await api.get('/reports')
      const responseData = response.data as ApiResponse<ProjectInfo>
      if (responseData?.success) {
        set({
          projectInfo: responseData.data,
          loading: false,
          lastFailedProjectId: null,
          loadedProjectId: projectStore.selectedProject._id
        })
        return true
      }
      throw new Error(t('Failed to fetch project information'))
    } catch (error: any) {
      const projectStore = useProjectStore.getState()
      const currentProjectId = projectStore.selectedProject?._id
      const errorMessage = error?.response?.data?.message || error.message || t('Failed to fetch project information')
      set({
        error: errorMessage,
        loading: false,
        lastFailedProjectId: currentProjectId
      })
      if (error?.response?.status === 404 && error?.response?.data?.error?.includes('Project not found')) {
        projectStore.setSelectedProject(null)
        set({ error: t('Selected project not found. Please select a valid project.'), lastFailedProjectId: null })
      } else if (error?.response?.status !== 401) {
        showErrorMessage(errorMessage)
      }
      return false
    }
  },
  getProjectStatusReport: async () => {
    try {
      const authStore = useAuthStore.getState()
      const projectStore = useProjectStore.getState()
      const currentState = get()
      if (!authStore.token || !authStore.user) {
        set({ loading: false, error: t('User not authenticated') })
        return false
      }
      if (!projectStore.selectedProject) {
        set({ loading: false, error: t('No project selected') })
        return false
      }
      const projectId = projectStore.selectedProject._id
      if (currentState.loading) {
        return false
      }
      if (currentState.loadedProjectId === projectId && currentState.projectStatusTasks.length > 0) {
        return true
      }
      set({ loading: true, error: null })
      const response = await api.get('/reports/project-status-report')
      const responseData = response.data as ApiResponse<{ tasks: any[] }>
      if (responseData?.success) {
        const tasks = responseData.data?.tasks || []
        const transformedTasks = tasks.map((task: any) => {
          const percentComplete = task.percent_complete || 0
          let status: 'on-track' | 'delayed' | 'completed' = 'on-track'

          if (percentComplete >= 100) {
            status = 'completed'
          } else if (task.critical && percentComplete < 80) {
            status = 'delayed'
          } else {
            status = 'on-track'
          }

          return {
            _id: task._id || task.unique_id?.toString() || '',
            name: task.name || '',
            wbs: task.wbs || '',
            start: task.start || '',
            finish: task.finish || '',
            duration: task.duration || 0,
            percent_complete: percentComplete,
            cost: task.cost || 0,
            baseline_cost: task.baseline_cost || 0,
            actual_cost: task.actual_cost || 0,
            remaining_cost: task.remaining_cost || 0,
            baseline_duration: task.baseline_duration || 0,
            actual_duration: task.actual_duration || 0,
            remaining_duration: task.remaining_duration || 0,
            early_start: task.early_start || '',
            early_finish: task.early_finish || '',
            late_start: task.late_start || '',
            late_finish: task.late_finish || '',
            actual_start: task.actual_start,
            baseline_start: task.baseline_start || '',
            baseline_finish: task.baseline_finish || '',
            critical: task.critical || false,
            summary: task.summary || false,
            constraint_type: task.constraint_type || '',
            priority: task.priority || 0,
            type: task.type || '',
            active: task.active !== false,
            scheduled_start: task.scheduled_start || '',
            scheduled_finish: task.scheduled_finish || '',
            scheduled_duration: task.scheduled_duration || 0,
            outline_number: task.outline_number || '',
            text5: task.text5,
            relationships: task.relationships || { predecessors: [], successors: [] },
            status
          }
        })
        set({
          projectStatusTasks: transformedTasks,
          loading: false,
          error: null
        })
        return true
      }
      throw new Error(t('Failed to fetch project status report'))
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error.message || t('Failed to fetch project status report')
      set({
        error: errorMessage,
        loading: false
      })
      if (error?.response?.status === 404 && error?.response?.data?.error?.includes('Project not found')) {
        const projectStore = useProjectStore.getState()
        projectStore.setSelectedProject(null)
        set({ error: t('Selected project not found. Please select a valid project.') })
      } else if (error?.response?.status !== 401 && error?.response?.status !== 403) {
        showErrorMessage(errorMessage)
      }
      return false
    }
  },
  getRisks: async (params = {}) => {
    try {
      const authStore = useAuthStore.getState()
      if (!authStore.token || !authStore.user) {
        set({ loading: false, error: t('User not authenticated') })
        return false
      }
      const projectStore = useProjectStore.getState()
      if (!projectStore.selectedProject) {
        set({ loading: false, error: t('No project selected') })
        return false
      }
      set({ loading: true, error: null })
      const queryParams = new URLSearchParams()
      if (params.page) queryParams.append('page', params.page.toString())
      if (params.limit) queryParams.append('limit', params.limit.toString())
      if (params.search) queryParams.append('search', params.search.toString())
      const response = await api.get(`/reports/risks/all?${queryParams.toString()}`)
      const responseData = response.data as ApiResponse<{
        risks: Risk[]
        current: number
        pages: number
        total: number
        limit: number
      }>
      if (responseData?.success) {
        set({
          risks: responseData.data.risks || [],
          riskPagination: {
            current: responseData.data.current || 1,
            pages: responseData.data.pages || 1,
            total: responseData.data.total || 0,
            limit: responseData.data.limit || 10
          },
          loading: false
        })
        return true
      }
      throw new Error(t('Failed to fetch risks'))
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error.message || t('Failed to fetch risks')
      set({
        error: errorMessage,
        loading: false
      })
      if (error?.response?.status === 404 && error?.response?.data?.error?.includes('Project not found')) {
        const projectStore = useProjectStore.getState()
        projectStore.setSelectedProject(null)
        set({ error: t('Selected project not found. Please select a valid project.') })
      } else if (error?.response?.status !== 401) {
        showErrorMessage(errorMessage)
      }
      return false
    }
  },
  createRisk: async (riskData: any) => {
    try {
      const authStore = useAuthStore.getState()
      if (!authStore.token || !authStore.user) {
        set({ loading: false, error: t('User not authenticated') })
        return false
      }
      const projectStore = useProjectStore.getState()
      if (!projectStore.selectedProject) {
        set({ loading: false, error: t('No project selected') })
        return false
      }

      const response = await api.post('/reports/risks/add', {
        nameAr: riskData.name,
        nameEn: riskData.name,
        descriptionAr: riskData.description,
        descriptionEn: riskData.description,
        category: riskData.category,
        source: riskData.source,
        effectField: riskData.effect_field,
        effect: riskData.effect,
        probability: riskData.probability,
        expectedDate: riskData.expected_date,
        riskManagementStrategy: riskData.risk_management_strategy,
        procedures: riskData.procedures,
        status: riskData.status,
        comments: riskData.comments,
        responsiblePerson: riskData.responsible,
        projectId: projectStore.selectedProject._id
      })

      const responseData = response.data as ApiResponse
      if (responseData?.success) {
        showSuccessMessage(t('Risk created successfully'))
        return true
      }
      throw new Error(t('Failed to create risk'))
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error.message || t('Failed to create risk')
      showErrorMessage(errorMessage)
      return false
    }
  },
  getFinancialReport: async () => {
    try {
      const authStore = useAuthStore.getState()
      const projectStore = useProjectStore.getState()
      const currentState = get()
      if (!authStore.token || !authStore.user) {
        set({ loading: false, error: t('User not authenticated') })
        return false
      }
      if (!projectStore.selectedProject) {
        set({ loading: false, error: t('No project selected') })
        return false
      }
      const projectId = projectStore.selectedProject._id
      if (currentState.loading) {
        return false
      }
      if (currentState.loadedProjectId === projectId && currentState.financialReport) {
        return true
      }
      set({ loading: true, error: null })
      const response = await api.get('/reports/financial-report')
      const responseData = response.data as ApiResponse<FinancialReport>
      if (responseData?.success) {
        set({
          financialReport: responseData.data,
          loading: false,
          error: null
        })
        return true
      }
      throw new Error(t('Failed to fetch financial report'))
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error.message || t('Failed to fetch financial report')
      set({
        error: errorMessage,
        loading: false
      })
      if (error?.response?.status === 404 && error?.response?.data?.error?.includes('Project not found')) {
        const projectStore = useProjectStore.getState()
        projectStore.setSelectedProject(null)
        set({ error: t('Selected project not found. Please select a valid project.') })
      } else if (error?.response?.status !== 401 && error?.response?.status !== 403) {
        showErrorMessage(errorMessage)
      }
      return false
    }
  },
  getFinancialAbstracts: async () => {
    try {
      const authStore = useAuthStore.getState()
      const projectStore = useProjectStore.getState()
      const currentState = get()
      if (!authStore.token || !authStore.user) {
        set({ loading: false, error: t('User not authenticated') })
        return false
      }
      if (!projectStore.selectedProject) {
        set({ loading: false, error: t('No project selected') })
        return false
      }
      const projectId = projectStore.selectedProject._id
      if (currentState.loading) {
        return false
      }

      set({ loading: true, error: null })
      const response = await api.get('/reports/financial/abstracts/')
      const responseData = response.data as ApiResponse<FinancialAbstract[]>
      if (responseData?.success) {
        const data = responseData.data || []
        set({
          financialData: data,
          loading: false,
          error: null
        })
        return true
      }
      throw new Error(t('Failed to fetch financial abstracts'))
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error.message || t('Failed to fetch financial abstracts')
      set({
        error: errorMessage,
        loading: false
      })
      if (error?.response?.status === 404 && error?.response?.data?.error?.includes('Project not found')) {
        const projectStore = useProjectStore.getState()
        projectStore.setSelectedProject(null)
        set({ error: t('Selected project not found. Please select a valid project.') })
      } else if (error?.response?.status !== 401 && error?.response?.status !== 403) {
        showErrorMessage(errorMessage)
      }
      return false
    }
  },
  createFinancialAbstract: async (abstractData: FormData) => {
    try {
      const authStore = useAuthStore.getState()
      if (!authStore.token || !authStore.user) {
        set({ loading: false, error: t('User not authenticated') })
        return false
      }
      const projectStore = useProjectStore.getState()
      if (!projectStore.selectedProject) {
        set({ loading: false, error: t('No project selected') })
        return false
      }

      const response = await api.post('/reports/financial/abstracts/add', abstractData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        }
      })

      const responseData = response.data as ApiResponse
      if (responseData?.success) {
        showSuccessMessage(t('Financial abstract created successfully'))
        get().invalidateCache()
        await get().getFinancialReport()
        await get().getFinancialAbstracts()
        return true
      }
      throw new Error(t('Failed to create financial abstract'))
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error.message || t('Failed to create financial abstract')
      showErrorMessage(errorMessage)
      return false
    }
  },
  updateFinancialAbstract: async (id: string, abstractData: FormData) => {
    try {
      const authStore = useAuthStore.getState()
      if (!authStore.token || !authStore.user) {
        set({ loading: false, error: t('User not authenticated') })
        return false
      }
      const projectStore = useProjectStore.getState()
      if (!projectStore.selectedProject) {
        set({ loading: false, error: t('No project selected') })
        return false
      }

      const response = await api.put(`/reports/financial/abstracts/update/${id}`, abstractData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        }
      })

      const responseData = response.data as ApiResponse
      if (responseData?.success) {
        showSuccessMessage(t('Financial abstract updated successfully'))
        await get().getFinancialReport()
        await get().getFinancialAbstracts()
        return true
      }
      throw new Error(t('Failed to update financial abstract'))
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error.message || t('Failed to update financial abstract')
      showErrorMessage(errorMessage)
      return false
    }
  },
  deleteFinancialAbstract: async (id: string) => {
    try {
      const authStore = useAuthStore.getState()
      if (!authStore.token || !authStore.user) {
        set({ loading: false, error: t('User not authenticated') })
        return false
      }
      const projectStore = useProjectStore.getState()
      if (!projectStore.selectedProject) {
        set({ loading: false, error: t('No project selected') })
        return false
      }

      const response = await api.delete(`/reports/financial/abstracts/delete/${id}`)

      const responseData = response.data as ApiResponse
      if (responseData?.success) {
        showSuccessMessage(t('Financial abstract deleted successfully'))
        await get().getFinancialReport()
        await get().getFinancialAbstracts()
        return true
      }
      throw new Error(t('Failed to delete financial abstract'))
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error.message || t('Failed to delete financial abstract')
      showErrorMessage(errorMessage)
      return false
    }
  },
  invalidateCache: (projectId?: string) => {
    const currentState = get()
    const projectStore = useProjectStore.getState()
    const targetProjectId = projectId || projectStore.selectedProject?._id
    if (!projectId || currentState.loadedProjectId === targetProjectId) {
      set({
        projectInfo: null,
        projectStatusTasks: [],
        risks: [],
        riskPagination: {
          current: 1,
          pages: 1,
          total: 0,
          limit: 10
        },
        financialReport: null,
        financialData: [],
        loadedProjectId: null,
        lastFailedProjectId: null,
        error: null
      })
    }
  },
  fetchAllReports: async (forceRefresh = false) => {
    try {
      const authStore = useAuthStore.getState()
      const projectStore = useProjectStore.getState()
      const currentState = get()
      if (!authStore.token || !authStore.user) {
        set({ loading: false, error: t('User not authenticated') })
        return false
      }
      if (!projectStore.selectedProject) {
        set({ loading: false, error: t('No project selected') })
        return false
      }
      const projectId = projectStore.selectedProject._id
      if (currentState.lastFailedProjectId === projectId) {
        set({ loading: false })
        return false
      }
      if (
        !forceRefresh &&
        currentState.loadedProjectId === projectId &&
        currentState.projectInfo &&
        !currentState.error
      ) {
        set({ loading: false })
        return true
      }
      if (currentState.loading) {
        return false
      }
      set({ loading: true, error: null })
      const response = await api.get('/reports')
      const responseData = response.data as ApiResponse<ProjectInfo>
      if (responseData?.success) {
        set({
          projectInfo: responseData.data,
          loading: false,
          error: null,
          lastFailedProjectId: null,
          loadedProjectId: projectId
        })
        return true
      }
      throw new Error(t('Failed to fetch reports'))
    } catch (error: any) {
      const projectStore = useProjectStore.getState()
      const currentProjectId = projectStore.selectedProject?._id
      const errorMessage = error?.response?.data?.message || error.message || t('Failed to fetch reports')
      set({
        error: errorMessage,
        loading: false,
        lastFailedProjectId: currentProjectId,
        projectInfo: null
      })
      if (error?.response?.status === 404 && error?.response?.data?.error?.includes('Project not found')) {
        projectStore.setSelectedProject(null)
        set({ error: t('Selected project not found. Please select a valid project.'), lastFailedProjectId: null })
      } else if (error?.response?.status !== 401 && error?.response?.status !== 403) {
        showErrorMessage(errorMessage)
      }
      return false
    }
  },
  clearAllData: () => {
    set({
      projectInfo: null,
      projectStatusTasks: [],
      risks: [],
      riskPagination: {
        current: 1,
        pages: 1,
        total: 0,
        limit: 10
      },
      financialReport: null,
      financialData: [],
      loading: false,
      error: null,
      loadedProjectId: null,
      lastFailedProjectId: null
    })
  }
}))

export default useReportStore

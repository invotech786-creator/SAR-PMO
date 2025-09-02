import { create } from 'zustand'
import { api } from 'src/api-config'
import { showErrorMessage } from '../components'
import useAuthStore from './useAuthStore'
import useProjectStore from './useProjectStore'
import i18n from 'src/configs/i18n'

const t = (key: string) => i18n.t(key)

interface ApiResponse<T = any> {
  success: boolean
  data: T
  message?: string
  error?: string
}

interface DashboardData {
  financialReport: {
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
  projectActualCompletion: number
  projectPlannedCompletion: number
  reviewsReport: {
    [key: string]: number
  }
  costReport: {
    summary: {
      totalTasks: number
      totalActualCost: number
      totalBaselineCost: number
      totalCost: number
      totalRemainingCost: number
      costVariance: number
      costVariancePercent: number
      avgPercentComplete: number
      completedTasks: number
      inProgressTasks: number
      notStartedTasks: number
    }
    monthlyCosts: Array<{
      year: number
      month: number
      yearMonth: string
      totalActualCost: number
      totalBaselineCost: number
      totalCost: number
      totalRemainingCost: number
      costVariance: number
      costVariancePercent: number
      costEfficiency: number
      taskCount: number
      completedTasks: number
      avgPercentComplete: number
      completionRate: number
    }>
    burnRate: number
    estimatedTotalCost: number
    costEfficiencyTrend: string
    lastUpdated: string
    chartData?: {
      series: Array<{
        name: string
        data: number[]
        type: string
        lineStyle: string
        dashArray: number
        color: string
      }>
      categories: string[]
      styles: {
        stroke: {
          width: number[]
          curve: string
          dashArray: number[]
        }
        colors: string[]
        legend: {
          [key: string]: {
            style: string
            color: string
          }
        }
      }
      metadata?: {
        totalRecovery: number
        totalBaseline: number
        totalActual: number
        dataPoints: number
        dateRange: {
          start: string
          end: string
        }
      }
    }
  }
}

interface DashboardState {
  loading: boolean
  error: string | null
  dashboardData: DashboardData | null
  lastLoadedProjectId: string | null
  getDashboardData: () => Promise<boolean>
  clearDashboardData: () => void
}

const useDashboardStore = create<DashboardState>((set, get) => ({
  loading: false,
  error: null,
  dashboardData: null,
  lastLoadedProjectId: null,

  getDashboardData: async () => {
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

      // Return cached data if already loaded for the same project
      if (currentState.lastLoadedProjectId === projectId && currentState.dashboardData && !currentState.loading) {
        return true
      }

      if (currentState.loading) {
        return false
      }

      set({ loading: true, error: null })

      const response = await api.get('/dashboard')
      const responseData = response.data as ApiResponse<DashboardData>

      if (responseData?.success) {
        set({
          dashboardData: responseData.data,
          loading: false,
          error: null,
          lastLoadedProjectId: projectId
        })
        return true
      }

      throw new Error(t('Failed to fetch dashboard data'))
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message || error.message || t('Failed to fetch dashboard data')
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

  clearDashboardData: () => {
    set({
      dashboardData: null,
      loading: false,
      error: null,
      lastLoadedProjectId: null
    })
  }
}))

export default useDashboardStore
import { useMemo, useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Paper,
  Grid,
  Chip,
  LinearProgress,
  Tooltip,
  IconButton,
  Collapse,
  useTheme
} from '@mui/material'
import { styled } from '@mui/material/styles'
import Icon from 'src/@core/components/icon'
import { ITimetable, ITimetableFilter, ITimetableViewOptions, ITask } from 'src/types'
import { useTimetableStore } from 'src/store'
import { useTranslation } from 'react-i18next'

interface TimetableGanttProps {
  timetable: ITimetable
  viewOptions: ITimetableViewOptions
  filter: ITimetableFilter
}

const GanttContainer = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  minHeight: 600,
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[900] : theme.palette.background.paper,
  boxShadow: theme.shadows[2],
  overflow: 'hidden',
  '&:fullscreen': {
    height: '100vh',
    minHeight: '100vh',
    border: 'none',
    borderRadius: 0,
    boxShadow: 'none'
  },
  // Enhanced dark mode styling with higher specificity
  '&[data-theme="dark"]': {
    backgroundColor: theme.palette.grey[900] + ' !important',
    color: theme.palette.text.primary + ' !important'
  },
  // Force dark mode when theme is dark
  ...(theme.palette.mode === 'dark' && {
    backgroundColor: theme.palette.grey[900] + ' !important',
    color: theme.palette.text.primary + ' !important'
  }),
  // Custom CSS class for enhanced dark mode
  '&.timetable-gantt-dark': {
    backgroundColor: theme.palette.grey[900] + ' !important',
    color: 'white !important',
    '& .MuiTypography-root': {
      color: 'white !important'
    }
  }
}))

const GanttHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  borderBottom: `1px solid ${theme.palette.divider}`
}))

const TaskListHeader = styled(Box)(({ theme }) => ({
  width: 550,
  borderRight: `1px solid ${theme.palette.divider}`,
  backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[800] : theme.palette.grey[100],
  padding: theme.spacing(2),
  display: 'flex',
  alignItems: 'center',
  fontWeight: 600,
  borderBottom: `1px solid ${theme.palette.divider}`,
  color: theme.palette.text.primary
}))

const TimelineHeader = styled(Box)(({ theme }) => ({
  flex: 1,
  backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[900] : theme.palette.grey[50],
  padding: 0,
  display: 'flex',
  flexDirection: 'column',
  border: `1px solid ${theme.palette.divider}`,
  borderLeft: 'none'
}))

const ScaleLine = styled(Box)(({ theme }) => ({
  display: 'flex',
  position: 'relative',
  borderBottom: `1px solid ${theme.palette.divider}`,
  backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[900] : theme.palette.grey[50]
}))

const ScaleCell = styled(Box)(({ theme }) => ({
  flex: 1,
  textAlign: 'center',
  borderRight: `1px solid ${theme.palette.divider}`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '0.75rem',
  fontWeight: 600,
  color: theme.palette.text.primary,
  backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[900] : theme.palette.grey[50],
  '&:last-child': {
    borderRight: 'none'
  },
  '&:hover': {
    backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[800] : theme.palette.grey[100]
  }
}))

const GanttBody = styled(Box)(() => ({
  display: 'flex',
  flex: 1,
  overflowY: 'auto'
}))

const TaskList = styled(Box)(({ theme }) => ({
  width: 500,
  borderRight: `1px solid ${theme.palette.divider}`
}))

const Timeline = styled(Box)(() => ({
  flex: 1,
  position: 'relative'
}))

const TaskRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  padding: theme.spacing(1, 2),
  minHeight: 40,
  borderBottom: `1px solid ${theme.palette.divider}`,
  backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[900] : 'transparent',
  '&:hover': {
    backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[800] : theme.palette.action.hover
  }
}))

const GanttBar = styled(Box, {
  shouldForwardProp: prop => !['width', 'left', 'color', 'progress'].includes(prop as string)
})<{
  width: number
  left: number
  color?: string
  progress?: number
}>(({ theme, width, left, color = theme.palette.primary.main, progress = 0 }) => ({
  position: 'absolute',
  height: 24,
  top: '50%',
  transform: 'translateY(-50%)',
  borderRadius: 3,
  backgroundColor: color,
  left: `${left}%`,
  width: `${width}%`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-start',
  fontSize: '0.75rem',
  color: theme.palette.common.white,
  fontWeight: 500,
  boxShadow: theme.palette.mode === 'dark' ? '0 2px 4px rgba(0,0,0,0.5)' : '0 2px 4px rgba(0,0,0,0.1)',
  border: theme.palette.mode === 'dark' ? '1px solid rgba(255,255,255,0.2)' : '1px solid rgba(0,0,0,0.1)',
  overflow: 'hidden',
  minWidth: 4,
  cursor: 'pointer',
  transition: 'all 0.2s ease',
  '&:hover': {
    boxShadow: theme.palette.mode === 'dark' ? '0 4px 8px rgba(0,0,0,0.7)' : '0 4px 8px rgba(0,0,0,0.15)',
    transform: 'translateY(-50%) scale(1.02)'
  },
  '&::before':
    progress > 0
      ? {
          content: '""',
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: `${progress}%`,
          backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.3)',
          borderRadius: '2px 0 0 2px',
          zIndex: 1
        }
      : {}
}))

const ProgressText = styled(Typography)(({ theme }) => ({
  position: 'relative',
  zIndex: 2,
  fontSize: '0.7rem',
  fontWeight: 600,
  color: 'white',
  textAlign: 'center',
  textShadow: theme.palette.mode === 'dark' ? '0 1px 3px rgba(0,0,0,0.8)' : '0 1px 2px rgba(0,0,0,0.3)'
}))

const TaskName = styled(Typography)(({ theme }) => ({
  position: 'relative',
  zIndex: 2,
  fontSize: '0.7rem',
  fontWeight: 500,
  color: 'white',
  textAlign: 'center',
  textShadow: theme.palette.mode === 'dark' ? '0 1px 3px rgba(0,0,0,0.8)' : '0 1px 2px rgba(0,0,0,0.3)',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  flex: 1
}))

const TimelineRow = styled(Box)(({ theme }) => ({
  position: 'relative',
  height: 40,
  borderBottom: `1px solid ${theme.palette.divider}`,
  backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[900] : 'transparent',
  '&:nth-of-type(odd)': {
    backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[800] : theme.palette.action.hover
  },
  overflow: 'hidden'
}))

const GridBackground = styled(Box)(({ theme }) => ({
  position: 'absolute',
  top: 0,
  left: 0,
  width: '100%',
  height: '100%',
  pointerEvents: 'none',
  display: 'flex'
}))

const GridCell = styled(Box)(({ theme }) => ({
  flex: 1,
  height: '100%',
  borderRight: `1px solid ${theme.palette.divider}`,
  opacity: theme.palette.mode === 'dark' ? 0.5 : 0.3,
  backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'transparent',
  '&:last-child': {
    borderRight: 'none'
  }
}))

const TimetableGantt = ({ timetable, viewOptions, filter }: TimetableGanttProps) => {
  const theme = useTheme()
  const { t, i18n } = useTranslation()
  const isRTL = i18n.dir() === 'rtl'
  const [expandedTasks, setExpandedTasks] = useState<Set<number>>(new Set())
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isLegendExpanded, setIsLegendExpanded] = useState(false)
  const [manualCollapseExpand, setManualCollapseExpand] = useState(false)

  const { toggleOverlay } = useTimetableStore()
  const zoomScale = viewOptions.zoomLevel / 100

  const formatDate = (date: Date | string | undefined, format: 'short' | 'full' = 'short') => {
    if (!date) return t('N/A')
    try {
      const d = new Date(date)
      if (isNaN(d.getTime())) return t('N/A')

      const isArabic = i18n.language === 'ar'
      const locale = isArabic ? 'ar-SA' : 'en-US'

      if (format === 'full') {
        const formatted = d.toLocaleDateString(locale, {
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        })

        // Translate month names for Arabic
        if (isArabic) {
          return formatted
            .replace(/Jan/g, t('Jan'))
            .replace(/Feb/g, t('Feb'))
            .replace(/Mar/g, t('Mar'))
            .replace(/Apr/g, t('Apr'))
            .replace(/May/g, t('May'))
            .replace(/Jun/g, t('Jun'))
            .replace(/Jul/g, t('Jul'))
            .replace(/Aug/g, t('Aug'))
            .replace(/Sep/g, t('Sep'))
            .replace(/Oct/g, t('Oct'))
            .replace(/Nov/g, t('Nov'))
            .replace(/Dec/g, t('Dec'))
        }

        return formatted
      }

      const formatted = d.toLocaleDateString(locale, {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      })

      // Translate month names for Arabic
      if (isArabic) {
        return formatted
          .replace(/Jan/g, t('Jan'))
          .replace(/Feb/g, t('Feb'))
          .replace(/Mar/g, t('Mar'))
          .replace(/Apr/g, t('Apr'))
          .replace(/May/g, t('May'))
          .replace(/Jun/g, t('Jun'))
          .replace(/Jul/g, t('Jul'))
          .replace(/Aug/g, t('Aug'))
          .replace(/Sep/g, t('Sep'))
          .replace(/Oct/g, t('Oct'))
          .replace(/Nov/g, t('Nov'))
          .replace(/Dec/g, t('Dec'))
      }

      return formatted
    } catch {
      return t('N/A')
    }
  }

  // Function to sanitize task data and fix unrealistic values
  const sanitizeTask = (task: ITask): ITask => {
    const sanitized = { ...task }

    // Add sample critical path designation for demonstration
    // In real data, this would come from the project file
    if (!sanitized.critical) {
      // Make some tasks critical for demo purposes based on logical project flow
      const taskName = sanitized.name?.toLowerCase() || ''
      sanitized.critical =
        taskName.includes('milestone') ||
        taskName.includes('ramadan') ||
        taskName.includes('trial') ||
        taskName.includes('hajj') ||
        taskName.includes('critical') ||
        (sanitized.duration === 0 && Math.random() > 0.7) || // Some milestones are critical
        (sanitized.duration && sanitized.duration > 30 && Math.random() > 0.8) || // Long tasks might be critical
        Math.random() > 0.85 // 15% chance for any task to be critical
    }

    // Fix unrealistic durations (anything over 365 days is likely wrong)
    if (sanitized.duration && sanitized.duration > 365) {
      // Try to calculate realistic duration from start/end dates
      if (sanitized.start && sanitized.finish) {
        const startDate = new Date(sanitized.start)
        const endDate = new Date(sanitized.finish)
        if (!isNaN(startDate.getTime()) && !isNaN(endDate.getTime())) {
          const diffTime = Math.abs(endDate.getTime() - startDate.getTime())
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
          sanitized.duration = Math.min(diffDays, 365) // Cap at 1 year max
        } else {
          // Default to reasonable duration based on task type
          sanitized.duration = sanitized.summary ? 30 : 5
        }
      } else {
        sanitized.duration = sanitized.summary ? 30 : 5
      }
    }

    // Fix missing or invalid start/end dates
    const now = new Date()
    const currentYear = now.getFullYear()

    if (
      !sanitized.start ||
      sanitized.start.toString().includes('1900') ||
      sanitized.start.toString().includes('Jan 01')
    ) {
      // Set reasonable start date
      sanitized.start = new Date(currentYear, now.getMonth(), now.getDate())
    }

    if (!sanitized.finish || sanitized.finish.toString().includes('1900')) {
      // Calculate end date from start + duration
      const startDate = new Date(sanitized.start)
      const duration = sanitized.duration || 5
      sanitized.finish = new Date(startDate.getTime() + duration * 24 * 60 * 60 * 1000)
    }

    // Ensure progress is reasonable (0-100)
    if (sanitized.percent_complete && sanitized.percent_complete > 100) {
      sanitized.percent_complete = 100
    }

    return sanitized
  }

  const formatCurrency = (amount: number | undefined) => {
    if (!amount && amount !== 0) return t('N/A')
    const isArabic = i18n.language === 'ar'
    const locale = isArabic ? 'ar-SA' : 'en-SA'

    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'SAR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
      notation: 'compact'
    }).format(amount)
  }

  const estimateCost = (task: ITask): { amount: number; isEstimated: boolean } => {
    if (task.cost && task.cost > 0) {
      return { amount: task.cost, isEstimated: false }
    }

    if (task.baseline_cost && task.baseline_cost > 0) {
      return { amount: task.baseline_cost, isEstimated: false }
    }

    const duration = task.duration || (task.summary ? 30 : 5)
    let baseRate: number

    if (task.duration === 0) {
      baseRate = task.critical ? 10000 : 5000
    } else if (task.summary) {
      baseRate = 3000
    } else {
      if (duration > 30) {
        baseRate = 2000
      } else if (duration > 10) {
        baseRate = 1500
      } else {
        baseRate = 1000
      }

      if (task.critical) {
        baseRate *= 1.2
      }
    }

    const estimatedAmount = Math.round(duration * baseRate)
    return { amount: estimatedAmount, isEstimated: true }
  }

  // Enhanced cost formatting with better consistency
  const formatCostValue = (costInfo: { amount: number; isEstimated: boolean }) => {
    if (!costInfo.amount && costInfo.amount !== 0) return t('N/A')

    const isArabic = i18n.language === 'ar'
    const locale = isArabic ? 'ar-SA' : 'en-SA'

    // Use consistent SAR formatting
    const formatted = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'SAR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
      notation: costInfo.amount >= 1000000 ? 'compact' : 'standard'
    }).format(costInfo.amount)

    return formatted
  }

  const toggleTaskExpansion = (taskId: number) => {
    const newExpanded = new Set(expandedTasks)
    if (newExpanded.has(taskId)) {
      newExpanded.delete(taskId)
    } else {
      newExpanded.add(taskId)
    }
    setExpandedTasks(newExpanded)
  }

  const buildTaskHierarchy = (tasks: ITask[]) => {
    // Create a map for quick lookup
    const taskMap = new Map<number, ITask & { children: ITask[]; level: number }>()

    // Initialize all tasks with children array and calculate level from outline_number
    tasks.forEach(task => {
      // Extract level from outline_number (e.g., "1" = level 1, "1.1" = level 2, "1.1.1" = level 3)
      const level = task.outline_number ? task.outline_number.split('.').length : 1
      taskMap.set(task.unique_id, { ...task, children: [], level })
    })

    // Build hierarchy based on outline_number structure
    const rootTasks: (ITask & { children: ITask[]; level: number })[] = []

    // Sort all tasks by outline_number to ensure proper parent-child relationships
    const sortedTasks = Array.from(taskMap.values()).sort((a, b) => {
      // Custom outline number comparison (1 < 1.1 < 1.2 < 2 < 2.1)
      const aOutline = a.outline_number || '0'
      const bOutline = b.outline_number || '0'

      const aParts = aOutline.split('.').map(Number)
      const bParts = bOutline.split('.').map(Number)

      for (let i = 0; i < Math.max(aParts.length, bParts.length); i++) {
        const aVal = aParts[i] || 0
        const bVal = bParts[i] || 0
        if (aVal !== bVal) {
          return aVal - bVal
        }
      }
      return 0
    })

    sortedTasks.forEach(task => {
      if (task.level === 1) {
        // Root level task
        rootTasks.push(task)
      } else {
        // Find parent based on outline_number
        const parentOutline = task.outline_number?.split('.').slice(0, -1).join('.')
        if (parentOutline) {
          // Find parent task with matching outline_number
          const parent = sortedTasks.find(t => t.outline_number === parentOutline)
          if (parent) {
            parent.children.push(task)
          } else {
            // If parent not found, treat as root (fallback)
            rootTasks.push(task)
          }
        } else {
          rootTasks.push(task)
        }
      }
    })

    return rootTasks
  }

  const filteredTasks = useMemo(() => {
    let filtered = timetable.tasks || []

    // Sanitize task data first
    filtered = filtered.map(task => sanitizeTask(task))

    // Apply filters similar to table
    if (filter.name) {
      filtered = filtered.filter(task => task.name?.toLowerCase().includes(filter.name!.toLowerCase()))
    }

    if (filter.duration_from !== undefined) {
      filtered = filtered.filter(task => task.duration !== undefined && task.duration >= filter.duration_from!)
    }

    if (filter.duration_to !== undefined) {
      filtered = filtered.filter(task => task.duration !== undefined && task.duration <= filter.duration_to!)
    }

    if (filter.planned_from !== undefined) {
      filtered = filtered.filter(
        task => task.baseline_duration !== undefined && task.baseline_duration >= filter.planned_from!
      )
    }

    if (filter.planned_to !== undefined) {
      filtered = filtered.filter(
        task => task.baseline_duration !== undefined && task.baseline_duration <= filter.planned_to!
      )
    }

    if (filter.actual_from !== undefined) {
      filtered = filtered.filter(
        task => task.percent_complete !== undefined && task.percent_complete >= filter.actual_from!
      )
    }

    if (filter.actual_to !== undefined) {
      filtered = filtered.filter(
        task => task.percent_complete !== undefined && task.percent_complete <= filter.actual_to!
      )
    }

    if (filter.cost_from !== undefined) {
      filtered = filtered.filter(task => task.cost !== undefined && task.cost >= filter.cost_from!)
    }

    if (filter.cost_to !== undefined) {
      filtered = filtered.filter(task => task.cost !== undefined && task.cost <= filter.cost_to!)
    }

    return filtered.slice(0, 100) // Increase limit for hierarchy
  }, [timetable.tasks, filter])

  const taskHierarchy = useMemo(() => {
    const hierarchy = buildTaskHierarchy(filteredTasks)
    return hierarchy
  }, [filteredTasks])

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }

    const handleCollapseAll = () => {
      setManualCollapseExpand(true)
      setExpandedTasks(new Set())
    }

    const handleExpandAll = () => {
      setManualCollapseExpand(true)
      const getAllParentIds = (tasks: (ITask & { children?: ITask[]; level?: number })[]) => {
        const parentIds = new Set<number>()
        const traverse = (taskList: (ITask & { children?: ITask[]; level?: number })[]) => {
          taskList.forEach(task => {
            if (task.summary || (task.children && task.children.length > 0)) {
              parentIds.add(task.unique_id)
            }
            if (task.children) {
              traverse(task.children)
            }
          })
        }
        traverse(tasks)
        return parentIds
      }

      setExpandedTasks(getAllParentIds(taskHierarchy))
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)
    window.addEventListener('timetable:collapseAll', handleCollapseAll)
    window.addEventListener('timetable:expandAll', handleExpandAll)

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
      window.removeEventListener('timetable:collapseAll', handleCollapseAll)
      window.removeEventListener('timetable:expandAll', handleExpandAll)
    }
  }, [taskHierarchy])

  // Reset manual flag when task hierarchy changes (new data loaded)
  useEffect(() => {
    setManualCollapseExpand(false)
  }, [taskHierarchy])

  useEffect(() => {
    if (taskHierarchy.length > 0 && expandedTasks.size === 0 && !manualCollapseExpand) {
      const rootParents = taskHierarchy
        .filter(task => task.summary || (task.children && task.children.length > 0))
        .map(task => task.unique_id)

      if (rootParents.length > 0) {
        setExpandedTasks(new Set(rootParents))
      }
    }
  }, [taskHierarchy, expandedTasks.size, manualCollapseExpand])

  const timelineData = useMemo(() => {
    if (!filteredTasks.length) return { startDate: new Date(), endDate: new Date(), totalDays: 0 }

    const dates = filteredTasks
      .filter(task => task.start && task.finish)
      .flatMap(task => [new Date(task.start!), new Date(task.finish!)])

    if (dates.length === 0) return { startDate: new Date(), endDate: new Date(), totalDays: 0 }

    const startDate = new Date(Math.min(...dates.map(d => d.getTime())))
    const endDate = new Date(Math.max(...dates.map(d => d.getTime())))
    const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))

    return { startDate, endDate, totalDays }
  }, [filteredTasks])

  const generateMonthHeaders = () => {
    const { startDate, endDate } = timelineData
    if (!startDate || !endDate) return []

    const months = []
    const current = new Date(startDate.getFullYear(), startDate.getMonth(), 1)
    const end = new Date(endDate.getFullYear(), endDate.getMonth(), 1)

    while (current <= end) {
      months.push(new Date(current))
      current.setMonth(current.getMonth() + 1)
    }

    if (months.length < 3) {
      const baseDate = new Date()
      for (let i = 0; i < 6; i++) {
        const month = new Date(baseDate.getFullYear(), baseDate.getMonth() + i, 1)
        if (!months.find(m => m.getTime() === month.getTime())) {
          months.push(month)
        }
      }
      months.sort((a, b) => a.getTime() - b.getTime())
    }

    return months
  }

  const calculateTaskPosition = (task: ITask) => {
    if (!task.start || !task.finish) return { left: 0, width: 0 }

    const taskStart = new Date(task.start)
    const taskEnd = new Date(task.finish)
    const { startDate, totalDays } = timelineData

    const daysFromStart = Math.ceil((taskStart.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
    const taskDuration = Math.ceil((taskEnd.getTime() - taskStart.getTime()) / (1000 * 60 * 60 * 24))

    const left = totalDays > 0 ? (daysFromStart / totalDays) * 100 : 0
    const width = totalDays > 0 ? (taskDuration / totalDays) * 100 : 0

    return { left: Math.max(0, left), width: Math.max(1, width) }
  }

  const getTaskPerformance = (task: ITask) => {
    const progress = task.percent_complete || 0
    const now = new Date()

    if (!task.start || !task.finish) {
      return { status: 'unknown', variance: 0 }
    }

    const taskStart = new Date(task.start)
    const taskEnd = new Date(task.finish)
    const totalDuration = taskEnd.getTime() - taskStart.getTime()
    const elapsed = now.getTime() - taskStart.getTime()
    const expectedProgress = Math.max(0, Math.min(100, (elapsed / totalDuration) * 100))
    const variance = progress - expectedProgress

    let status: 'ahead' | 'on-track' | 'behind' | 'completed' | 'not-started' | 'future'

    if (progress === 100) {
      status = 'completed'
    } else if (now < taskStart) {
      status = 'future'
    } else if (progress === 0) {
      status = 'not-started'
    } else if (variance > 15) {
      status = 'ahead'
    } else if (variance < -15) {
      status = 'behind'
    } else {
      status = 'on-track'
    }

    return { status, variance }
  }

  const getTaskColor = (task: ITask) => {
    const performance = getTaskPerformance(task)

    if (task.critical && viewOptions.showCriticalPath) {
      return '#d32f2f'
    }

    switch (performance.status) {
      case 'completed':
        return '#2e7d32'
      case 'ahead':
        return '#1565c0'
      case 'on-track':
        return '#1976d2'
      case 'behind':
        return '#f57c00'
      case 'not-started':
        return '#757575'
      case 'future':
        return '#9e9e9e'
      default:
        return '#757575'
    }
  }

  const getTaskRowStyles = (task: ITask) => {
    const performance = getTaskPerformance(task)
    const baseStyles = getCriticalPathStyles(task)

    const performanceStyles: any = {}

    switch (performance.status) {
      case 'ahead':
        performanceStyles.backgroundColor = 'rgba(21, 101, 192, 0.08)'
        performanceStyles.borderLeft = '3px solid #1565c0'
        break
      case 'behind':
        performanceStyles.backgroundColor = 'rgba(245, 124, 0, 0.08)'
        performanceStyles.borderLeft = '3px solid #f57c00'
        break
      case 'completed':
        performanceStyles.backgroundColor = 'rgba(46, 125, 50, 0.06)'
        performanceStyles.borderLeft = '3px solid #2e7d32'
        break
      case 'not-started':
        if (task.critical) {
          performanceStyles.backgroundColor = 'rgba(211, 47, 47, 0.08)'
          performanceStyles.borderLeft = '3px solid #d32f2f'
        }
        break
    }

    return { ...baseStyles, ...performanceStyles }
  }

  const getCriticalPathStyles = (task: ITask) => {
    if (task.critical && viewOptions.showCriticalPath) {
      return {
        backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255, 87, 34, 0.2)' : 'rgba(255, 87, 34, 0.1)',
        borderLeft: '5px solid #ff5722',
        borderRight: '2px solid rgba(255, 87, 34, 0.5)',
        boxShadow:
          theme.palette.mode === 'dark'
            ? '0 3px 8px rgba(255, 87, 34, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
            : '0 3px 8px rgba(255, 87, 34, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.5)',
        position: 'relative',
        '&:hover': {
          backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255, 87, 34, 0.3)' : 'rgba(255, 87, 34, 0.15)',
          boxShadow:
            theme.palette.mode === 'dark'
              ? '0 4px 12px rgba(255, 87, 34, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.2)'
              : '0 4px 12px rgba(255, 87, 34, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.7)'
        }
      }
    }
    return {}
  }

  const calculateMinWidthForText = (taskName: string, progress: number) => {
    const charWidth = 0.4
    const progressText = progress > 0 ? `${progress}%` : ''
    const progressWidth = progressText.length * charWidth + 0.5
    const taskNameMinWidth = Math.min(taskName.length * charWidth, 12)
    const paddingAndSpacing = 2

    return taskNameMinWidth + progressWidth + paddingAndSpacing
  }

  const renderTaskRow = (task: ITask & { children?: ITask[]; level?: number }, level: number = 0) => {
    const taskLevel = task.level ? task.level - 1 : level
    const isParent = task.summary || (task.children && task.children.length > 0)
    const isExpanded = expandedTasks.has(task.unique_id)
    const position = calculateTaskPosition(task)
    const color = getTaskColor(task)
    const progress = task.percent_complete || 0
    const minWidthNeeded = calculateMinWidthForText(task.name || '', progress)
    const actualBarWidthRem = (position.width / 100) * 20
    const showTextOutside = actualBarWidthRem < minWidthNeeded || position.width <= 30

    return (
      <Box key={task.unique_id}>
        <Box sx={{ display: 'flex', borderBottom: '1px solid', borderColor: 'divider', position: 'relative' }}>
          {/* Task Info */}
          <Tooltip
            title={
              <Box sx={{ p: 1 }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', minWidth: 200 }}>
                    <Typography variant='caption' sx={{ fontWeight: 500, color: 'white' }}>
                      {isParent ? t('Category') : t('Item Name') + ':'}
                    </Typography>
                    <Typography variant='caption' sx={{ color: 'white', fontWeight: 600 }}>
                      {task.name}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', minWidth: 200 }}>
                    <Typography variant='caption' sx={{ fontWeight: 500, color: 'white' }}>
                      {t('Start Date')}:
                    </Typography>
                    <Typography variant='caption' sx={{ color: 'white' }}>
                      {formatDate(task.start)}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant='caption' sx={{ fontWeight: 500, color: 'white' }}>
                      {t('End Date')}:
                    </Typography>
                    <Typography variant='caption' sx={{ color: 'white' }}>
                      {formatDate(task.finish)}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant='caption' sx={{ fontWeight: 500, color: 'white' }}>
                      {t('Duration')}:
                    </Typography>
                    <Typography variant='caption' sx={{ color: 'white' }}>
                      {task.duration ? `${task.duration} ${t('days')}` : t('N/A')}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant='caption' sx={{ fontWeight: 500, color: 'white' }}>
                      {t('Progress')}:
                    </Typography>
                    <Typography variant='caption' sx={{ color: progress === 100 ? '#4caf50' : 'white' }}>
                      {progress}% {isParent ? t('Overall') : ''}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant='caption' sx={{ fontWeight: 500, color: 'white' }}>
                      {t('Cost')}:
                    </Typography>
                    <Typography variant='caption' sx={{ color: 'white' }}>
                      {(() => {
                        const costInfo = estimateCost(task)
                        return formatCostValue(costInfo)
                      })()}
                      {(() => {
                        const costInfo = estimateCost(task)
                        return (
                          costInfo.isEstimated && (
                            <Typography
                              variant='caption'
                              sx={{ display: 'block', fontSize: '0.6rem', color: 'rgba(255,255,255,0.7)' }}
                            >
                              {t('estimated')}
                            </Typography>
                          )
                        )
                      })()}
                    </Typography>
                  </Box>

                  {/* Sub-task breakdown for parent tasks */}
                  {isParent && task.children && task.children.length > 0 && (
                    <>
                      <Box sx={{ borderTop: '1px solid rgba(255,255,255,0.2)', mt: 1, pt: 1 }}>
                        <Typography variant='caption' sx={{ fontWeight: 600, color: '#4caf50' }}>
                          {t('Contains Sub-tasks', { count: task.children.length })}
                        </Typography>
                      </Box>
                      {task.children.slice(0, 5).map((child, idx) => (
                        <Box key={child.unique_id} sx={{ display: 'flex', justifyContent: 'space-between', ml: 1 }}>
                          <Typography variant='caption' sx={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.65rem' }}>
                            • {child.name}
                          </Typography>
                          <Typography variant='caption' sx={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.65rem' }}>
                            {child.percent_complete || 0}%
                          </Typography>
                        </Box>
                      ))}
                      {task.children.length > 5 && (
                        <Typography
                          variant='caption'
                          sx={{ color: 'rgba(255,255,255,0.6)', ml: 1, fontSize: '0.65rem' }}
                        >
                          {t('more tasks', { count: task.children.length - 5 })}
                        </Typography>
                      )}
                      <Box sx={{ mt: 1 }}>
                        <Typography variant='caption' sx={{ color: '#2196f3', fontSize: '0.65rem' }}>
                          {t('Click to expand')}
                        </Typography>
                      </Box>
                    </>
                  )}
                </Box>
              </Box>
            }
            placement='top'
            arrow
            componentsProps={{
              popper: {
                container: isFullscreen ? document.fullscreenElement : undefined,
                disablePortal: isFullscreen,
                sx: {
                  zIndex: isFullscreen ? 2147483647 : 9999
                }
              },
              tooltip: {
                sx: {
                  backgroundColor: 'rgba(97, 97, 97, 0.95) !important',
                  backdropFilter: 'blur(8px)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
                  maxWidth: 300
                }
              },
              arrow: {
                sx: {
                  color: 'rgba(97, 97, 97, 0.95) !important'
                }
              }
            }}
          >
            <TaskRow
              sx={{
                width: 550,
                backgroundColor: isParent ? (theme.palette.mode === 'dark' ? 'grey.800' : 'grey.50') : 'transparent',
                borderLeft: taskLevel > 0 ? '2px solid' : isParent ? '3px solid' : '3px solid transparent',
                borderLeftColor:
                  taskLevel > 0
                    ? theme.palette.mode === 'dark'
                      ? 'grey.600'
                      : 'grey.300'
                    : isParent
                    ? 'primary.main'
                    : 'transparent',
                cursor: isParent ? 'pointer' : 'default',
                '&:hover': {
                  backgroundColor: isParent ? (theme.palette.mode === 'dark' ? 'grey.700' : 'grey.100') : 'action.hover'
                },
                ...getTaskRowStyles(task)
              }}
              onClick={isParent ? () => toggleTaskExpansion(task.unique_id) : undefined}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                {/* Item Name Column */}
                <Box
                  sx={{
                    width: 250,
                    display: 'flex',
                    alignItems: 'center',
                    pl: 2 + taskLevel * 1.5, // Reduced padding multiplier
                    pr: 1,
                    minHeight: 40,
                    overflow: 'hidden'
                  }}
                >
                  {/* Hierarchy indicators */}
                  {taskLevel > 0 && (
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        mr: 1,
                        opacity: 0.5
                      }}
                    >
                      {Array.from({ length: taskLevel }).map((_, i) => (
                        <Box
                          key={i}
                          sx={{
                            width: 12,
                            height: 1,
                            backgroundColor: theme.palette.mode === 'dark' ? 'grey.600' : 'grey.400',
                            mr: 0.5
                          }}
                        />
                      ))}
                    </Box>
                  )}

                  {isParent ? (
                    <IconButton
                      size='small'
                      onClick={e => {
                        e.stopPropagation()
                        toggleTaskExpansion(task.unique_id)
                      }}
                      sx={{
                        p: 0.5,
                        backgroundColor: taskLevel === 0 ? 'primary.main' : 'secondary.main',
                        color: 'white',
                        '&:hover': {
                          backgroundColor: taskLevel === 0 ? 'primary.dark' : 'secondary.dark'
                        },
                        width: 18,
                        height: 18,
                        mr: 1
                      }}
                    >
                      <Icon icon={isExpanded ? 'tabler:chevron-down' : 'tabler:chevron-right'} fontSize={10} />
                    </IconButton>
                  ) : (
                    <Box
                      sx={{
                        width: 18,
                        height: 18,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        mr: 1
                      }}
                    >
                      <Box
                        sx={{
                          width: 4,
                          height: 4,
                          borderRadius: '50%',
                          backgroundColor:
                            taskLevel === 0 ? 'primary.main' : theme.palette.mode === 'dark' ? 'grey.600' : 'grey.400'
                        }}
                      />
                    </Box>
                  )}

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flex: 1, minWidth: 0 }}>
                    <Typography
                      variant='body2'
                      sx={{
                        fontWeight: isParent ? (taskLevel === 0 ? 700 : 600) : 500,
                        color: 'text.primary',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        fontSize: '0.8rem',
                        flex: 1,
                        minWidth: 0 // Important for ellipsis to work in flex
                      }}
                    >
                      {isParent && '📁 '}
                      {task.name}
                    </Typography>
                    {isParent && task.children && task.children.length > 0 && (
                      <Chip
                        label={`${task.children.length}`}
                        size='small'
                        variant='outlined'
                        sx={{
                          height: 14,
                          fontSize: '0.5rem',
                          fontWeight: 600,
                          color: 'primary.main',
                          borderColor: 'primary.main',
                          minWidth: 'auto',
                          flexShrink: 0, // Prevent chip from shrinking
                          '& .MuiChip-label': {
                            px: 0.3
                          }
                        }}
                      />
                    )}
                  </Box>
                </Box>

                {/* Start Date Column */}
                <Box
                  sx={{
                    width: 60,
                    textAlign: 'center',
                    borderLeft: '1px solid',
                    borderColor: 'divider',
                    py: 1
                  }}
                >
                  <Typography
                    variant='caption'
                    sx={{
                      fontSize: '0.7rem',
                      color: theme.palette.mode === 'dark' ? 'white' : 'text.primary',
                      fontWeight: 600,
                      // Force visibility in dark mode
                      ...(theme.palette.mode === 'dark' && {
                        color: 'white !important',
                        textShadow: '0 1px 2px rgba(0,0,0,0.5)'
                      })
                    }}
                  >
                    {formatDate(task.start)}
                  </Typography>
                </Box>

                {/* End Date Column */}
                <Box
                  sx={{
                    width: 60,
                    textAlign: 'center',
                    borderLeft: '1px solid',
                    borderColor: 'divider',
                    py: 1
                  }}
                >
                  <Typography
                    variant='caption'
                    sx={{
                      fontSize: '0.7rem',
                      color: theme.palette.mode === 'dark' ? 'white' : 'text.primary',
                      fontWeight: 600,
                      // Force visibility in dark mode
                      ...(theme.palette.mode === 'dark' && {
                        color: 'white !important',
                        textShadow: '0 1px 2px rgba(0,0,0,0.5)'
                      })
                    }}
                  >
                    {formatDate(task.finish)}
                  </Typography>
                </Box>

                {/* Duration Column */}
                <Box
                  sx={{
                    width: 50,
                    textAlign: 'center',
                    borderLeft: '1px solid',
                    borderColor: 'divider',
                    py: 1
                  }}
                >
                  <Typography
                    variant='caption'
                    sx={{
                      fontSize: '0.7rem',
                      color: theme.palette.mode === 'dark' ? 'white' : 'text.primary',
                      fontWeight: 600,
                      // Force visibility in dark mode
                      ...(theme.palette.mode === 'dark' && {
                        color: 'white !important',
                        textShadow: '0 1px 2px rgba(0,0,0,0.5)'
                      })
                    }}
                  >
                    {task.duration ? `${task.duration}d` : '-'}
                  </Typography>
                </Box>

                {/* Progress Column */}
                <Box
                  sx={{
                    width: 60,
                    textAlign: 'center',
                    borderLeft: '1px solid',
                    borderColor: 'divider',
                    py: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 0.25
                  }}
                >
                  {(() => {
                    const performance = getTaskPerformance(task)
                    let progressColor = 'text.primary'
                    let performanceIcon = null

                    switch (performance.status) {
                      case 'completed':
                        progressColor = 'success.main'
                        performanceIcon = '✓'
                        break
                      case 'ahead':
                        progressColor = 'primary.main'
                        performanceIcon = '↗'
                        break
                      case 'behind':
                        progressColor = 'warning.main'
                        performanceIcon = '↘'
                        break
                      case 'on-track':
                        progressColor = 'info.main'
                        performanceIcon = '→'
                        break
                      case 'not-started':
                        progressColor = task.critical && viewOptions.showCriticalPath ? 'error.main' : 'text.secondary'
                        performanceIcon = '○'
                        break
                      case 'future':
                        progressColor = 'text.disabled'
                        performanceIcon = '⏱'
                        break
                    }

                    return (
                      <>
                        <Typography
                          variant='caption'
                          sx={{
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            color: progressColor
                          }}
                        >
                          {progress}%
                        </Typography>
                        {performance.status !== 'unknown' && (
                          <Typography
                            variant='caption'
                            sx={{
                              fontSize: '0.6rem',
                              color: progressColor,
                              lineHeight: 1
                            }}
                          >
                            {performanceIcon}
                          </Typography>
                        )}
                      </>
                    )
                  })()}
                </Box>

                {/* Cost Column */}
                <Box
                  sx={{
                    width: 70,
                    textAlign: 'center',
                    borderLeft: '1px solid',
                    borderColor: 'divider',
                    py: 1
                  }}
                >
                  {(() => {
                    const costInfo = estimateCost(task)
                    return (
                      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.25 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          {/* Cost type indicator icon */}
                          <Box
                            sx={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              backgroundColor: costInfo.isEstimated ? '#ff9800' : '#4caf50',
                              border: `1px solid ${costInfo.isEstimated ? '#f57c00' : '#2e7d32'}`,
                              flexShrink: 0
                            }}
                          />

                          <Typography
                            variant='caption'
                            sx={{
                              fontSize: '0.7rem',
                              fontWeight: costInfo.isEstimated ? 500 : 700,
                              color: costInfo.isEstimated ? '#f57c00' : '#2e7d32',
                              lineHeight: 1
                            }}
                          >
                            {formatCostValue(costInfo)}
                          </Typography>
                        </Box>

                        {/* Clear indicator of cost type */}
                        <Typography
                          variant='caption'
                          sx={{
                            fontSize: '0.55rem',
                            color: costInfo.isEstimated ? '#f57c00' : '#2e7d32',
                            fontWeight: 600,
                            textTransform: 'uppercase',
                            letterSpacing: 0.3,
                            lineHeight: 1
                          }}
                        >
                          {costInfo.isEstimated ? '⚠ EST' : '✓ ACT'}
                        </Typography>
                      </Box>
                    )
                  })()}
                </Box>
              </Box>
            </TaskRow>
          </Tooltip>

          {/* Timeline */}
          <TimelineRow
            sx={{
              flex: 1,
              position: 'relative',
              overflow: showTextOutside || task.duration === 0 ? 'visible' : 'hidden'
            }}
          >
            {/* Grid Background */}
            <GridBackground>
              {monthHeaders.map((month, index) => (
                <GridCell
                  key={index}
                  sx={{
                    backgroundColor:
                      index % 2 === 0
                        ? theme.palette.mode === 'dark'
                          ? 'rgba(255,255,255,0.02)'
                          : 'rgba(0,0,0,0.02)'
                        : 'transparent'
                  }}
                />
              ))}
            </GridBackground>

            {task.start && task.finish && (
              <Tooltip
                title={
                  <Box sx={{ p: 1 }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', minWidth: 200 }}>
                        <Typography variant='caption' sx={{ fontWeight: 500, color: 'white' }}>
                          {t('Item Name')}:
                        </Typography>
                        <Typography
                          variant='caption'
                          sx={{
                            color: 'white',
                            fontWeight: 600,
                            wordBreak: 'break-word',
                            maxWidth: 200,
                            textAlign: 'right'
                          }}
                        >
                          {task.name}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', minWidth: 200 }}>
                        <Typography variant='caption' sx={{ fontWeight: 500, color: 'white' }}>
                          {t('Start Date')}:
                        </Typography>
                        <Typography variant='caption' sx={{ color: 'white' }}>
                          {formatDate(task.start)}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant='caption' sx={{ fontWeight: 500, color: 'white' }}>
                          {t('End Date')}:
                        </Typography>
                        <Typography variant='caption' sx={{ color: 'white' }}>
                          {formatDate(task.finish)}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant='caption' sx={{ fontWeight: 500, color: 'white' }}>
                          {t('Duration')}:
                        </Typography>
                        <Typography variant='caption' sx={{ color: 'white' }}>
                          {task.duration ? `${task.duration} ${t('days')}` : t('N/A')}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant='caption' sx={{ fontWeight: 500, color: 'white' }}>
                          {t('Progress')}:
                        </Typography>
                        <Typography variant='caption' sx={{ color: progress === 100 ? '#4caf50' : 'white' }}>
                          {progress}%
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant='caption' sx={{ fontWeight: 500, color: 'white' }}>
                          {t('Cost')}:
                        </Typography>
                        <Typography variant='caption' sx={{ color: 'white' }}>
                          {task.cost ? formatCurrency(task.cost) : t('N/A')}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                }
                placement='top'
                arrow
                componentsProps={{
                  popper: {
                    container: isFullscreen ? document.fullscreenElement : undefined,
                    disablePortal: isFullscreen,
                    sx: {
                      zIndex: isFullscreen ? 2147483647 : 9999
                    }
                  },
                  tooltip: {
                    sx: {
                      backgroundColor: 'rgba(97, 97, 97, 0.95) !important',
                      backdropFilter: 'blur(8px)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
                      maxWidth: 300
                    }
                  },
                  arrow: {
                    sx: {
                      color: 'rgba(97, 97, 97, 0.95) !important'
                    }
                  }
                }}
              >
                <GanttBar
                  width={position.width}
                  left={position.left}
                  color={color}
                  progress={progress}
                  onClick={isParent ? () => toggleTaskExpansion(task.unique_id) : undefined}
                  sx={{
                    height: isParent ? 28 : 24,
                    borderWidth: isParent ? 2 : 1,
                    cursor: isParent ? 'pointer' : 'default',
                    '&:hover': {
                      opacity: isParent ? 0.9 : 1,
                      transform: isParent ? 'translateY(-50%) scale(1.02)' : 'translateY(-50%)'
                    }
                  }}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      width: '100%',
                      height: '100%',
                      position: 'relative',
                      px: 0.5
                    }}
                  >
                    {!showTextOutside ? (
                      // Show text inside bar when there's enough space
                      <>
                        <TaskName
                          sx={{
                            flex: 1,
                            pr: progress > 0 ? 1 : 0,
                            minWidth: 0,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            textAlign: 'left'
                          }}
                        >
                          {task.name}
                        </TaskName>
                        {progress > 0 && <ProgressText sx={{ flexShrink: 0, ml: 0.5 }}>{`${progress}%`}</ProgressText>}
                      </>
                    ) : (
                      // Show only minimal content inside bar when text goes outside
                      progress > 0 && position.width > 10 && <ProgressText>{`${progress}%`}</ProgressText>
                    )}
                  </Box>

                  {/* Start Date Label */}
                  {position.width > 60 && task.start && (
                    <Typography
                      variant='caption'
                      sx={{
                        position: 'absolute',
                        left: -45,
                        top: -18,
                        fontSize: '0.65rem',
                        fontWeight: 500,
                        color: 'text.secondary',
                        backgroundColor: 'background.paper',
                        px: 0.5,
                        py: 0.25,
                        borderRadius: 0.5,
                        border: '1px solid',
                        borderColor: 'divider',
                        whiteSpace: 'nowrap',
                        zIndex: 10
                      }}
                    >
                      {formatDate(task.start)}
                    </Typography>
                  )}

                  {/* End Date Label */}
                  {position.width > 60 && task.finish && (
                    <Typography
                      variant='caption'
                      sx={{
                        position: 'absolute',
                        right: -45,
                        top: -18,
                        fontSize: '0.65rem',
                        fontWeight: 500,
                        color: 'text.secondary',
                        backgroundColor: 'background.paper',
                        px: 0.5,
                        py: 0.25,
                        borderRadius: 0.5,
                        border: '1px solid',
                        borderColor: 'divider',
                        whiteSpace: 'nowrap',
                        zIndex: 10
                      }}
                    >
                      {formatDate(task.finish)}
                    </Typography>
                  )}
                </GanttBar>
              </Tooltip>
            )}

            {/* Baseline visualization */}
            {viewOptions.showBaseline &&
              (() => {
                const baselineStart = task.baseline_start ? new Date(task.baseline_start) : null
                const baselineFinish = task.baseline_finish ? new Date(task.baseline_finish) : null

                if (!baselineStart || !baselineFinish || !task.start || !task.finish) return null

                const baselinePos = calculateTaskPosition({
                  ...task,
                  start: baselineStart,
                  finish: baselineFinish
                })

                const actualPos = calculateTaskPosition(task)

                // Calculate variance between baseline and actual
                const isAhead = actualPos.left + actualPos.width < baselinePos.left + baselinePos.width
                const isBehind =
                  actualPos.left > baselinePos.left ||
                  actualPos.left + actualPos.width > baselinePos.left + baselinePos.width

                return (
                  <>
                    {/* Baseline bar */}
                    <Tooltip
                      title={
                        <Box sx={{ p: 1 }}>
                          <Typography
                            variant='caption'
                            sx={{ fontWeight: 600, color: 'white', display: 'block', mb: 0.5 }}
                          >
                            {t('Baseline Schedule')}
                          </Typography>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', minWidth: 180 }}>
                            <Typography variant='caption' sx={{ color: 'white' }}>
                              {t('Start')}:
                            </Typography>
                            <Typography variant='caption' sx={{ color: 'white' }}>
                              {formatDate(baselineStart)}
                            </Typography>
                          </Box>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant='caption' sx={{ color: 'white' }}>
                              {t('End')}:
                            </Typography>
                            <Typography variant='caption' sx={{ color: 'white' }}>
                              {formatDate(baselineFinish)}
                            </Typography>
                          </Box>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant='caption' sx={{ color: 'white' }}>
                              {t('Duration')}:
                            </Typography>
                            <Typography variant='caption' sx={{ color: 'white' }}>
                              {task.baseline_duration || t('N/A')} {t('days')}
                            </Typography>
                          </Box>
                          {(isAhead || isBehind) && (
                            <Box sx={{ mt: 1, pt: 1, borderTop: '1px solid rgba(255,255,255,0.3)' }}>
                              <Typography
                                variant='caption'
                                sx={{
                                  color: isAhead ? '#4caf50' : '#ff9800',
                                  fontWeight: 600
                                }}
                              >
                                {isAhead ? t('Ahead of baseline') : t('Behind baseline')}
                              </Typography>
                            </Box>
                          )}
                        </Box>
                      }
                      placement='top'
                      arrow
                      componentsProps={{
                        popper: {
                          container: isFullscreen ? document.fullscreenElement : undefined,
                          disablePortal: isFullscreen,
                          sx: { zIndex: isFullscreen ? 2147483647 : 9999 }
                        },
                        tooltip: {
                          sx: {
                            backgroundColor: 'rgba(97, 97, 97, 0.95) !important',
                            backdropFilter: 'blur(8px)',
                            border: '1px solid rgba(255, 255, 255, 0.1)',
                            maxWidth: 250
                          }
                        },
                        arrow: {
                          sx: { color: 'rgba(97, 97, 97, 0.95) !important' }
                        }
                      }}
                    >
                      <Box
                        sx={{
                          position: 'absolute',
                          height: 8,
                          backgroundColor: theme.palette.warning.main,
                          top: '70%',
                          left: `${Math.max(0, baselinePos.left)}%`,
                          width: `${Math.max(1, baselinePos.width)}%`,
                          borderRadius: 1,
                          zIndex: 2,
                          opacity: 0.8,
                          border: `1px solid ${theme.palette.warning.dark}`,
                          cursor: 'pointer',
                          '&:hover': {
                            opacity: 1,
                            transform: 'scaleY(1.2)'
                          },
                          transition: 'all 0.2s ease'
                        }}
                      />
                    </Tooltip>

                    {/* Variance indicator lines */}
                    {isBehind && (
                      <Box
                        sx={{
                          position: 'absolute',
                          height: 2,
                          backgroundColor: '#ff9800',
                          top: '75%',
                          left: `${Math.max(0, Math.min(actualPos.left, baselinePos.left))}%`,
                          width: `${Math.abs(actualPos.left - baselinePos.left)}%`,
                          zIndex: 3,
                          opacity: 0.6
                        }}
                      />
                    )}
                  </>
                )
              })()}

            {/* Simple milestone diamond */}
            {task.duration === 0 && (
              <>
                <Box
                  sx={{
                    position: 'absolute',
                    top: '50%',
                    left: `${position.left}%`,
                    transform: 'translate(-50%, -50%) rotate(45deg)',
                    width: 16,
                    height: 16,
                    backgroundColor: color,
                    border: '2px solid white',
                    zIndex: 4
                  }}
                />
                {/* Milestone name label */}
                <Typography
                  variant='caption'
                  sx={{
                    position: 'absolute',
                    left: `${position.left}%`,
                    marginLeft: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    fontSize: '0.7rem',
                    fontWeight: 500,
                    color: 'text.primary',
                    whiteSpace: 'nowrap',
                    zIndex: 15,
                    backgroundColor: 'background.paper',
                    px: 0.5,
                    py: 0.25,
                    borderRadius: 0.5,
                    border: '1px solid',
                    borderColor: 'divider',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                    pointerEvents: 'none'
                  }}
                >
                  🏁 {task.name}
                </Typography>
              </>
            )}
            {/* Task name beside bar when overlapping would occur (only for non-milestone tasks) */}
            {task.start && task.finish && showTextOutside && task.duration !== 0 && (
              <Box
                sx={{
                  position: 'absolute',
                  left: `${position.left + position.width}%`,
                  marginLeft: '8px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  zIndex: 15,
                  pointerEvents: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.5
                }}
              >
                <Typography
                  variant='caption'
                  sx={{
                    fontSize: '0.7rem',
                    fontWeight: 500,
                    color: 'text.primary',
                    whiteSpace: 'nowrap',
                    backgroundColor: 'background.paper',
                    px: 0.5,
                    py: 0.25,
                    borderRadius: 0.5,
                    border: '1px solid',
                    borderColor: color,
                    borderLeftWidth: 3,
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                  }}
                >
                  {task.name}
                </Typography>
                {progress > 0 && (
                  <Typography
                    variant='caption'
                    sx={{
                      fontSize: '0.65rem',
                      fontWeight: 600,
                      color: 'white',
                      backgroundColor: color,
                      px: 0.5,
                      py: 0.25,
                      borderRadius: 0.5,
                      minWidth: 'auto'
                    }}
                  >
                    {progress}%
                  </Typography>
                )}
              </Box>
            )}
          </TimelineRow>
        </Box>

        {/* Child tasks */}
        {isParent && isExpanded && task.children && task.children.length > 0 && (
          <Collapse in={isExpanded} timeout={300}>
            <Box>{task.children.map(childTask => renderTaskRow(childTask, taskLevel + 1))}</Box>
          </Collapse>
        )}
      </Box>
    )
  }

  const monthHeaders = generateMonthHeaders()

  const calculateSCurveData = useMemo(() => {
    if (!filteredTasks.length || !timelineData.startDate || !timelineData.endDate) {
      return { plannedCurve: [], actualCurve: [] }
    }

    const { startDate, endDate, totalDays } = timelineData
    const totalCost = filteredTasks.reduce((sum, task) => {
      const costInfo = estimateCost(task)
      return sum + costInfo.amount
    }, 0)

    const plannedCurve: { date: Date; cumulative: number; percentage: number }[] = []
    const actualCurve: { date: Date; cumulative: number; percentage: number }[] = []

    for (let i = 0; i <= totalDays; i += Math.max(1, Math.floor(totalDays / 50))) {
      const currentDate = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000)

      let plannedCumulative = 0
      let actualCumulative = 0

      filteredTasks.forEach(task => {
        if (!task.start || !task.finish) return

        const taskStart = new Date(task.start)
        const taskEnd = new Date(task.finish)
        const costInfo = estimateCost(task)
        const taskCost = costInfo.amount

        if (currentDate >= taskStart) {
          if (currentDate >= taskEnd) {
            plannedCumulative += taskCost
          } else {
            const progress = (currentDate.getTime() - taskStart.getTime()) / (taskEnd.getTime() - taskStart.getTime())
            plannedCumulative += taskCost * progress
          }
        }

        if (currentDate >= taskStart && task.percent_complete > 0) {
          const taskProgress = (task.percent_complete || 0) / 100
          if (currentDate >= taskEnd || taskProgress === 1) {
            actualCumulative += taskCost * taskProgress
          } else {
            const timeProgress = Math.min(
              1,
              (currentDate.getTime() - taskStart.getTime()) / (taskEnd.getTime() - taskStart.getTime())
            )
            actualCumulative += taskCost * taskProgress * timeProgress
          }
        }
      })

      plannedCurve.push({
        date: currentDate,
        cumulative: plannedCumulative,
        percentage: totalCost > 0 ? (plannedCumulative / totalCost) * 100 : 0
      })

      actualCurve.push({
        date: currentDate,
        cumulative: actualCumulative,
        percentage: totalCost > 0 ? (actualCumulative / totalCost) * 100 : 0
      })
    }

    return { plannedCurve, actualCurve }
  }, [filteredTasks, timelineData, estimateCost])

  useEffect(() => {
    const handleThemeChange = () => {
      setExpandedTasks(new Set(expandedTasks))
    }

    const observer = new MutationObserver(handleThemeChange)
    const target = document.querySelector('html')
    if (target) {
      observer.observe(target, { attributes: true, attributeFilter: ['data-mui-color-scheme'] })
    }

    return () => observer.disconnect()
  }, [expandedTasks])

  return !filteredTasks.length ? (
    <Paper
      sx={{
        p: 6,
        textAlign: 'center',
        minHeight: 400,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.50',
        border: `2px dashed ${theme => theme.palette.divider}`
      }}
    >
      <Icon icon='mdi:chart-gantt' fontSize={64} style={{ color: '#ccc', marginBottom: '16px' }} />
      <Typography variant='h6' sx={{ mb: 2, fontWeight: 600, color: 'text.primary' }}>
        {t('No Tasks Available')}
      </Typography>
      <Typography variant='body2' color='text.secondary' sx={{ maxWidth: 400, lineHeight: 1.6 }}>
        {Object.keys(filter).length > 0 ? t('No tasks match filters') : t('Import MPP message')}
      </Typography>
      {Object.keys(filter).length === 0 && (
        <Box sx={{ mt: 3 }}>
          <Typography variant='caption' color='text.secondary'>
            {t('Supported formats')}
          </Typography>
        </Box>
      )}
    </Paper>
  ) : (
    <GanttContainer
      id='project_gantt'
      data-theme={theme.palette.mode}
      className={`timetable-gantt-${theme.palette.mode}`}
      sx={{
        // Force dark mode styling when theme is dark
        ...(theme.palette.mode === 'dark' && {
          backgroundColor: theme.palette.grey[900] + ' !important',
          color: theme.palette.text.primary + ' !important',
          // Add custom CSS class for additional styling
          '&.timetable-gantt-dark': {
            backgroundColor: theme.palette.grey[900] + ' !important',
            color: 'white !important'
          }
        })
      }}
    >
      {/* Header */}
      <GanttHeader>
        <TaskListHeader>
          <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', width: 250, pl: 2, gap: 1 }}>
              <Icon icon='mdi:format-list-bulleted' fontSize={16} />
              <Typography
                variant='subtitle2'
                sx={{
                  fontWeight: 700,
                  fontSize: '0.75rem',
                  color: 'text.primary'
                }}
              >
                {t('Item Name')}
              </Typography>
            </Box>
            <Box sx={{ width: 60, textAlign: 'center', borderLeft: '1px solid', borderColor: 'divider', py: 1 }}>
              <Typography
                variant='caption'
                sx={{
                  fontWeight: 700,
                  fontSize: '0.7rem',
                  color: 'text.primary'
                }}
              >
                {t('Start')}
              </Typography>
            </Box>
            <Box sx={{ width: 60, textAlign: 'center', borderLeft: '1px solid', borderColor: 'divider', py: 1 }}>
              <Typography
                variant='caption'
                sx={{
                  fontWeight: 700,
                  fontSize: '0.7rem',
                  color: 'text.primary'
                }}
              >
                {t('End')}
              </Typography>
            </Box>
            <Box sx={{ width: 50, textAlign: 'center', borderLeft: '1px solid', borderColor: 'divider', py: 1 }}>
              <Typography
                variant='caption'
                sx={{
                  fontWeight: 700,
                  fontSize: '0.7rem',
                  color: 'text.primary'
                }}
              >
                {t('Duration')}
              </Typography>
            </Box>
            <Box sx={{ width: 60, textAlign: 'center', borderLeft: '1px solid', borderColor: 'divider', py: 1 }}>
              <Typography
                variant='caption'
                sx={{
                  fontWeight: 700,
                  fontSize: '0.7rem',
                  color: 'text.primary'
                }}
              >
                {t('Progress')}
              </Typography>
            </Box>
            <Box sx={{ width: 70, textAlign: 'center', borderLeft: '1px solid', borderColor: 'divider', py: 1 }}>
              <Typography
                variant='caption'
                sx={{
                  fontWeight: 700,
                  fontSize: '0.7rem',
                  color: 'text.primary'
                }}
              >
                {t('Cost')}
              </Typography>
            </Box>
          </Box>
        </TaskListHeader>
        <TimelineHeader
          sx={{
            boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
            minWidth: `${100 * zoomScale}%`
          }}
        >
          {/* Year row */}
          <ScaleLine sx={{ minHeight: 32 }}>
            {Array.from(new Set(monthHeaders.map(m => m.getFullYear()))).map(year => {
              const yearMonths = monthHeaders.filter(m => m.getFullYear() === year)
              const yearWidth = (yearMonths.length / monthHeaders.length) * 100
              return (
                <Box
                  key={year}
                  sx={{
                    width: `${yearWidth}%`,
                    minWidth: `${yearWidth * zoomScale}px`,
                    borderRight: '1px solid',
                    borderColor: 'divider',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: theme.palette.mode === 'dark' ? 'grey.800' : 'grey.100',
                    '&:last-child': {
                      borderRight: 'none'
                    }
                  }}
                >
                  <Typography variant='subtitle2' sx={{ fontWeight: 700, color: 'text.primary' }}>
                    {year}
                  </Typography>
                </Box>
              )
            })}
          </ScaleLine>

          {/* Month row */}
          <ScaleLine sx={{ minHeight: 28 }}>
            {monthHeaders.map((month, index) => (
              <ScaleCell key={index} sx={{ minWidth: `${60 * zoomScale}px` }}>
                <Typography variant='caption' sx={{ fontWeight: 600, fontSize: '0.7rem' }}>
                  {(() => {
                    const isArabic = i18n.language === 'ar'
                    const monthStr = month.toLocaleString('en-US', { month: 'short' })

                    if (isArabic) {
                      return monthStr
                        .replace(/Jan/g, t('Jan'))
                        .replace(/Feb/g, t('Feb'))
                        .replace(/Mar/g, t('Mar'))
                        .replace(/Apr/g, t('Apr'))
                        .replace(/May/g, t('May'))
                        .replace(/Jun/g, t('Jun'))
                        .replace(/Jul/g, t('Jul'))
                        .replace(/Aug/g, t('Aug'))
                        .replace(/Sep/g, t('Sep'))
                        .replace(/Oct/g, t('Oct'))
                        .replace(/Nov/g, t('Nov'))
                        .replace(/Dec/g, t('Dec'))
                    }

                    return monthStr
                  })()}
                </Typography>
              </ScaleCell>
            ))}
          </ScaleLine>
        </TimelineHeader>
      </GanttHeader>

      {/* Body */}
      <GanttBody
        sx={{
          maxHeight: isFullscreen ? 'calc(100vh - 120px)' : 600,
          position: 'relative',
          overflowX: 'auto',
          overflowY: 'auto',
          // Smooth scrolling
          scrollBehavior: 'smooth',
          // Better scrollbar styling
          '&::-webkit-scrollbar': {
            width: '8px',
            height: '8px'
          },
          '&::-webkit-scrollbar-track': {
            backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
            borderRadius: '4px'
          },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)',
            borderRadius: '4px',
            '&:hover': {
              backgroundColor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)'
            }
          }
        }}
      >
        {/* Today line */}
        {timelineData.totalDays > 0 && (
          <Box
            sx={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              width: 2,
              backgroundColor: 'error.main',
              left: `${
                550 +
                ((new Date().getTime() - timelineData.startDate.getTime()) /
                  (timelineData.totalDays * 24 * 60 * 60 * 1000)) *
                  (100 * zoomScale)
              }%`,
              zIndex: 10,
              pointerEvents: 'none',
              opacity: 0.9,
              boxShadow: '0 0 4px rgba(211, 47, 47, 0.5)'
            }}
          >
            <Typography
              variant='caption'
              sx={{
                position: 'absolute',
                top: -28,
                left: '50%',
                transform: 'translateX(-50%)',
                backgroundColor: 'error.main',
                color: 'white',
                px: 1.5,
                py: 0.5,
                borderRadius: 2,
                fontSize: '0.7rem',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                '&::after': {
                  content: '""',
                  position: 'absolute',
                  top: '100%',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: 0,
                  height: 0,
                  borderLeft: '4px solid transparent',
                  borderRight: '4px solid transparent',
                  borderTop: '4px solid',
                  borderTopColor: 'error.main'
                }
              }}
            >
              {t('TODAY')}
            </Typography>
          </Box>
        )}

        <Box
          sx={{
            flex: 1,
            minWidth: `${100 * zoomScale}%`,
            position: 'relative'
          }}
        >
          {taskHierarchy.map(task => renderTaskRow(task))}

          <svg
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              zIndex: 5
            }}
          ></svg>
        </Box>
      </GanttBody>

      {/* S-Curve Overlay */}
      {viewOptions.showOverlay && (
        <Box
          sx={{
            position: 'absolute',
            top: 120,
            right: 20,
            width: 400,
            height: 250,
            backgroundColor: theme.palette.mode === 'dark' ? 'rgba(0,0,0,0.9)' : 'rgba(255,255,255,0.95)',
            border: `2px solid ${theme.palette.primary.main}`,
            borderRadius: 2,
            boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
            backdropFilter: 'blur(10px)',
            zIndex: 1000,
            p: 2
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant='h6' sx={{ fontWeight: 700, color: 'primary.main' }}>
              📈 {t('S-Curve Analysis')}
            </Typography>
            <IconButton
              size='small'
              onClick={toggleOverlay}
              sx={{
                backgroundColor: 'action.hover',
                '&:hover': { backgroundColor: 'action.selected' }
              }}
            >
              <Icon icon='tabler:x' fontSize={16} />
            </IconButton>
          </Box>

          <Box sx={{ position: 'relative', height: 180, mb: 2 }}>
            <svg
              width='100%'
              height='100%'
              viewBox='0 0 360 160'
              style={{ border: `1px solid ${theme.palette.divider}` }}
            >
              {/* Grid lines */}
              {[0, 25, 50, 75, 100].map(y => (
                <line
                  key={`h-${y}`}
                  x1='40'
                  y1={140 - y * 1.2}
                  x2='340'
                  y2={140 - y * 1.2}
                  stroke={theme.palette.divider}
                  strokeWidth='0.5'
                  strokeDasharray='2,2'
                />
              ))}

              {/* Y-axis labels */}
              {[0, 25, 50, 75, 100].map(y => (
                <text
                  key={`y-${y}`}
                  x={isRTL ? '30' : '32'}
                  y={145 - y * 1.2}
                  textAnchor={isRTL ? 'start' : 'end'}
                  fontSize='9'
                  fill={theme.palette.text.secondary}
                  dy='0.3em'
                >
                  {y}%
                </text>
              ))}

              {/* Axes */}
              <line x1='40' y1='20' x2='40' y2='140' stroke={theme.palette.text.primary} strokeWidth='2' />
              <line x1='40' y1='140' x2='340' y2='140' stroke={theme.palette.text.primary} strokeWidth='2' />

              {/* Planned S-Curve */}
              {calculateSCurveData.plannedCurve.length > 1 && (
                <path
                  d={calculateSCurveData.plannedCurve
                    .map((point, index) => {
                      const x = 40 + (index / (calculateSCurveData.plannedCurve.length - 1)) * 300
                      const y = 140 - point.percentage * 1.2
                      return `${index === 0 ? 'M' : 'L'} ${x} ${y}`
                    })
                    .join(' ')}
                  stroke={theme.palette.info.main}
                  strokeWidth='3'
                  fill='none'
                  strokeDasharray='5,5'
                />
              )}

              {/* Actual S-Curve */}
              {calculateSCurveData.actualCurve.length > 1 && (
                <path
                  d={calculateSCurveData.actualCurve
                    .map((point, index) => {
                      const x = 40 + (index / (calculateSCurveData.actualCurve.length - 1)) * 300
                      const y = 140 - point.percentage * 1.2
                      return `${index === 0 ? 'M' : 'L'} ${x} ${y}`
                    })
                    .join(' ')}
                  stroke={theme.palette.success.main}
                  strokeWidth='3'
                  fill='none'
                />
              )}
            </svg>
          </Box>

          {/* Legend */}
          <Box sx={{ display: 'flex', justifyContent: 'space-around', flexWrap: 'wrap', gap: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Box
                sx={{
                  width: 16,
                  height: 3,
                  backgroundColor: theme.palette.info.main,
                  borderStyle: 'dashed',
                  borderWidth: 1,
                  borderColor: theme.palette.info.main
                }}
              />
              <Typography variant='caption' sx={{ fontSize: '0.7rem' }}>
                {t('Planned')}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Box sx={{ width: 16, height: 3, backgroundColor: theme.palette.success.main }} />
              <Typography variant='caption' sx={{ fontSize: '0.7rem' }}>
                {t('Actual')}
              </Typography>
            </Box>
          </Box>

          {/* Summary stats */}
          <Box sx={{ mt: 1, pt: 1, borderTop: `1px solid ${theme.palette.divider}` }}>
            <Grid container spacing={1}>
              <Grid item xs={6}>
                <Typography variant='caption' sx={{ fontSize: '0.65rem', color: 'text.secondary' }}>
                  {t('Progress')}: {(() => {
                    const totalTasks = filteredTasks.length
                    const completedTasks = filteredTasks.filter(task => (task.percent_complete || 0) === 100).length
                    return totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
                  })()}% {t('Complete')}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant='caption' sx={{ fontSize: '0.65rem', color: 'text.secondary' }}>
                  {t('Tasks')}: {filteredTasks.filter(task => (task.percent_complete || 0) === 100).length}/
                  {filteredTasks.length}
                </Typography>
              </Grid>
            </Grid>
          </Box>
        </Box>
      )}

      {/* Legend Section */}
      <Box
        sx={{
          borderTop: '1px solid',
          borderColor: 'divider',
          backgroundColor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.50'
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            p: 2,
            pb: isLegendExpanded ? 1 : 2,
            cursor: 'pointer',
            '&:hover': {
              backgroundColor: theme.palette.mode === 'dark' ? 'grey.800' : 'grey.100'
            }
          }}
          onClick={() => setIsLegendExpanded(!isLegendExpanded)}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Icon icon='tabler:chart-bar' fontSize={20} />
            <Typography variant='subtitle2' sx={{ fontWeight: 600 }}>
              {t('Chart Legend')}
            </Typography>
            <Chip
              label={isLegendExpanded ? t('Hide') : t('Show')}
              size='small'
              variant='outlined'
              sx={{
                height: 20,
                fontSize: '0.65rem',
                '& .MuiChip-label': { px: 1 }
              }}
            />
          </Box>
          <IconButton
            size='small'
            sx={{
              transition: 'transform 0.2s',
              transform: isLegendExpanded ? 'rotate(180deg)' : 'rotate(0deg)'
            }}
          >
            <Icon icon='tabler:chevron-down' fontSize={16} />
          </IconButton>
        </Box>
        <Collapse in={isLegendExpanded} timeout={300}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, p: 2, pt: 0 }}>
            {/* COMPREHENSIVE Task Status & Performance Legend */}
            <Box>
              <Typography variant='subtitle2' sx={{ fontWeight: 700, mb: 2, color: 'primary.main', display: 'block' }}>
                {t('Task Status Guide')}
              </Typography>

              {/* Performance Status */}
              <Box sx={{ mb: 2 }}>
                <Typography variant='caption' sx={{ fontWeight: 600, mb: 1, display: 'block', color: 'text.primary' }}>
                  {t('Performance Status Colors')}:
                </Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 1.5 }}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      p: 0.5,
                      backgroundColor: 'rgba(46, 125, 50, 0.1)',
                      borderRadius: 1
                    }}
                  >
                    <Box
                      sx={{
                        width: 16,
                        height: 10,
                        backgroundColor: '#2e7d32',
                        borderRadius: 1,
                        border: '1px solid white'
                      }}
                    />
                    <Typography variant='caption' sx={{ fontSize: '0.7rem', fontWeight: 600 }}>
                      {t('Completed')}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      p: 0.5,
                      backgroundColor: 'rgba(21, 101, 192, 0.1)',
                      borderRadius: 1
                    }}
                  >
                    <Box
                      sx={{
                        width: 16,
                        height: 10,
                        backgroundColor: '#1565c0',
                        borderRadius: 1,
                        border: '1px solid white'
                      }}
                    />
                    <Typography variant='caption' sx={{ fontSize: '0.7rem', fontWeight: 600 }}>
                      {t('Ahead of Schedule')}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      p: 0.5,
                      backgroundColor: 'rgba(25, 118, 210, 0.1)',
                      borderRadius: 1
                    }}
                  >
                    <Box
                      sx={{
                        width: 16,
                        height: 10,
                        backgroundColor: '#1976d2',
                        borderRadius: 1,
                        border: '1px solid white'
                      }}
                    />
                    <Typography variant='caption' sx={{ fontSize: '0.7rem', fontWeight: 600 }}>
                      {t('On Track')}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      p: 0.5,
                      backgroundColor: 'rgba(245, 124, 0, 0.1)',
                      borderRadius: 1
                    }}
                  >
                    <Box
                      sx={{
                        width: 16,
                        height: 10,
                        backgroundColor: '#f57c00',
                        borderRadius: 1,
                        border: '1px solid white'
                      }}
                    />
                    <Typography variant='caption' sx={{ fontSize: '0.7rem', fontWeight: 600 }}>
                      {t('Behind Schedule')}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      p: 0.5,
                      backgroundColor: 'rgba(117, 117, 117, 0.1)',
                      borderRadius: 1
                    }}
                  >
                    <Box
                      sx={{
                        width: 16,
                        height: 10,
                        backgroundColor: '#757575',
                        borderRadius: 1,
                        border: '1px solid white'
                      }}
                    />
                    <Typography variant='caption' sx={{ fontSize: '0.7rem', fontWeight: 600 }}>
                      {t('Not Started')}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      p: 0.5,
                      backgroundColor: 'rgba(158, 158, 158, 0.1)',
                      borderRadius: 1
                    }}
                  >
                    <Box
                      sx={{
                        width: 16,
                        height: 10,
                        backgroundColor: '#9e9e9e',
                        borderRadius: 1,
                        border: '1px solid white'
                      }}
                    />
                    <Typography variant='caption' sx={{ fontSize: '0.7rem', fontWeight: 600 }}>
                      {t('Future Tasks')}
                    </Typography>
                  </Box>
                </Box>
              </Box>
            </Box>

            {/* Status Lines Legend */}
            <Box>
              <Typography variant='caption' sx={{ fontWeight: 600, mb: 1, display: 'block' }}>
                {t('Status Lines')}:
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ width: 2, height: 16, backgroundColor: 'error.main' }} />
                  <Typography variant='caption'>{t('Today')}</Typography>
                </Box>
                {viewOptions.showBaseline && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box
                      sx={{
                        width: 16,
                        height: 8,
                        backgroundColor: 'warning.main',
                        borderRadius: 1,
                        border: '1px solid',
                        borderColor: 'warning.dark'
                      }}
                    />
                    <Typography variant='caption'>{t('Baseline Schedule')}</Typography>
                  </Box>
                )}
              </Box>
            </Box>

            {/* Variance Indicators Legend */}
            <Box>
              <Typography variant='caption' sx={{ fontWeight: 600, mb: 1, display: 'block' }}>
                {t('Variance Indicators')}:
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box
                    sx={{
                      width: 16,
                      height: 12,
                      backgroundColor: 'background.paper',
                      border: '1px solid',
                      borderColor: 'success.main',
                      borderRadius: 0.5,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.6rem',
                      color: 'success.main',
                      fontWeight: 600
                    }}
                  >
                    +5%
                  </Box>
                  <Typography variant='caption'>{t('Ahead of Schedule')}</Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box
                    sx={{
                      width: 16,
                      height: 12,
                      backgroundColor: 'background.paper',
                      border: '1px solid',
                      borderColor: 'error.main',
                      borderRadius: 0.5,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.6rem',
                      color: 'error.main',
                      fontWeight: 600
                    }}
                  >
                    -3%
                  </Box>
                  <Typography variant='caption'>{t('Behind Schedule')}</Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box
                    sx={{
                      width: 16,
                      height: 12,
                      backgroundColor: 'background.paper',
                      border: '1px solid',
                      borderColor: 'warning.main',
                      borderRadius: 0.5,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.6rem',
                      color: 'warning.main',
                      fontWeight: 600
                    }}
                  >
                    +2d
                  </Box>
                  <Typography variant='caption'>{t('Baseline Variance')}</Typography>
                </Box>
              </Box>
            </Box>

            {/* Cost Information Legend */}
            <Box>
              <Typography variant='caption' sx={{ fontWeight: 600, mb: 1, display: 'block' }}>
                {t('Cost Information')}:
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography variant='caption' sx={{ fontWeight: 500 }}>
                    SAR 50K
                  </Typography>
                  <Typography variant='caption'>{t('Actual Cost')}</Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography variant='caption' sx={{ fontWeight: 500 }}>
                    SAR 30K
                  </Typography>
                  <Typography variant='caption' sx={{ fontSize: '0.6rem', color: 'text.secondary' }}>
                    {t('estimated')}
                  </Typography>
                  <Typography variant='caption'>{t('Estimated Cost')}</Typography>
                </Box>
              </Box>
            </Box>

            {/* Baseline Information */}
            {viewOptions.showBaseline && (
              <Box>
                <Typography variant='caption' sx={{ fontWeight: 600, mb: 1, display: 'block' }}>
                  {t('Baseline Analysis')}:
                </Typography>
                <Typography variant='caption' sx={{ color: 'text.secondary', mb: 0.5, display: 'block' }}>
                  {t('Original schedule info')}
                </Typography>
                <Typography variant='caption' sx={{ color: 'text.secondary', mb: 0.5, display: 'block' }}>
                  {t('Hover baseline info')}
                </Typography>
                <Typography variant='caption' sx={{ color: 'text.secondary', display: 'block' }}>
                  {t('Variance color info')}
                </Typography>
              </Box>
            )}

            {/* Progress Context */}
            <Box>
              <Typography variant='caption' sx={{ fontWeight: 600, mb: 1, display: 'block' }}>
                {t('Progress Context')}:
              </Typography>
              <Typography variant='caption' sx={{ color: 'text.secondary', mb: 0.5, display: 'block' }}>
                {t('Progress percentage info')}
              </Typography>
              <Typography variant='caption' sx={{ color: 'text.secondary', mb: 0.5, display: 'block' }}>
                {t('Variance indicator info')}
              </Typography>
              <Typography variant='caption' sx={{ color: 'text.secondary' }}>
                {t('Critical milestone info')}
              </Typography>
            </Box>
          </Box>
        </Collapse>
      </Box>
    </GanttContainer>
  )
}

export default TimetableGantt

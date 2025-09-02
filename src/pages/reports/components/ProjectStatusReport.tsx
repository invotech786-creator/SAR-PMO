import React, { useEffect } from 'react'
import {
  Box,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  LinearProgress,
  CircularProgress,
  Alert,
  Paper,
  Tooltip,
  IconButton,
  Button,
  Stack,
  styled
} from '@mui/material'
import {
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Schedule as ScheduleIcon,
  Print as PrintIcon
} from '@mui/icons-material'
import { useTranslation } from 'react-i18next'
import useReportStore from 'src/store/useReportStore'
import useProjectStore from 'src/store/useProjectStore'

const PrintStyles = `
  @media print {
    @page {
      size: A4 landscape;
      margin: 0.5in;
    }

    * {
      -webkit-print-color-adjust: exact !important;
      color-adjust: exact !important;
    }

    body * {
      visibility: hidden;
    }

    .print-content, .print-content * {
      visibility: visible !important;
    }

    .print-content {
      position: absolute;
      left: 0;
      top: 0;
      width: 100%;
      max-width: none !important;
      overflow: visible !important;
    }

    .no-print {
      display: none !important;
    }

    /* Preserve original table styling - no transforms */
    .print-content table {
      width: 100% !important;
      max-width: none !important;
      table-layout: auto !important;
      border-collapse: separate !important;
      border-spacing: 0 !important;
      font-family: inherit !important;
      font-size: 11px !important;
    }

    .print-content .MuiTableContainer-root {
      overflow: visible !important;
      max-width: none !important;
      width: 100% !important;
      border: 1px solid #e0e0e0 !important;
    }

    .print-content .MuiCard-root {
      box-shadow: none !important;
      border: 1px solid #e0e0e0 !important;
      border-radius: 4px !important;
    }

    .print-content .MuiCardContent-root {
      padding: 12px !important;
    }

    /* Preserve header styling with smaller fonts */
    .print-content th {
      background-color: #f5f5f5 !important;
      font-weight: bold !important;
      padding: 8px !important;
      border-bottom: 1px solid #e0e0e0 !important;
      text-align: center !important;
      font-size: 10px !important;
      color: rgba(0, 0, 0, 0.87) !important;
    }

    /* Preserve cell styling with smaller fonts */
    .print-content td {
      padding: 8px !important;
      border-bottom: 1px solid #e0e0e0 !important;
      font-size: 9px !important;
      color: rgba(0, 0, 0, 0.87) !important;
      vertical-align: middle !important;
    }

    /* Preserve progress bars - make them PDF safe */
    .print-content .MuiLinearProgress-root {
      display: block !important;
      width: 50px !important;
      height: 4px !important;
      border-radius: 2px !important;
      background-color: #e0e0e0 !important;
      overflow: hidden !important;
    }

    .print-content .MuiLinearProgress-bar {
      border-radius: 2px !important;
      height: 100% !important;
    }

    .print-content .MuiLinearProgress-colorPrimary .MuiLinearProgress-bar {
      background-color: #1976d2 !important;
    }

    .print-content .MuiLinearProgress-colorSuccess .MuiLinearProgress-bar {
      background-color: #2e7d32 !important;
    }

    .print-content .MuiLinearProgress-colorError .MuiLinearProgress-bar {
      background-color: #d32f2f !important;
    }

    /* Preserve chip styling - simplified for PDF */
    .print-content .MuiChip-root {
      height: 20px !important;
      border-radius: 10px !important;
      font-size: 8px !important;
      padding: 0 6px !important;
      display: inline-flex !important;
      align-items: center !important;
    }

    .print-content .MuiChip-colorSuccess {
      background-color: #e8f5e8 !important;
      color: #2e7d32 !important;
      border: 1px solid #4caf50 !important;
    }

    .print-content .MuiChip-colorError {
      background-color: #ffebee !important;
      color: #c62828 !important;
      border: 1px solid #f44336 !important;
    }

    .print-content .MuiChip-colorInfo {
      background-color: #e3f2fd !important;
      color: #1565c0 !important;
      border: 1px solid #2196f3 !important;
    }

    .print-content .MuiChip-outlined {
      background-color: transparent !important;
      border: 1px solid #d32f2f !important;
      color: #d32f2f !important;
    }

    /* Preserve hierarchy colors - exact values */
    .print-content tr[style*="rgba(25, 118, 210, 0.08)"] td {
      background-color: rgba(25, 118, 210, 0.08) !important;
    }

    .print-content tr[style*="rgba(156, 39, 176, 0.08)"] td {
      background-color: rgba(156, 39, 176, 0.08) !important;
    }

    .print-content tr[style*="rgba(2, 136, 209, 0.08)"] td {
      background-color: rgba(2, 136, 209, 0.08) !important;
    }

    .print-content tr[style*="rgba(56, 142, 60, 0.08)"] td {
      background-color: rgba(56, 142, 60, 0.08) !important;
    }

    .print-content tr[style*="rgba(245, 124, 0, 0.08)"] td {
      background-color: rgba(245, 124, 0, 0.08) !important;
    }

    .print-content tr[style*="rgba(211, 47, 47, 0.08)"] td {
      background-color: rgba(211, 47, 47, 0.08) !important;
    }

    /* Preserve icons - smaller size for PDF */
    .print-content .MuiSvgIcon-root {
      display: inline-block !important;
      width: 12px !important;
      height: 12px !important;
    }

    /* Preserve typography - smaller fonts */
    .print-content .MuiTypography-h6 {
      font-size: 14px !important;
      font-weight: 500 !important;
      margin-bottom: 12px !important;
    }

    .print-content .MuiTypography-body1 {
      font-size: 9px !important;
    }

    .print-content .MuiTypography-body2 {
      font-size: 8px !important;
    }

    /* Preserve summary statistics */
    .print-content .MuiBox-root[style*="background"] {
      background-color: #f5f5f5 !important;
      border-radius: 6px !important;
      padding: 16px !important;
      margin-top: 20px !important;
    }

    /* Ensure all content fits without transforms */
    .print-content * {
      max-width: none !important;
      overflow: visible !important;
    }

    /* Page breaks */
    .print-content {
      page-break-inside: auto;
    }

    .print-content table {
      page-break-inside: auto;
    }

    .print-content tr {
      page-break-inside: avoid;
    }
  }
`

const ActionsBar = styled(Box)(({ theme }) => ({
  display: 'flex',
  // gap: theme.spacing(1),
  // marginBottom: theme.spacing(2),
  height: '48px',
  alignItems: 'center',
  justifyContent: 'flex-end',
  paddingLeft: theme.spacing(6),
  paddingRight: theme.spacing(6)
}))

const StyledActionButton = styled(Button)(({ theme }) => ({
  height: '48px',
  padding: theme.spacing(0, 3),
  fontSize: '0.875rem',
  fontWeight: 500,
  minWidth: '140px',
}))

const ProjectStatusReport = () => {
  const { projectStatusTasks, loading, error, getProjectStatusReport } = useReportStore()
  const { selectedProject } = useProjectStore()
  const { t, i18n } = useTranslation()

  const handlePrint = () => {
    const styleElement = document.createElement('style')
    styleElement.innerHTML = PrintStyles
    document.head.appendChild(styleElement)
    window.print()
    setTimeout(() => {
      document.head.removeChild(styleElement)
    }, 1000)
  }

  // Data is loaded by the main reports page when tab is clicked

  if (!selectedProject) {
    return (
      <Alert severity="warning" sx={{ mb: 3 }}>
        {t('Please Select Project')}
      </Alert>
    )
  }

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="300px">
        <CircularProgress />
      </Box>
    )
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 3 }}>
        {error}
      </Alert>
    )
  }

  const getStatusChip = (status: 'on-track' | 'delayed' | 'completed') => {
    const statusConfig = {
      'on-track': { label: t('On Track'), color: 'success' as const },
      'delayed': { label: t('Delayed'), color: 'error' as const },
      'completed': { label: t('Completed'), color: 'info' as const }
    }

    const config = statusConfig[status] || { label: t('Not Specified'), color: 'default' as const }

    return <Chip label={config.label} color={config.color} size="small" />
  }

  const getProgressColor = (planned: number, actual: number) => {
    if (actual >= planned) return 'success'
    if (actual >= planned * 0.8) return 'warning'
    return 'error'
  }

  const formatPercentage = (value: number) => {
    return `${Number(value || 0).toFixed(1)}%`
  }

  const formatCurrency = (value: number) => {
    const locale = i18n.language === 'ar' ? 'ar-SA' : 'en-SA'
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'SAR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value || 0)
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return '-'
    try {
      const date = new Date(dateString)
      const locale = i18n.language === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB'
      return new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        calendar: 'gregory'
      }).format(date)
    } catch {
      return '-'
    }
  }

  const formatDuration = (minutes: number) => {
    if (!minutes) return '-'
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 8)
    if (days > 0) {
      return `${days} ${t('Day')}`
    } else if (hours > 0) {
      return `${hours} ${t('Hour')}`
    }
    return `${minutes} ${t('Minute')}`
  }

  const getTaskIcon = (task: any) => {
    if (task.percent_complete >= 100) {
      return <CheckCircleIcon color="success" fontSize="small" />
    } else if (task.critical) {
      return <WarningIcon color="error" fontSize="small" />
    }
    return <ScheduleIcon color="action" fontSize="small" />
  }

  const getHierarchyLevel = (outlineNumber: string) => {
    if (!outlineNumber) return 0
    return outlineNumber.split('.').length - 1
  }

  const getHierarchyColors = (level: number, summary: boolean) => {
    const colors = [
      { bg: 'rgba(25, 118, 210, 0.08)', text: 'primary.main', border: 'primary.main' }, // Level 0 - Light Blue
      { bg: 'rgba(156, 39, 176, 0.08)', text: 'secondary.main', border: 'secondary.main' }, // Level 1 - Light Purple
      { bg: 'rgba(2, 136, 209, 0.08)', text: 'info.main', border: 'info.main' }, // Level 2 - Light Cyan
      { bg: 'rgba(56, 142, 60, 0.08)', text: 'success.main', border: 'success.main' }, // Level 3 - Light Green
      { bg: 'rgba(245, 124, 0, 0.08)', text: 'warning.main', border: 'warning.main' }, // Level 4 - Light Orange
      { bg: 'rgba(211, 47, 47, 0.08)', text: 'error.main', border: 'error.main' } // Level 5+ - Light Red
    ]

    if (!summary) {
      return { bg: 'inherit', text: 'inherit', borderLeft: 'none' }
    }

    const colorIndex = Math.min(level, colors.length - 1)
    const color = colors[colorIndex]

    return {
      bg: color.bg,
      text: color.text,
      borderLeft: `3px solid ${color.border}`
    }
  }

  if (!projectStatusTasks || projectStatusTasks.length === 0) {
    return (
      <Box>
        <Typography variant="h5" sx={{ mb: 3 }}>
          {t('Project Status Report')}
        </Typography>
        <Alert severity="info">
          {t('No tasks available in the report')}
        </Alert>
      </Box>
    )
  }

  return (
    <Box>
      <ActionsBar className='no-print'>
        <Stack direction='row' spacing={1}>
          <StyledActionButton variant='contained' startIcon={<PrintIcon />} onClick={handlePrint}>
            {t('Print Report')}
          </StyledActionButton>
        </Stack>
      </ActionsBar>

      <div className='print-content'>
        <Card>
        <CardContent>
          <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 'bold' }}>{t('Task / Phase')}</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>{t('Start Date')}</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>{t('End Date')}</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>{t('Progress Percentage')}</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>{t('Baseline Cost')}</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>{t('Actual Cost')}</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>{t('Status')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {projectStatusTasks.map((task, index) => (
                  <TableRow
                    key={task._id}
                    sx={{
                      '&:hover': { bgcolor: 'action.hover' },
                      bgcolor: task.summary ? getHierarchyColors(getHierarchyLevel(task.outline_number), task.summary).bg : 'inherit',
                      borderLeft: getHierarchyColors(getHierarchyLevel(task.outline_number), task.summary).borderLeft
                    }}
                  >
                    <TableCell
                      sx={{
                        bgcolor: task.summary ? getHierarchyColors(getHierarchyLevel(task.outline_number), task.summary).bg : 'inherit'
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1,
                          ml: task.summary ? 0 : getHierarchyLevel(task.outline_number) * 2
                        }}
                      >
                        {getTaskIcon(task)}
                        <Box>
                          <Typography
                            variant="body1"
                            fontWeight={task.summary ? 600 : 500}
                            sx={{
                              fontSize: task.summary ? '0.95rem' : '0.875rem',
                              color: task.summary ? getHierarchyColors(getHierarchyLevel(task.outline_number), task.summary).text : 'inherit'
                            }}
                          >
                            {task.name || `${t('Task')} ${index + 1}`}
                          </Typography>
                          {task.critical && (
                            <Chip
                              label={t('Critical')}
                              size="small"
                              color="error"
                              variant="outlined"
                              sx={{ mt: 0.5, height: 20, fontSize: '0.7rem' }}
                            />
                          )}
                        </Box>
                      </Box>
                    </TableCell>


                    <TableCell
                      align="center"
                      sx={{
                        bgcolor: task.summary ? getHierarchyColors(getHierarchyLevel(task.outline_number), task.summary).bg : 'inherit'
                      }}
                    >
                      <Typography
                        variant="body2"
                        color={task.summary ? getHierarchyColors(getHierarchyLevel(task.outline_number), task.summary).text : 'text.secondary'}
                      >
                        {formatDate(task.scheduled_start)}
                      </Typography>
                    </TableCell>

                    <TableCell
                      align="center"
                      sx={{
                        bgcolor: task.summary ? getHierarchyColors(getHierarchyLevel(task.outline_number), task.summary).bg : 'inherit'
                      }}
                    >
                      <Typography
                        variant="body2"
                        color={task.summary ? getHierarchyColors(getHierarchyLevel(task.outline_number), task.summary).text : 'text.secondary'}
                      >
                        {formatDate(task.scheduled_finish)}
                      </Typography>
                    </TableCell>

                    <TableCell
                      align="center"
                      sx={{
                        bgcolor: task.summary ? getHierarchyColors(getHierarchyLevel(task.outline_number), task.summary).bg : 'inherit'
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                        <LinearProgress
                          variant="determinate"
                          value={Math.min(task.percent_complete, 100)}
                          color={task.percent_complete >= 100 ? 'success' : task.critical && task.percent_complete < 80 ? 'error' : 'primary'}
                          sx={{ width: 60, height: 6, borderRadius: 3 }}
                        />
                        <Typography
                          variant="body2"
                          fontWeight={500}
                          color={
                            task.summary
                              ? getHierarchyColors(getHierarchyLevel(task.outline_number), task.summary).text
                              : task.percent_complete >= 100
                                ? 'success.main'
                                : task.critical && task.percent_complete < 80
                                  ? 'error.main'
                                  : 'inherit'
                          }
                        >
                          {formatPercentage(task.percent_complete)}
                        </Typography>
                      </Box>
                    </TableCell>

                    <TableCell
                      align="center"
                      sx={{
                        bgcolor: task.summary ? getHierarchyColors(getHierarchyLevel(task.outline_number), task.summary).bg : 'inherit'
                      }}
                    >
                      <Typography
                        variant="body2"
                        color={task.summary ? getHierarchyColors(getHierarchyLevel(task.outline_number), task.summary).text : 'text.secondary'}
                      >
                        {formatCurrency(task.baseline_cost)}
                      </Typography>
                    </TableCell>

                    <TableCell
                      align="center"
                      sx={{
                        bgcolor: task.summary ? getHierarchyColors(getHierarchyLevel(task.outline_number), task.summary).bg : 'inherit'
                      }}
                    >
                      <Typography
                        variant="body2"
                        color={
                          task.summary
                            ? getHierarchyColors(getHierarchyLevel(task.outline_number), task.summary).text
                            : task.actual_cost > task.baseline_cost
                              ? 'error.main'
                              : 'success.main'
                        }
                        fontWeight={500}
                      >
                        {formatCurrency(task.actual_cost)}
                      </Typography>
                    </TableCell>

                    <TableCell
                      align="center"
                      sx={{
                        bgcolor: task.summary ? getHierarchyColors(getHierarchyLevel(task.outline_number), task.summary).bg : 'inherit'
                      }}
                    >
                      {task.status && getStatusChip(task.status)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          {/* Summary Statistics */}
          <Box sx={{ mt: 4, p: 3, bgcolor: 'grey.50', borderRadius: 2 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              {t('Status Summary')}
            </Typography>

            <Box sx={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              <Box>
                <Typography variant="body2" color="text.secondary">
                  {t('Total Tasks')}
                </Typography>
                <Typography variant="h6" color="primary">
                  {projectStatusTasks.length}
                </Typography>
              </Box>

              <Box>
                <Typography variant="body2" color="text.secondary">
                  {t('Critical Tasks')}
                </Typography>
                <Typography variant="h6" color="error.main">
                  {projectStatusTasks.filter(task => task.critical).length}
                </Typography>
              </Box>

              <Box>
                <Typography variant="body2" color="text.secondary">
                  {t('Tasks On Track')}
                </Typography>
                <Typography variant="h6" color="success.main">
                  {projectStatusTasks.filter(task => task.status === 'on-track').length}
                </Typography>
              </Box>

              <Box>
                <Typography variant="body2" color="text.secondary">
                  {t('Delayed Tasks')}
                </Typography>
                <Typography variant="h6" color="error.main">
                  {projectStatusTasks.filter(task => task.status === 'delayed').length}
                </Typography>
              </Box>

              <Box>
                <Typography variant="body2" color="text.secondary">
                  {t('Completed Tasks')}
                </Typography>
                <Typography variant="h6" color="info.main">
                  {projectStatusTasks.filter(task => task.status === 'completed').length}
                </Typography>
              </Box>

              <Box>
                <Typography variant="body2" color="text.secondary">
                  {t('Total Baseline Cost')}
                </Typography>
                <Typography variant="h6" color="primary">
                  {formatCurrency(projectStatusTasks.reduce((sum, task) => sum + (task.baseline_cost || 0), 0))}
                </Typography>
              </Box>

              <Box>
                <Typography variant="body2" color="text.secondary">
                  {t('Total Actual Cost')}
                </Typography>
                <Typography variant="h6" color="secondary">
                  {formatCurrency(projectStatusTasks.reduce((sum, task) => sum + (task.actual_cost || 0), 0))}
                </Typography>
              </Box>
            </Box>
          </Box>
        </CardContent>
      </Card>
      </div>
    </Box>
  )
}

export default ProjectStatusReport

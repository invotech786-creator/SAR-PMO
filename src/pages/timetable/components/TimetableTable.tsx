import { useMemo, useState } from 'react'
import { Box, Typography, LinearProgress, Chip, Tooltip } from '@mui/material'
import { DataGrid, GridColDef, GridRenderCellParams, getGridStringOperators } from '@mui/x-data-grid'
import { useTranslation } from 'react-i18next'
import { ITimetable, ITimetableFilter, ITask } from 'src/types'

interface TimetableTableProps {
  timetable: ITimetable
  filter: ITimetableFilter
  hiddenColumns?: string[]
  onColumnVisibilityChange?: (model: any) => void
}

const TimetableTable = ({ timetable, filter, hiddenColumns = [], onColumnVisibilityChange }: TimetableTableProps) => {
  const { t } = useTranslation()
  const [pageSize, setPageSize] = useState(25)

  const formatDate = (date: Date | string | undefined) => {
    if (!date) return 'N/A'
    try {
      return new Date(date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    } catch {
      return 'N/A'
    }
  }

  const formatCurrency = (amount: number | undefined) => {
    if (!amount && amount !== 0) return 'N/A'
    return new Intl.NumberFormat('ar-SA', {
      style: 'currency',
      currency: 'SAR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount)
  }

  const formatDuration = (duration: number | undefined) => {
    if (!duration && duration !== 0) return t('N/A')
    return `${duration} ${duration !== 1 ? t('days') : t('day')}`
  }

  const getProgressColor = (progress: number | undefined) => {
    if (!progress && progress !== 0) return 'primary'
    if (progress >= 100) return 'success'
    if (progress >= 75) return 'info'
    if (progress >= 50) return 'warning'
    return 'error'
  }

  const renderProgressBar = (params: GridRenderCellParams) => {
    const progress = params.value as number | undefined
    if (!progress && progress !== 0) return <Typography variant='body2'>{t('N/A')}</Typography>

    return (
      <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
        <Box sx={{ width: '100%', mr: 1 }}>
          <LinearProgress
            variant='determinate'
            value={progress}
            color={getProgressColor(progress)}
            sx={{ height: 6, borderRadius: 3 }}
          />
        </Box>
        <Typography variant='body2' sx={{ minWidth: 50, textAlign: 'right' }}>
          {progress.toFixed(1)}%
        </Typography>
      </Box>
    )
  }

  const renderTaskName = (params: GridRenderCellParams) => {
    const task = params.row as ITask
    const isParent = task.summary
    const isCritical = task.critical

    return (
      <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
        <Box sx={{ mr: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
          {/* Indentation based on outline level */}
          {task.outline_number && (
            <Box
              sx={{
                width: (task.outline_number.split('.').length - 1) * 20,
                height: 1
              }}
            />
          )}

          {isParent && (
            <Chip
              size='small'
              label={t('Project')}
              color='primary'
              variant='outlined'
              sx={{ fontSize: '0.75rem', height: 20 }}
            />
          )}

          {isCritical && (
            <Tooltip title={t('Critical Path')}>
              <Chip
                size='small'
                label={t('Critical')}
                color='error'
                variant='filled'
                sx={{ fontSize: '0.75rem', height: 20 }}
              />
            </Tooltip>
          )}
        </Box>

        <Typography
          variant={isParent ? 'subtitle2' : 'body2'}
          sx={{
            fontWeight: isParent ? 600 : 400,
            color: isCritical ? 'error.main' : 'text.primary'
          }}
        >
          {task.name}
        </Typography>
      </Box>
    )
  }

  const filteredTasks = useMemo(() => {
    let filtered = timetable.tasks || []

    // Apply filters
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

    return filtered
  }, [timetable.tasks, filter])

  const columns: GridColDef[] = [
    {
      field: 'name',
      headerName: t('Task Name'),
      flex: 1,
      minWidth: 250,
      filterable: true,
      filterOperators: getGridStringOperators().filter(operator => operator.value !== 'isAnyOf'),
      renderCell: renderTaskName
    },
    {
      field: 'start',
      headerName: t('Start Date'),
      width: 120,
      renderCell: params => <Typography variant='body2'>{formatDate(params.value)}</Typography>
    },
    {
      field: 'finish',
      headerName: t('End Date'),
      width: 120,
      renderCell: params => <Typography variant='body2'>{formatDate(params.value)}</Typography>
    },
    {
      field: 'duration',
      headerName: t('Duration'),
      width: 100,
      renderCell: params => <Typography variant='body2'>{formatDuration(params.value)}</Typography>
    },
    {
      field: 'baseline_duration',
      headerName: t('Planned'),
      width: 100,
      renderCell: params => <Typography variant='body2'>{formatDuration(params.value)}</Typography>
    },
    {
      field: 'percent_complete',
      headerName: t('Progress'),
      width: 150,
      renderCell: renderProgressBar
    },
    {
      field: 'cost',
      headerName: t('Cost'),
      width: 130,
      renderCell: params => <Typography variant='body2'>{formatCurrency(params.value)}</Typography>
    },
    {
      field: 'wbs',
      headerName: t('WBS'),
      width: 140,
      filterable: true,
      filterOperators: getGridStringOperators().filter(operator => operator.value !== 'isAnyOf'),
      renderCell: params => (
        <Typography
          variant='body2'
          sx={{
            fontFamily: 'monospace',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            width: '100%'
          }}
        >
          {params.value || t('N/A')}
        </Typography>
      )
    }
  ]

  return (
    <Box sx={{ height: 600, width: '100%' }}>
      <DataGrid
        rows={filteredTasks}
        columns={columns}
        pageSize={pageSize}
        onPageSizeChange={newPageSize => setPageSize(newPageSize)}
        rowsPerPageOptions={[25, 50, 100]}
        disableSelectionOnClick
        getRowId={row => row.unique_id}
        getRowHeight={() => 'auto'}
        localeText={{ 
          noRowsLabel: t('No Tasks Found'),
          columnMenuUnsort: t('columnMenuUnsort'),
          columnMenuSortAsc: t('columnMenuSortAsc'),
          columnMenuSortDesc: t('columnMenuSortDesc'),
          columnMenuFilter: t('columnMenuFilter'),
          columnMenuHideColumn: t('columnMenuHideColumn'),
          columnMenuShowColumns: t('columnMenuShowColumns'),
          toolbarColumns: t('toolbarColumns'),
          toolbarFilters: t('toolbarFilters'),
          toolbarDensity: t('toolbarDensity'),
          toolbarExport: t('toolbarExport'),
          filterPanelColumns: t('filterPanelColumns'),
          filterPanelOperator: t('filterPanelOperator'),
          filterPanelOperators: t('filterPanelOperators'),
          filterPanelValue: t('filterPanelValue'),
          filterPanelAddFilter: t('filterPanelAddFilter'),
          filterPanelDeleteIconLabel: t('filterPanelDeleteIconLabel'),
          filterPanelInputLabel: t('filterPanelInputLabel'),
          filterPanelInputPlaceholder: t('filterPanelInputPlaceholder'),
          filterOperatorContains: t('filterOperatorContains'),
          filterOperatorEquals: t('filterOperatorEquals'),
          filterOperatorStartsWith: t('filterOperatorStartsWith'),
          filterOperatorEndsWith: t('filterOperatorEndsWith'),
          filterOperatorIs: t('filterOperatorIs'),
          filterOperatorNot: t('filterOperatorNot'),
          filterOperatorAfter: t('filterOperatorAfter'),
          filterOperatorOnOrAfter: t('filterOperatorOnOrAfter'),
          filterOperatorBefore: t('filterOperatorBefore'),
          filterOperatorOnOrBefore: t('filterOperatorOnOrBefore'),
          filterOperatorIsEmpty: t('filterOperatorIsEmpty'),
          filterOperatorIsNotEmpty: t('filterOperatorIsNotEmpty'),
          filterOperatorIsAnyOf: t('filterOperatorIsAnyOf'),
          columnsPanelShowAllButton: t('columnsPanelShowAllButton'),
          columnsPanelHideAllButton: t('columnsPanelHideAllButton'),
          columnsPanelTextFieldLabel: t('columnsPanelTextFieldLabel'),
          columnsPanelTextFieldPlaceholder: t('columnsPanelTextFieldPlaceholder'),
          checkboxSelectionHeaderName: t('checkboxSelectionHeaderName'),
          checkboxSelectionSelectAllRows: t('checkboxSelectionSelectAllRows'),
          checkboxSelectionUnselectAllRows: t('checkboxSelectionUnselectAllRows'),
          MuiTablePagination: {
            labelRowsPerPage: t('Rows per page:'),
            labelDisplayedRows: ({ from, to, count }) => `${from}-${to} ${t('of')} ${count !== -1 ? count : `${t('more than')} ${to}`}`
          }
        }}
        columnVisibilityModel={hiddenColumns.reduce((acc, col) => ({ ...acc, [col]: false }), {})}
        onColumnVisibilityModelChange={onColumnVisibilityChange}
        sx={{
          '& .MuiDataGrid-cell': {
            py: 1
          },
          '& .MuiDataGrid-row': {
            '&:hover': {
              backgroundColor: 'action.hover'
            }
          }
        }}
        components={{
          NoRowsOverlay: () => (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100%'
              }}
            >
              <Typography variant='h6' sx={{ mb: 1 }}>
                {t('No Tasks Found')}
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                {Object.keys(filter).length > 0
                  ? t('Try adjusting your filters')
                  : t('No tasks available in the current timetable')}
              </Typography>
            </Box>
          )
        }}
      />
    </Box>
  )
}

export default TimetableTable

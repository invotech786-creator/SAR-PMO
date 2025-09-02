import { useState, useEffect } from 'react'
import {
  Box,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Typography,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  TextField,
  DialogActions,
  Grid,
  InputAdornment
} from '@mui/material'
import Icon from 'src/@core/components/icon'
import { useTranslation } from 'react-i18next'
import { useTimetableStore } from 'src/store'
import useAuthStore from 'src/store/useAuthStore'

const TimetableToolbar = () => {
  const { t } = useTranslation()
  const { hasPermission } = useAuthStore()
  const [filterMenuAnchor, setFilterMenuAnchor] = useState<null | HTMLElement>(null)
  const [optionsMenuAnchor, setOptionsMenuAnchor] = useState<null | HTMLElement>(null)
  const [exportMenuAnchor, setExportMenuAnchor] = useState<null | HTMLElement>(null)
  const [showFilterDialog, setShowFilterDialog] = useState(false)
  const [localFilter, setLocalFilter] = useState<any>({})

  const {
    filter,
    viewOptions,
    setFilter,
    resetFilter,
    toggleCriticalPath,
    toggleBaseline,
    toggleOverlay,
    zoomIn,
    zoomOut,
    collapseAll,
    expandAll,
    exportToExcel,
    exportTimetable,
    exportLoading
  } = useTimetableStore()

  // Permission checks
  const canExportTimetable = hasPermission('timetable-management', 'export')

  useEffect(() => {
    if (showFilterDialog) {
      setLocalFilter({ ...filter })
    }
  }, [showFilterDialog, filter])

  const handleFilterClick = (event: React.MouseEvent<HTMLElement>) => {
    setFilterMenuAnchor(event.currentTarget)
  }

  const handleOptionsClick = (event: React.MouseEvent<HTMLElement>) => {
    setOptionsMenuAnchor(event.currentTarget)
  }

  const handleExportClick = (event: React.MouseEvent<HTMLElement>) => {
    setExportMenuAnchor(event.currentTarget)
  }

  const handleCloseMenus = () => {
    setFilterMenuAnchor(null)
    setOptionsMenuAnchor(null)
    setExportMenuAnchor(null)
  }

  const handleFilterChange = (field: string, value: any) => {
    // Validate numeric fields to prevent negative values
    if (
      [
        'duration_from',
        'duration_to',
        'planned_from',
        'planned_to',
        'actual_from',
        'actual_to',
        'cost_from',
        'cost_to'
      ].includes(field)
    ) {
      const numValue = value === '' ? undefined :
        (['cost_from', 'cost_to'].includes(field) ? parseFloat(value) : parseInt(value))
      const validValue = numValue !== undefined && numValue < 0 ? 0 : numValue
      setLocalFilter({ ...localFilter, [field]: validValue })
    } else {
      setLocalFilter({ ...localFilter, [field]: value })
    }
  }

  const handleResetFilter = () => {
    setLocalFilter({})
    resetFilter()
    setShowFilterDialog(false)
  }

  const handleApplyFilter = () => {
    setFilter(localFilter)
    setShowFilterDialog(false)
  }

  const handleFullScreen = () => {
    const ganttContainer = document.getElementById('project_gantt')
    if (!ganttContainer) return

    if (!document.fullscreenElement) {
      ganttContainer.requestFullscreen().catch(err => {
        console.error('Error attempting to enable full-screen mode:', err.message)
      })
    } else {
      document.exitFullscreen()
    }
  }

  const handleExportFormat = async (format: string) => {
    try {
      await exportTimetable(format)
      handleCloseMenus()
    } catch (error) {
      console.error('Export error:', error)
      handleCloseMenus()
    }
  }

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          p: 2,
          borderBottom: '1px solid',
          borderColor: 'divider'
        }}
      >
        {/* Left side controls */}
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <Button onClick={collapseAll} size='small' variant='text' sx={{ minWidth: 'auto' }}>
            {t('Collapse All')}
          </Button>
          <Button onClick={expandAll} size='small' variant='text' sx={{ minWidth: 'auto' }}>
            {t('Expand All')}
          </Button>

          <Divider orientation='vertical' flexItem sx={{ mx: 1 }} />

          <Button startIcon={<Icon icon='tabler:filter' />} onClick={handleFilterClick} size='small'>
            {t('Filter')}
          </Button>

          {canExportTimetable && (
            <Button startIcon={<Icon icon='tabler:download' />} onClick={handleExportClick} size='small'>
              {t('Export')}
            </Button>
          )}

          <Button startIcon={<Icon icon='tabler:settings' />} onClick={handleOptionsClick} size='small'>
            {t('Options')}
          </Button>
        </Box>

        {/* Right side controls */}
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <IconButton onClick={zoomOut} title={t('Zoom Out')}>
            <Icon icon='tabler:zoom-out' />
          </IconButton>
          <Typography variant='body2' sx={{ minWidth: '60px', textAlign: 'center' }}>
            {viewOptions.zoomLevel}%
          </Typography>
          <IconButton onClick={zoomIn} title={t('Zoom In')}>
            <Icon icon='tabler:zoom-in' />
          </IconButton>

          <Divider orientation='vertical' flexItem sx={{ mx: 1 }} />

          <IconButton onClick={handleFullScreen} title={t('Full Screen')}>
            <Icon icon='tabler:arrows-maximize' />
          </IconButton>
        </Box>
      </Box>

      {/* Filter Menu */}
      <Menu anchorEl={filterMenuAnchor} open={Boolean(filterMenuAnchor)} onClose={handleCloseMenus}>
        <MenuItem
          onClick={() => {
            setShowFilterDialog(true)
            handleCloseMenus()
          }}
        >
          <Icon icon='tabler:filter' fontSize={20} style={{ marginRight: 8 }} />
          {t('Advanced Filter')}
        </MenuItem>
        <MenuItem
          onClick={() => {
            resetFilter()
            handleCloseMenus()
          }}
        >
          <Icon icon='tabler:filter-off' fontSize={20} style={{ marginRight: 8 }} />
          {t('Reset Filter')}
        </MenuItem>
      </Menu>

      {/* Export Menu */}
      {canExportTimetable && (
        <Menu anchorEl={exportMenuAnchor} open={Boolean(exportMenuAnchor)} onClose={handleCloseMenus}>
        <MenuItem
          onClick={() => handleExportFormat('xlsx')}
          disabled={exportLoading}
        >
          <Icon icon='tabler:file-spreadsheet' fontSize={20} style={{ marginRight: 8 }} />
          {t('Export as XLSX')}
        </MenuItem>
        <MenuItem
          onClick={() => handleExportFormat('xls')}
          disabled={exportLoading}
        >
          <Icon icon='tabler:file-excel' fontSize={20} style={{ marginRight: 8 }} />
          {t('Export as XLS')}
        </MenuItem>
        <MenuItem
          onClick={() => handleExportFormat('csv')}
          disabled={exportLoading}
        >
          <Icon icon='tabler:file-text' fontSize={20} style={{ marginRight: 8 }} />
          {t('Export as CSV')}
        </MenuItem>
        <MenuItem
          onClick={() => handleExportFormat('xml')}
          disabled={exportLoading}
        >
          <Icon icon='tabler:file-code' fontSize={20} style={{ marginRight: 8 }} />
          {t('Export as XML')}
        </MenuItem>
        <MenuItem
          onClick={() => handleExportFormat('mpx')}
          disabled={exportLoading}
        >
          <Icon icon='tabler:file-type-xml' fontSize={20} style={{ marginRight: 8 }} />
          {t('Export as MPX')}
        </MenuItem>
        <MenuItem
          onClick={() => handleExportFormat('xer')}
          disabled={exportLoading}
        >
          <Icon icon='tabler:file-database' fontSize={20} style={{ marginRight: 8 }} />
          {t('Export as XER (Primavera)')}
        </MenuItem>
        </Menu>
      )}

      {/* Options Menu */}
      <Menu anchorEl={optionsMenuAnchor} open={Boolean(optionsMenuAnchor)} onClose={handleCloseMenus}>
        <MenuItem
          onClick={() => {
            toggleCriticalPath()
            handleCloseMenus()
          }}
        >
          <Icon
            icon={viewOptions.showCriticalPath ? 'tabler:eye-off' : 'tabler:eye'}
            fontSize={20}
            style={{ marginRight: 8 }}
          />
          {viewOptions.showCriticalPath ? t('Hide') : t('Show')} {t('Critical Path')}
        </MenuItem>
        <MenuItem
          onClick={() => {
            toggleBaseline()
            handleCloseMenus()
          }}
        >
          <Icon
            icon={viewOptions.showBaseline ? 'tabler:eye-off' : 'tabler:eye'}
            fontSize={20}
            style={{ marginRight: 8 }}
          />
          {viewOptions.showBaseline ? t('Hide') : t('Show')} {t('Baseline')}
        </MenuItem>
        <MenuItem
          onClick={() => {
            toggleOverlay()
            handleCloseMenus()
          }}
        >
          <Icon
            icon={viewOptions.showOverlay ? 'tabler:eye-off' : 'tabler:eye'}
            fontSize={20}
            style={{ marginRight: 8 }}
          />
          {viewOptions.showOverlay ? t('Hide') : t('Show')} {t('S-Curve Overlay')}
        </MenuItem>
      </Menu>

      {/* Filter Dialog */}
      <Dialog open={showFilterDialog} onClose={() => setShowFilterDialog(false)} maxWidth='md' fullWidth>
        <DialogTitle>{t('Filter Tasks')}</DialogTitle>
        <DialogContent>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label={t('Task Name')}
                value={localFilter.name || ''}
                onChange={e => handleFilterChange('name', e.target.value)}
              />
            </Grid>

            <Grid item xs={6}>
              <TextField
                fullWidth
                label={t('Duration From')}
                type='number'
                value={localFilter.duration_from || ''}
                onChange={e => handleFilterChange('duration_from', e.target.value)}
                inputProps={{ min: 0 }}
                InputProps={{
                  endAdornment: <InputAdornment position='end'>{t('days')}</InputAdornment>
                }}
              />
            </Grid>

            <Grid item xs={6}>
              <TextField
                fullWidth
                label={t('Duration To')}
                type='number'
                value={localFilter.duration_to || ''}
                onChange={e => handleFilterChange('duration_to', e.target.value)}
                inputProps={{ min: 0 }}
                InputProps={{
                  endAdornment: <InputAdornment position='end'>{t('days')}</InputAdornment>
                }}
              />
            </Grid>

            <Grid item xs={6}>
              <TextField
                fullWidth
                label={t('Planned Progress From')}
                type='number'
                value={localFilter.planned_from || ''}
                onChange={e => handleFilterChange('planned_from', e.target.value)}
                inputProps={{ min: 0, max: 100 }}
                InputProps={{
                  endAdornment: <InputAdornment position='end'>%</InputAdornment>
                }}
              />
            </Grid>

            <Grid item xs={6}>
              <TextField
                fullWidth
                label={t('Planned Progress To')}
                type='number'
                value={localFilter.planned_to || ''}
                onChange={e => handleFilterChange('planned_to', e.target.value)}
                inputProps={{ min: 0, max: 100 }}
                InputProps={{
                  endAdornment: <InputAdornment position='end'>%</InputAdornment>
                }}
              />
            </Grid>

            <Grid item xs={6}>
              <TextField
                fullWidth
                label={t('Actual Progress From')}
                type='number'
                value={localFilter.actual_from || ''}
                onChange={e => handleFilterChange('actual_from', e.target.value)}
                inputProps={{ min: 0, max: 100 }}
                InputProps={{
                  endAdornment: <InputAdornment position='end'>%</InputAdornment>
                }}
              />
            </Grid>

            <Grid item xs={6}>
              <TextField
                fullWidth
                label={t('Actual Progress To')}
                type='number'
                value={localFilter.actual_to || ''}
                onChange={e => handleFilterChange('actual_to', e.target.value)}
                inputProps={{ min: 0, max: 100 }}
                InputProps={{
                  endAdornment: <InputAdornment position='end'>%</InputAdornment>
                }}
              />
            </Grid>

            <Grid item xs={6}>
              <TextField
                fullWidth
                label={t('Cost From')}
                type='number'
                value={localFilter.cost_from || ''}
                onChange={e => handleFilterChange('cost_from', e.target.value)}
                inputProps={{ min: 0 }}
                InputProps={{
                  startAdornment: <InputAdornment position='start'>SAR</InputAdornment>
                }}
              />
            </Grid>

            <Grid item xs={6}>
              <TextField
                fullWidth
                label={t('Cost To')}
                type='number'
                value={localFilter.cost_to || ''}
                onChange={e => handleFilterChange('cost_to', e.target.value)}
                inputProps={{ min: 0 }}
                InputProps={{
                  startAdornment: <InputAdornment position='start'>SAR</InputAdornment>
                }}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleResetFilter}>{t('Reset')}</Button>
          <Button onClick={() => setShowFilterDialog(false)}>{t('Cancel')}</Button>
          <Button variant='contained' onClick={handleApplyFilter}>
            {t('Apply Filter')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

export default TimetableToolbar

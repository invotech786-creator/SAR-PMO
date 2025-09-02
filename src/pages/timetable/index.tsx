import { useState, useEffect } from 'react'
import {
  Card,
  Typography,
  Box,
  Grid,
  IconButton,
  Menu,
  MenuItem,
  Button,
  Tabs,
  Tab,
  Divider,
  Tooltip,
  Alert
} from '@mui/material'
import FallbackSpinner from 'src/@core/components/spinner'
import Icon from 'src/@core/components/icon'
import { useTranslation } from 'react-i18next'
import { useTimetableStore, useProjectStore } from 'src/store'
import useAuthStore from 'src/store/useAuthStore'

// Import components (will be created next)
import TimetableToolbar from './components/TimetableToolbar'
import TimetableGantt from './components/TimetableGantt'
import TimetableTable from './components/TimetableTable'
import TimetableUpload from './components/TimetableUpload'
import TimetableHistory from './components/TimetableHistory'

interface TabPanelProps {
  children?: React.ReactNode
  index: number
  value: number
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props

  return (
    <div
      role='tabpanel'
      hidden={value !== index}
      id={`timetable-tabpanel-${index}`}
      aria-labelledby={`timetable-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  )
}

const Timetables = () => {
  const { t } = useTranslation()
  const { hasPermission } = useAuthStore()
  const [tabValue, setTabValue] = useState(0)
  const [showUploadDialog, setShowUploadDialog] = useState(false)
  const [showHistoryDialog, setShowHistoryDialog] = useState(false)
  const [hiddenColumns, setHiddenColumns] = useState<string[]>([])

  const {
    timetable,
    loading,
    uploadLoading,
    exportLoading,
    filter,
    viewOptions,
    getTimetable,
    exportToExcel,
    getTimetableHistory
  } = useTimetableStore()

  const { selectedProject } = useProjectStore()

  // Permission checks
  const canViewTimetable = hasPermission('timetable-management', 'view')
  const canImportTimetable = hasPermission('timetable-management', 'import')
  const canExportTimetable = hasPermission('timetable-management', 'export')
  const canViewHistory = hasPermission('timetable-management', 'history')

  useEffect(() => {
    if (selectedProject?._id) {
      const headers = { 'x-project-id': selectedProject._id }
      getTimetable(headers)
    }
  }, [selectedProject, getTimetable])

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'pfc-selected-project' && e.newValue) {
        try {
          const parsedData = JSON.parse(e.newValue)
          if (parsedData?.state?.selectedProject?._id) {
            const headers = { 'x-project-id': parsedData.state.selectedProject._id }
            getTimetable(headers)
          }
        } catch (error) {
          console.error('Error parsing localStorage data:', error)
        }
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [getTimetable])

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue)
  }

  const handleColumnVisibilityChange = (model: any) => {
    // Convert the visibility model to hidden columns array
    const hiddenCols = Object.keys(model).filter(key => !model[key])
    setHiddenColumns(hiddenCols)
  }

  const showAllColumns = () => {
    setHiddenColumns([])
  }

  const handleExport = async () => {
    if (selectedProject?._id) {
      const headers = { 'x-project-id': selectedProject._id }
      await exportToExcel(headers)
    }
  }

  const handleShowHistory = async () => {
    if (selectedProject?._id) {
      const headers = { 'x-project-id': selectedProject._id }
      await getTimetableHistory(headers)
      setShowHistoryDialog(true)
    }
  }

  const handleUploadSuccess = () => {
    setShowUploadDialog(false)
    if (selectedProject?._id) {
      const headers = { 'x-project-id': selectedProject._id }
      getTimetable(headers)
    }
  }

  // Check if user can view timetables
  if (!canViewTimetable) {
    return (
      <Grid container spacing={6}>
        <Grid item xs={12}>
          <Alert severity='error' sx={{ mb: 3 }}>
            {t('You do not have permission to view timetables')}
          </Alert>
        </Grid>
      </Grid>
    )
  }

  if (loading) {
    return <FallbackSpinner />
  }

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        <Card>
          {/* Header */}
          <Box sx={{ p: 4, pb: 0 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Typography variant='h5'>{t('Project Timeline')}</Typography>
              <Box sx={{ display: 'flex', gap: 2 }}>
                {canViewHistory && (
                  <Button
                    variant='outlined'
                    startIcon={<Icon icon='tabler:history' />}
                    onClick={handleShowHistory}
                    disabled={loading}
                  >
                    {t('History')}
                  </Button>
                )}
                {canExportTimetable && (
                  <Button
                    variant='outlined'
                    startIcon={
                      exportLoading ? (
                        <Icon icon='tabler:loader' className='animate-spin' />
                      ) : (
                        <Icon icon='tabler:download' />
                      )
                    }
                    onClick={handleExport}
                    disabled={!timetable || exportLoading}
                  >
                    {exportLoading ? t('Exporting...') : t('Export Excel')}
                  </Button>
                )}
                {canImportTimetable && (
                  <Button
                    variant='contained'
                    startIcon={<Icon icon='tabler:upload' />}
                    onClick={() => setShowUploadDialog(true)}
                    disabled={uploadLoading}
                  >
                    {t('Import MPP')}
                  </Button>
                )}
              </Box>
            </Box>

            {/* Tabs */}
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
              <Tabs value={tabValue} onChange={handleTabChange} aria-label='timetable tabs'>
                <Tab label={t('Timeline View')} icon={<Icon icon='tabler:timeline' />} />
                <Tab label={t('Table View')} icon={<Icon icon='tabler:table' />} />
              </Tabs>

              {/* Show All Columns button - only visible when columns are hidden */}
              {hiddenColumns.length > 0 && (
                <Tooltip title={t('Show All Columns')}>
                  <Button onClick={showAllColumns} variant='outlined' size='small' sx={{ '& svg': { mr: 2 } }}>
                    <Icon fontSize='1rem' icon='tabler:columns' />
                    {t('Show All Columns')}
                  </Button>
                </Tooltip>
              )}
            </Box>
          </Box>

          <Divider />

          {/* Tab Panels */}
          <TabPanel value={tabValue} index={0}>
            {timetable ? (
              <Box>
                <TimetableToolbar />
                <TimetableGantt timetable={timetable} viewOptions={viewOptions} filter={filter} />
              </Box>
            ) : (
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: 400,
                  textAlign: 'center'
                }}
              >
                <Icon icon='tabler:file-upload' fontSize={80} color='action' />
                <Typography variant='h6' sx={{ mt: 2, mb: 1 }}>
                  {t('No Timetable Data Available')}
                </Typography>
                <Typography variant='body2' color='text.secondary' sx={{ mb: 3 }}>
                  {t('Upload an MPP, MPX, XER, XML, CSV, XLSX, XLS file to view the project timeline')}
                </Typography>
                {canImportTimetable && (
                  <Button
                    variant='contained'
                    startIcon={<Icon icon='tabler:upload' />}
                    onClick={() => setShowUploadDialog(true)}
                  >
                    {t('Import MPP File')}
                  </Button>
                )}
              </Box>
            )}
          </TabPanel>

          <TabPanel value={tabValue} index={1}>
            {timetable ? (
              <TimetableTable
                timetable={timetable}
                filter={filter}
                hiddenColumns={hiddenColumns}
                onColumnVisibilityChange={handleColumnVisibilityChange}
              />
            ) : (
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: 400,
                  textAlign: 'center'
                }}
              >
                <Icon icon='tabler:file-upload' fontSize={80} color='action' />
                <Typography variant='h6' sx={{ mt: 2, mb: 1 }}>
                  {t('No Timetable Data Available')}
                </Typography>
                <Typography variant='body2' color='text.secondary' sx={{ mb: 3 }}>
                  {t('Upload an MPP file to view the task table')}
                </Typography>
                {canImportTimetable && (
                  <Button
                    variant='contained'
                    startIcon={<Icon icon='tabler:upload' />}
                    onClick={() => setShowUploadDialog(true)}
                  >
                    {t('Import MPP File')}
                  </Button>
                )}
              </Box>
            )}
          </TabPanel>
        </Card>
      </Grid>

      {/* Upload Dialog */}
      {canImportTimetable && (
        <TimetableUpload
          open={showUploadDialog}
          onClose={() => setShowUploadDialog(false)}
          onSuccess={handleUploadSuccess}
        />
      )}

      {/* History Dialog */}
      {canViewHistory && <TimetableHistory open={showHistoryDialog} onClose={() => setShowHistoryDialog(false)} />}
    </Grid>
  )
}

Timetables.acl = {
  subject: 'timetable-management',
  action: 'view'
}

export default Timetables

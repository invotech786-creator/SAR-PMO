import { useState, useEffect } from 'react'
import {
  Card,
  Typography,
  Box,
  Grid,
  IconButton,
  Menu,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  Alert
} from '@mui/material'
import FallbackSpinner from 'src/@core/components/spinner'
import Icon from 'src/@core/components/icon'
import { useMeetingStore, useProjectStore } from 'src/store'
import useAuthStore from 'src/store/useAuthStore'
import MeetingModal from './components/MeetingModal'
import MeetingHistoryModal from './components/MeetingHistoryModal'
import TableHeader from './components/TableHeader'
import { DataGrid, GridSelectionModel, getGridStringOperators } from '@mui/x-data-grid'
import ConfirmationModal from 'src/components/ConfirmationModal'

import CustomAvatar from 'src/@core/components/mui/avatar'
import { getInitials } from 'src/@core/utils/get-initials'

import { IMeeting, ParticipantStatusOptions, MeetingStatusOptions, IProject, calculateMeetingStatus } from 'src/types'
import { useTranslation } from 'react-i18next'

const safeString = (value: any, t?: any): string => {
  const fallback = t ? t('N/A') : 'N/A'
  if (value === null || value === undefined) return fallback
  if (typeof value === 'object') {
    if (value.nameEn) return String(value.nameEn)
    if (value.nameAr) return String(value.nameAr)
    if (value.name) return String(value.name)
    if (value.en) return String(value.en)
    if (value.ar) return String(value.ar)
    return fallback
  }
  return String(value)
}

const getCurrentLocale = (i18n?: any) => {
  return i18n?.language || 'en'
}

const renderMeetingAvatar = (row: any) => {
  const locale = getCurrentLocale()
  const displayName = locale === 'ar' ? safeString(row.title?.ar || row.title) : safeString(row.title?.en || row.title)

  return (
    <CustomAvatar
      skin='light'
      color='primary'
      sx={{ mr: 2.5, width: 38, height: 38, fontSize: '1rem', fontWeight: 500 }}
    >
      {getInitials(displayName)}
    </CustomAvatar>
  )
}

const RowOptions = ({ id, onEdit, onView, onDelete, onHistory, canEdit, canDelete, canViewHistory }: any) => {
  const { t } = useTranslation()
  const [anchorEl, setAnchorEl] = useState(null)
  const rowOptionsOpen = Boolean(anchorEl)

  const handleRowOptionsClick = (event: any) => {
    setAnchorEl(event.currentTarget)
  }

  const handleRowOptionsClose = () => {
    setAnchorEl(null)
  }

  const handleDelete = () => {
    onDelete(id)
    handleRowOptionsClose()
  }

  const handleView = () => {
    onView(id)
    handleRowOptionsClose()
  }

  const handleEdit = () => {
    onEdit(id)
    handleRowOptionsClose()
  }

  const handleHistory = () => {
    onHistory(id)
    handleRowOptionsClose()
  }

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Icon icon='tabler:eye' fontSize={20} onClick={handleView} style={{ cursor: 'pointer' }} />
      {canEdit && <Icon icon='tabler:edit' fontSize={20} onClick={handleEdit} style={{ cursor: 'pointer' }} />}
      {(canDelete || canViewHistory) && (
        <IconButton size='small' onClick={handleRowOptionsClick}>
          <Icon icon='tabler:dots-vertical' />
        </IconButton>
      )}
      <Menu
        keepMounted
        anchorEl={anchorEl}
        open={rowOptionsOpen}
        onClose={handleRowOptionsClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right'
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right'
        }}
        PaperProps={{ style: { minWidth: '8rem' } }}
      >
        {canDelete && (
          <MenuItem onClick={handleDelete} sx={{ '& svg': { mr: 2 } }}>
            <Icon icon='tabler:trash' fontSize={20} />
            {t('Delete')}
          </MenuItem>
        )}
        {canViewHistory && (
          <MenuItem onClick={handleHistory} sx={{ '& svg': { mr: 2 } }}>
            <Icon icon='tabler:history' fontSize={20} />
            {t('History')}
          </MenuItem>
        )}
      </Menu>
    </Box>
  )
}

const getStatusTabs = (t: any) => [
  { key: 'all', label: t('All') },
  { key: 'confirmed', label: t('Confirmed') },
  { key: 'not_confirmed', label: t('Not Confirmed') },
  { key: 'tentative', label: t('Tentative') },
  { key: 'declined', label: t('Declined') }
]

const Meetings = () => {
  const { t, i18n } = useTranslation()
  const { hasPermission } = useAuthStore()
  const [showMeetingModal, setShowMeetingModal] = useState(false)
  const [showHistoryModal, setShowHistoryModal] = useState(false)
  const [selectedMeeting, setSelectedMeeting] = useState<IMeeting | undefined>(undefined)
  const [modalMode, setModalMode] = useState<'Add' | 'Edit' | 'View'>('Add')
  const [pageSize, setPageSize] = useState(10)
  const [selectedRows, setSelectedRows] = useState<GridSelectionModel>([])
  const [selectedProject, setSelectedProject] = useState<string>('')
  const [currentStatusTab, setCurrentStatusTab] = useState<string>('all')
  const [statusCounts, setStatusCounts] = useState<any>({})
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false)
  const [meetingToDelete, setMeetingToDelete] = useState<string | null>(null)
  const [hiddenColumns, setHiddenColumns] = useState<string[]>([])

  // Permission checks
  const canViewMeeting = hasPermission('meeting-management', 'view')
  const canCreateMeeting = hasPermission('meeting-management', 'create')
  const canUpdateMeeting = hasPermission('meeting-management', 'update')
  const canDeleteMeeting = hasPermission('meeting-management', 'delete')
  const canBulkDeleteMeeting = hasPermission('meeting-management', 'bulk-delete')
  const canViewHistory = hasPermission('meeting-management', 'history')

  const { getMeetings, meetings = [], deleteMeeting, loading } = useMeetingStore()
  const {
    getProjects,
    projects = [],
    loading: projectsLoading,
    selectedProject: storeSelectedProject
  } = useProjectStore()

  useEffect(() => {
    getProjects({ limit: 1000 })
  }, [getProjects])

  useEffect(() => {
    if (storeSelectedProject?._id) {
      setSelectedProject(storeSelectedProject._id)
    } else if (projects.length > 0 && !selectedProject) {
      setSelectedProject(projects[0]._id)
    }
  }, [projects, selectedProject, storeSelectedProject])

  const fetchStatusCounts = async () => {
    if (selectedProject) {
      const headers = { 'x-project-id': selectedProject }
      try {
        const { Network, Urls } = await import('src/api-config')
        const response: any = await Network.get(Urls.meeting, headers, {})

        if (response.ok && response.data.data) {
          const allMeetings = response.data.data
          const statusCounts = {
            all: allMeetings.length,
            confirmed: 0,
            not_confirmed: 0,
            tentative: 0,
            declined: 0
          }

          allMeetings.forEach((meeting: any) => {
            const calculatedStatus = calculateMeetingStatus(meeting.participants || [])
            statusCounts[calculatedStatus as keyof typeof statusCounts]++
          })

          setStatusCounts(statusCounts)
        }
      } catch (error) {
        console.error('Error fetching status counts:', error)
      }
    }
  }

  useEffect(() => {
    if (selectedProject) {
      const headers = { 'x-project-id': selectedProject }
      const filters = currentStatusTab === 'all' ? {} : { status: currentStatusTab }
      getMeetings(filters, headers)
    }
  }, [selectedProject, currentStatusTab, getMeetings])

  useEffect(() => {
    fetchStatusCounts()
  }, [selectedProject])

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'pfc-selected-project' && e.newValue) {
        try {
          const parsedData = JSON.parse(e.newValue)
          if (parsedData?.state?.selectedProject?._id) {
            const newProjectId = parsedData.state.selectedProject._id
            if (newProjectId !== selectedProject) {
              setSelectedProject(newProjectId)
              setCurrentStatusTab('all')
              const headers = { 'x-project-id': newProjectId }
              getMeetings({}, headers)
            }
          }
        } catch (error) {
          console.error('Error parsing localStorage data:', error)
        }
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [selectedProject, getMeetings])

  const handleProjectChange = (projectId: string) => {
    setSelectedProject(projectId)
  }

  const handleStatusTabChange = (statusKey: string) => {
    setCurrentStatusTab(statusKey)
  }

  const toggleAddMeetingDrawer = () => {
    setModalMode('Add')
    setSelectedMeeting(undefined)
    setShowMeetingModal(!showMeetingModal)
  }

  const closeMeetingModal = () => {
    setShowMeetingModal(false)
    setTimeout(() => {
      fetchStatusCounts()
    }, 500)
  }

  const handleEditMeeting = (meetingId: any) => {
    const meeting = meetings.find(m => m._id === meetingId)
    setSelectedMeeting(meeting)
    setModalMode('Edit')
    setShowMeetingModal(true)
  }

  const handleViewMeeting = (meetingId: any) => {
    const meeting = meetings.find(m => m._id === meetingId)
    setSelectedMeeting(meeting)
    setModalMode('View')
    setShowMeetingModal(true)
  }

  const handleDeleteMeeting = async (meetingId: any) => {
    setMeetingToDelete(meetingId)
    setShowDeleteModal(true)
  }

  const confirmDeleteMeeting = async () => {
    if (meetingToDelete) {
      try {
        await deleteMeeting(meetingToDelete)
        fetchStatusCounts()
        setShowDeleteModal(false)
        setMeetingToDelete(null)
      } catch (error) {
        console.error('Error deleting meeting:', error)
      }
    }
  }

  const handleViewHistory = (meetingId: any) => {
    const meeting = meetings.find(m => m._id === meetingId)
    setSelectedMeeting(meeting)
    setShowHistoryModal(true)
  }

  const closeHistoryModal = () => {
    setShowHistoryModal(false)
  }

  const handleBulkAction = async (action: string) => {
    if (selectedRows.length === 0) return

    switch (action) {
      case 'Delete':
        setShowBulkDeleteModal(true)
        break
      case 'Export':
        console.log('Export to PDF:', selectedRows)
        break
      case 'Archive':
        console.log('Archive meetings:', selectedRows)
        break
      default:
        break
    }
  }

  const handleColumnVisibilityChange = (model: any) => {
    const hiddenCols = Object.keys(model).filter(key => !model[key])
    setHiddenColumns(hiddenCols)
  }

  const showAllColumns = () => {
    setHiddenColumns([])
  }

  useEffect(() => {
    setHiddenColumns([])
  }, [])

  const confirmBulkDelete = async () => {
    try {
      for (const meetingId of selectedRows) {
        await deleteMeeting(meetingId as string)
      }
      setSelectedRows([])
      fetchStatusCounts()
      setShowBulkDeleteModal(false)
    } catch (error) {
      console.error('Error deleting meetings:', error)
    }
  }

  const safeMeetings = Array.isArray(meetings) ? meetings : []

  // Check if user can view meetings
  if (!canViewMeeting) {
    return (
      <Grid container spacing={6}>
        <Grid item xs={12}>
          <Alert severity='error' sx={{ mb: 3 }}>
            {t('You do not have permission to view meetings')}
          </Alert>
        </Grid>
      </Grid>
    )
  }

  const formatDate = (dateString: any) => {
    if (!dateString) return t('N/A')
    try {
      const locale = getCurrentLocale(i18n)
      return new Date(dateString).toLocaleDateString(locale === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    } catch (error) {
      return t('N/A')
    }
  }

  const formatTime = (timeString: any) => {
    if (!timeString) return t('N/A')
    try {
      const [hours, minutes] = timeString.split(':')
      const time = new Date()
      time.setHours(parseInt(hours), parseInt(minutes))
      const locale = getCurrentLocale(i18n)
      return time.toLocaleTimeString(locale === 'ar' ? 'ar-SA' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      })
    } catch (error) {
      return timeString
    }
  }

  const getParticipantCount = (participants: any[]) => {
    if (!Array.isArray(participants)) return 0
    return participants.length
  }

  const getConfirmedCount = (participants: any[]) => {
    if (!Array.isArray(participants)) return 0
    return participants.filter(p => p.status === 'confirmed').length
  }

  const getMeetingStatusLabel = (status: string) => {
    const locale = getCurrentLocale(i18n)
    const statusOption = MeetingStatusOptions.find(option => option.value === status)
    if (!statusOption) return status
    return locale === 'ar' ? statusOption.labelAr : statusOption.label
  }

  const columns = [
    {
      flex: 0.3,
      minWidth: 280,
      field: 'title',
      headerName: t('Meeting Title'),
      sortable: true,
      filterable: true,
      filterOperators: getGridStringOperators().filter(operator => operator.value !== 'isAnyOf'),
      valueGetter: ({ row }: any) => {
        const locale = getCurrentLocale(i18n)
        return locale === 'ar' ? safeString(row.title?.ar || row.title, t) : safeString(row.title?.en || row.title, t)
      },
      renderCell: ({ row }: any) => {
        const locale = getCurrentLocale(i18n)
        const displayTitle =
          locale === 'ar' ? safeString(row.title?.ar || row.title, t) : safeString(row.title?.en || row.title, t)

        return (
          <Typography
            sx={{
              fontWeight: 500,
              textDecoration: 'none',
              color: 'text.secondary',
              '&:hover': { color: 'primary.main' },
              cursor: 'pointer',
              wordBreak: 'break-word',
              lineHeight: 1.4,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
            onClick={() => handleViewMeeting(row._id)}
            title={displayTitle}
          >
            {displayTitle}
          </Typography>
        )
      }
    },
    {
      flex: 0.18,
      minWidth: 140,
      field: 'organizer',
      headerName: t('Organizer'),
      sortable: true,
      filterable: true,
      filterOperators: getGridStringOperators().filter(operator => operator.value !== 'isAnyOf'),
      valueGetter: ({ row }: any) => {
        return typeof row.organizerId === 'object'
          ? row.organizerId?.nameEn || row.organizerId?.nameAr || t('N/A')
          : t('N/A')
      },
      renderCell: ({ row }: any) => {
        const organizerName =
          typeof row.organizerId === 'object'
            ? row.organizerId?.nameEn || row.organizerId?.nameAr || t('N/A')
            : t('N/A')
        return (
          <Typography noWrap sx={{ color: 'text.secondary' }}>
            {organizerName}
          </Typography>
        )
      }
    },
    {
      flex: 0.12,
      minWidth: 110,
      field: 'date',
      headerName: t('Date'),
      sortable: true,
      valueGetter: ({ row }: any) => {
        // Use the formatted date for filtering to match what's displayed
        return formatDate(row.date)
      },
      renderCell: ({ row }: any) => (
        <Typography noWrap sx={{ color: 'text.secondary' }}>
          {formatDate(row.date)}
        </Typography>
      )
    },
    {
      flex: 0.1,
      minWidth: 100,
      field: 'startTime',
      headerName: t('Start Time'),
      sortable: true,
      valueGetter: ({ row }: any) => {
        return row.startTime
      },
      renderCell: ({ row }: any) => (
        <Typography noWrap sx={{ color: 'text.secondary' }}>
          {formatTime(row.startTime)}
        </Typography>
      )
    },
    {
      flex: 0.1,
      minWidth: 100,
      field: 'endTime',
      headerName: t('End Time'),
      sortable: true,
      valueGetter: ({ row }: any) => {
        return row.endTime
      },
      renderCell: ({ row }: any) => (
        <Typography noWrap sx={{ color: 'text.secondary' }}>
          {formatTime(row.endTime)}
        </Typography>
      )
    },
    {
      flex: 0.12,
      minWidth: 110,
      field: 'participants',
      headerName: t('Participants'),
      sortable: true,
      valueGetter: ({ row }: any) => {
        return getParticipantCount(row.participants)
      },
      renderCell: ({ row }: any) => (
        <Typography noWrap sx={{ color: 'text.secondary' }}>
          {getConfirmedCount(row.participants)} / {getParticipantCount(row.participants)} {t('confirmed')}
        </Typography>
      )
    },
    {
      flex: 0.12,
      minWidth: 130,
      field: 'status',
      headerName: t('Participation Status'),
      sortable: true,
      valueGetter: ({ row }: any) => {
        const calculatedStatus = calculateMeetingStatus(row.participants || [])
        return getMeetingStatusLabel(calculatedStatus)
      },
      renderCell: ({ row }: any) => {
        const calculatedStatus = calculateMeetingStatus(row.participants || [])
        return (
          <Typography
            noWrap
            sx={{
              fontWeight: 500,
              px: 2,
              py: 1,
              borderRadius: 1,
              backgroundColor:
                calculatedStatus === 'confirmed'
                  ? 'success.main'
                  : calculatedStatus === 'partially_confirmed'
                  ? 'warning.main'
                  : 'error.main',
              color: 'white'
            }}
          >
            {getMeetingStatusLabel(calculatedStatus)}
          </Typography>
        )
      }
    },
    {
      flex: 0.08,
      minWidth: 100,
      sortable: false,
      field: 'actions',
      headerName: t('Actions'),
      renderCell: ({ row }: any) => (
        <RowOptions
          id={row._id}
          onEdit={handleEditMeeting}
          onView={handleViewMeeting}
          onDelete={handleDeleteMeeting}
          onHistory={handleViewHistory}
          canEdit={canUpdateMeeting}
          canDelete={canDeleteMeeting}
          canViewHistory={canViewHistory}
        />
      )
    }
  ]

  if (loading) {
    return <FallbackSpinner />
  }

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        <Card>
          <TableHeader
            selectedRows={selectedRows}
            toggle={toggleAddMeetingDrawer}
            onBulkAction={handleBulkAction}
            hiddenColumns={hiddenColumns}
            onShowAllColumns={showAllColumns}
            canCreate={canCreateMeeting}
            canBulkDelete={canBulkDeleteMeeting}
          />
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              width: '100%',
              borderBottom: '1px solid',
              borderColor: 'divider',
              px: 10,
              py: 3,
              minHeight: '100px',
              backgroundColor: 'background.paper'
            }}
          >
            {getStatusTabs(t).map(tab => {
              const isActive = tab.key === currentStatusTab
              const count = statusCounts[tab.key] || 0

              return (
                <Box
                  key={tab.key}
                  onClick={() => handleStatusTabChange(tab.key)}
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flex: 1,
                    cursor: 'pointer',
                    position: 'relative',
                    py: 6,
                    px: 3,
                    borderRadius: 1,
                    backgroundColor: isActive ? 'primary.main' : 'transparent',
                    color: 'white',
                    '&:hover': {
                      backgroundColor: isActive ? 'primary.main' : 'action.hover'
                    },
                    transition: 'all 0.2s ease',
                    minHeight: '50px'
                  }}
                >
                  <Typography
                    variant='subtitle2'
                    sx={{
                      fontWeight: isActive ? 600 : 500,
                      fontSize: '0.875rem',
                      color: isActive ? 'white' : 'text.secondary'
                    }}
                  >
                    {tab.label}
                  </Typography>
                  {loading ? (
                    <Box
                      sx={{
                        width: 16,
                        height: 16,
                        border: '2px solid currentColor',
                        borderTopColor: 'transparent',
                        borderRadius: '50%',
                        color: 'white',
                        animation: 'spin 1s linear infinite',
                        '@keyframes spin': {
                          '0%': { transform: 'rotate(0deg)' },
                          '100%': { transform: 'rotate(360deg)' }
                        }
                      }}
                    />
                  ) : (
                    <Typography
                      variant='caption'
                      sx={{
                        mt: 0.5,
                        backgroundColor: isActive ? 'rgba(255,255,255,0.2)' : 'action.hover',
                        color: 'white',
                        px: 1,
                        py: 0.25,
                        borderRadius: '12px',
                        fontSize: '0.75rem',
                        fontWeight: 500,
                        minWidth: '20px',
                        textAlign: 'center'
                      }}
                    >
                      {count}
                    </Typography>
                  )}
                </Box>
              )
            })}
          </Box>

          <DataGrid
            autoHeight
            pagination
            rowHeight={62}
            rows={safeMeetings}
            columns={columns}
            checkboxSelection
            disableSelectionOnClick
            pageSize={Number(pageSize)}
            rowsPerPageOptions={[10, 25, 50]}
            onSelectionModelChange={rows => setSelectedRows(rows)}
            onPageSizeChange={newPageSize => setPageSize(newPageSize)}
            getRowId={row => row._id}
            loading={loading}
            localeText={{
              noRowsLabel: t('No Records Found'),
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
            onColumnVisibilityModelChange={handleColumnVisibilityChange}
            disableColumnMenu={false}
            componentsProps={{
              toolbar: {
                showQuickFilter: true,
                quickFilterProps: { debounceMs: 500 }
              }
            }}
          />
        </Card>
      </Grid>

      <MeetingModal mode={modalMode} open={showMeetingModal} meeting={selectedMeeting} toggle={closeMeetingModal} />

      <MeetingHistoryModal
        open={showHistoryModal}
        toggle={closeHistoryModal}
        meetingId={selectedMeeting?._id || ''}
        meetingTitle={selectedMeeting?.title?.en || selectedMeeting?.title?.ar || ''}
      />

      <ConfirmationModal
        open={showDeleteModal}
        toggle={() => setShowDeleteModal(false)}
        mode={t('Delete Meeting')}
        description={t('Are you sure you want to delete this meeting? This action cannot be undone.')}
        btnName={t('Delete')}
        onClick={confirmDeleteMeeting}
      />

      <ConfirmationModal
        open={showBulkDeleteModal}
        toggle={() => setShowBulkDeleteModal(false)}
        mode={t('Delete Meetings')}
        description={t('Are you sure you want to delete X meeting(s)? This action cannot be undone.', {
          count: selectedRows.length
        })}
        btnName={t('Delete All')}
        onClick={confirmBulkDelete}
      />
    </Grid>
  )
}

Meetings.acl = {
  subject: 'meeting-management',
  action: 'view'
}

export default Meetings

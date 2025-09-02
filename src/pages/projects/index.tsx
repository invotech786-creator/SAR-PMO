import { useState, useEffect } from 'react'
import { Card, Typography, Box, Grid, IconButton, Menu, MenuItem, TextField } from '@mui/material'
import { getGridStringOperators } from '@mui/x-data-grid'
import FallbackSpinner from 'src/@core/components/spinner'
import Icon from 'src/@core/components/icon'
import { useProjectStore } from 'src/store'
import ProjectModal from './components/ProjectModal'
import ProjectHistoryModal from './components/ProjectHistoryModal'
import TableHeader from 'src/views/apps/project/list/TableHeader'
import ConfirmationModal from 'src/components/ConfirmationModal'
import { DataGrid, GridSelectionModel } from '@mui/x-data-grid'

import CustomAvatar from 'src/@core/components/mui/avatar'
import { getInitials } from 'src/@core/utils/get-initials'

import { IProject, ProjectStatusOptions } from 'src/types'
import { useTranslation } from 'react-i18next'
import { usePermission } from 'src/utils/permissions'

const safeString = (value: any, t?: any): string => {
  if (value === null || value === undefined) return t ? t('N/A') : 'N/A'
  if (typeof value === 'object') {
    if (value.nameEn) return String(value.nameEn)
    if (value.nameAr) return String(value.nameAr)
    if (value.name) return String(value.name)
    if (value.username) return String(value.username)

    return t ? t('N/A') : 'N/A'
  }

  return String(value)
}

const getCurrentLocale = (i18n?: any) => {
  return i18n?.language || 'en'
}

const renderProjectAvatar = (row: any, i18n?: any, t?: any, isRTL?: boolean) => {
  const locale = getCurrentLocale(i18n)
  const displayName = locale === 'ar' ? safeString(row.nameAr || row.name, t) : safeString(row.nameEn || row.name, t)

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

const RowOptions = ({ id, onEdit, onView, onDelete, onHistory, t, isRTL }: any) => {
  const [anchorEl, setAnchorEl] = useState(null)
  const rowOptionsOpen = Boolean(anchorEl)
  const { canAccess, canUpdate, canDelete, canViewHistory } = usePermission()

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
  }

  const handleEdit = () => {
    onEdit(id)
  }

  const handleHistory = () => {
    onHistory(id)
    handleRowOptionsClose()
  }

  // Check if user has permissions for projects
  const canViewProject = canAccess('project-management')
  const canEditProject = canUpdate('project-management')
  const canDeleteProject = canDelete('project-management')
  const canViewProjectHistory = canViewHistory('project-management')

  // Don't render anything if user has no permissions
  if (!canViewProject && !canEditProject && !canDeleteProject && !canViewProjectHistory) {
    return null
  }

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexDirection: 'row' }}>
      {canViewProject && <Icon icon='tabler:eye' fontSize={20} onClick={handleView} style={{ cursor: 'pointer' }} />}
      {canEditProject && <Icon icon='tabler:edit' fontSize={20} onClick={handleEdit} style={{ cursor: 'pointer' }} />}
      {(canDeleteProject || canViewProjectHistory) && (
        <>
          <IconButton size='small' onClick={handleRowOptionsClick}>
            <Icon icon='tabler:dots-vertical' />
          </IconButton>
          <Menu
            keepMounted
            anchorEl={anchorEl}
            open={rowOptionsOpen}
            onClose={handleRowOptionsClose}
            anchorOrigin={{
              vertical: 'bottom',
              horizontal: isRTL ? 'left' : 'right'
            }}
            transformOrigin={{
              vertical: 'top',
              horizontal: isRTL ? 'left' : 'right'
            }}
            PaperProps={{ style: { minWidth: '8rem', direction: isRTL ? 'rtl' : 'ltr' } }}
          >
            {canDeleteProject && (
              <MenuItem onClick={handleDelete} sx={{ '& svg': { mr: isRTL ? 0 : 2, ml: isRTL ? 2 : 0 } }}>
                <Icon icon='tabler:trash' fontSize={20} />
                {t('Delete')}
              </MenuItem>
            )}
            {canViewProjectHistory && (
              <MenuItem onClick={handleHistory} sx={{ '& svg': { mr: isRTL ? 0 : 2, ml: isRTL ? 2 : 0 } }}>
                <Icon icon='tabler:history' fontSize={20} />
                {t('History')}
              </MenuItem>
            )}
          </Menu>
        </>
      )}
    </Box>
  )
}

const Projects = () => {
  const { t, i18n } = useTranslation()
  const isRTL = i18n.dir() === 'rtl'
  const { canAccess, canCreate, canUpdate, canDelete, canViewHistory } = usePermission()
  const [showProjectModal, setShowProjectModal] = useState(false)
  const [showHistoryModal, setShowHistoryModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false)
  const [selectedProject, setSelectedProject] = useState<IProject | undefined>(undefined)
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null)
  const [modalMode, setModalMode] = useState<'Add' | 'Edit' | 'View'>('Add')
  const [pageSize, setPageSize] = useState(10)
  const [trigger, setTrigger] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')

  const [selectedRows, setSelectedRows] = useState<GridSelectionModel>([])
  const [columnVisibilityModel, setColumnVisibilityModel] = useState<any>({})

  const {
    getProjects,
    projects = [],
    deleteProject,
    deleteBulkProjects,
    toggleBulkProjectsActivity,
    loading
  } = useProjectStore()

  useEffect(() => {
    getProjects()
  }, [getProjects])

  const safeProjects = Array.isArray(projects) ? projects : []

  // Filter projects based on search term
  const filteredProjects = safeProjects.filter(project => {
    if (!searchTerm) return true

    const searchLower = searchTerm.toLowerCase()

    // Search in project name (both English and Arabic)
    const nameEn = safeString(project.nameEn).toLowerCase()
    const nameAr = safeString(project.nameAr).toLowerCase()

    // Search in consultant name (both English and Arabic)
    const consultantNameEn = safeString(project.consultantNameEn).toLowerCase()
    const consultantNameAr = safeString(project.consultantNameAr).toLowerCase()

    // Search in project number
    const projectNo = safeString(project.projectNo).toLowerCase()

    return (
      nameEn.includes(searchLower) ||
      nameAr.includes(searchLower) ||
      consultantNameEn.includes(searchLower) ||
      consultantNameAr.includes(searchLower) ||
      projectNo.includes(searchLower)
    )
  })

  const handleBulkDelete = async () => {
    try {
      if (!canDeleteProject || selectedRows.length === 0) {
        return
      }

      setShowBulkDeleteModal(true)
    } catch (error) {
      console.error('Error in bulk delete:', error)
    }
  }

  const confirmBulkDelete = async () => {
    try {
      if (!canDeleteProject) return
      const success = await deleteBulkProjects(selectedRows as string[])
      if (success) {
        setSelectedRows([])
        setTrigger(!trigger)
        setShowBulkDeleteModal(false)
      }
    } catch (error) {
      console.error('Error deleting projects:', error)
    }
  }

  const handleBulkStatusChange = async (status: 'active' | 'inactive') => {
    try {
      if (!canUpdateProject || selectedRows.length === 0) {
        return
      }

      const statusBoolean = status === 'active'
      const success = await toggleBulkProjectsActivity(selectedRows as string[], statusBoolean)
      if (success) {
        setSelectedRows([])
        setTrigger(!trigger)
      }
    } catch (error) {
      console.error(`Error updating projects status to ${status}:`, error)
    }
  }

  const handleBulkAction = (action: string) => {
    switch (action) {
      case 'Delete':
        if (canDeleteProject) handleBulkDelete()
        break
      case 'Active':
        if (canUpdateProject) handleBulkStatusChange('active')
        break
      case 'Inactive':
        if (canUpdateProject) handleBulkStatusChange('inactive')
        break
      default:
        break
    }
  }

  // Check permissions for projects
  const canViewProject = canAccess('project-management')
  const canCreateProject = canCreate('project-management')
  const canUpdateProject = canUpdate('project-management')
  const canDeleteProject = canDelete('project-management')
  const canViewProjectHistory = canViewHistory('project-management')

  // ** Handlers
  const toggleAddProjectDrawer = () => {
    if (!canCreateProject) return
    setModalMode('Add')
    setSelectedProject(undefined)
    setShowProjectModal(!showProjectModal)
  }

  const closeProjectModal = () => {
    setShowProjectModal(false)
  }

  const handleEditProject = (projectId: any) => {
    if (!canUpdateProject) return
    const project = projects.find(p => p._id === projectId)
    setSelectedProject(project)
    setModalMode('Edit')
    setShowProjectModal(true)
  }

  const handleViewProject = (projectId: any) => {
    if (!canViewProject) return
    const project = projects.find(p => p._id === projectId)
    setSelectedProject(project)
    setModalMode('View')
    setShowProjectModal(true)
  }

  const handleDeleteProject = (projectId: any) => {
    if (!canDeleteProject) return
    setProjectToDelete(projectId)
    // Check if this project is selected in the DataGrid
    const isSelected = selectedRows.includes(projectId)
    // If project is selected, show bulk delete modal, otherwise show single delete modal
    if (isSelected) {
      setShowBulkDeleteModal(true)
    } else {
      setShowDeleteModal(true)
    }
  }

  const confirmDeleteProject = async () => {
    try {
      if (projectToDelete && canDeleteProject) {
        await deleteProject(projectToDelete)
        setTrigger(!trigger)
        setShowDeleteModal(false)
        setProjectToDelete(null)
      }
    } catch (error) {
      console.error('Error deleting project:', error)
    }
  }

  const handleShowAllColumns = () => {
    setColumnVisibilityModel({})
  }

  const handleViewHistory = (projectId: any) => {
    if (!canViewProjectHistory) return
    const project = projects.find(p => p._id === projectId)
    setSelectedProject(project)
    setShowHistoryModal(true)
  }

  const closeHistoryModal = () => {
    setShowHistoryModal(false)
  }

  const formatDate = (dateString: any) => {
    if (!dateString) return t('N/A')
    try {
      return new Date(dateString).toLocaleDateString(isRTL ? 'ar-SA-u-ca-gregory' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    } catch (error) {
      return t('N/A')
    }
  }

  const getStatusLabel = (status: number) => {
    const statusOption = ProjectStatusOptions.find(option => option.value === status)
    return statusOption ? t(statusOption.label) : t('Unknown')
  }

  const columns = [
    {
      flex: 0.3,
      minWidth: 200,
      field: 'name',
      headerName: t('Project Name'),
      sortable: true,
      filterable: true,
      filterOperators: getGridStringOperators().filter(operator => operator.value !== 'isAnyOf'),
      valueGetter: ({ row }: any) => {
        // Use the bilingual name for filtering
        const locale = getCurrentLocale(i18n)
        return locale === 'ar' ? safeString(row.nameAr || row.name, t) : safeString(row.nameEn || row.name, t)
      },
      renderCell: ({ row }: any) => {
        const locale = getCurrentLocale(i18n)
        const displayName =
          locale === 'ar' ? safeString(row.nameAr || row.name, t) : safeString(row.nameEn || row.name, t)

        return (
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {renderProjectAvatar(row, i18n, t, isRTL)}
            <Typography
              sx={{
                fontWeight: 500,
                textDecoration: 'none',
                color: 'text.secondary',
                '&:hover': { color: 'primary.main' },
                cursor: 'pointer',
                whiteSpace: 'normal',
                wordWrap: 'break-word',
                lineHeight: '1.2'
              }}
              onClick={() => handleViewProject(row._id)}
            >
              {displayName}
            </Typography>
          </Box>
        )
      }
    },
    {
      flex: 0.15,
      minWidth: 120,
      field: 'projectNo',
      headerName: t('Project No'),
      sortable: true,
      valueGetter: ({ row }: any) => {
        // Use the project number for filtering
        return row.projectNo
      },
      renderCell: ({ row }: any) => (
        <Typography
          sx={{
            color: 'text.secondary',
            whiteSpace: 'normal',
            wordWrap: 'break-word',
            lineHeight: '1.2'
          }}
        >
          {row.projectNo}
        </Typography>
      )
    },
    {
      flex: 0.2,
      minWidth: 150,
      field: 'consultant',
      headerName: t('Consultant'),
      sortable: true,
      valueGetter: ({ row }: any) => {
        // Use the consultant name for filtering
        const locale = getCurrentLocale(i18n)
        return locale === 'ar' ? row.consultantNameAr : row.consultantNameEn
      },
      renderCell: ({ row }: any) => {
        const locale = getCurrentLocale(i18n)
        const consultantName = locale === 'ar' ? row.consultantNameAr : row.consultantNameEn
        return (
          <Typography
            sx={{
              color: 'text.secondary',
              whiteSpace: 'normal',
              wordWrap: 'break-word',
              lineHeight: '1.2'
            }}
          >
            {consultantName}
          </Typography>
        )
      }
    },
    {
      flex: 0.15,
      minWidth: 120,
      field: 'status',
      headerName: t('Status'),
      sortable: true,
      valueGetter: ({ row }: any) => {
        // Use the status label for filtering
        return getStatusLabel(row.projectStatus)
      },
      renderCell: ({ row }: any) => (
        <Typography
          sx={{
            color: 'text.secondary',
            whiteSpace: 'normal',
            wordWrap: 'break-word',
            lineHeight: '1.2'
          }}
        >
          {getStatusLabel(row.projectStatus)}
        </Typography>
      )
    },
    {
      flex: 0.15,
      minWidth: 120,
      field: 'completion',
      headerName: t('Completion'),
      sortable: true,
      valueGetter: ({ row }: any) => {
        // Use the completion rate for filtering
        return row.actualCompletionRate || 0
      },
      renderCell: ({ row }: any) => (
        <Typography
          sx={{
            color: 'text.secondary',
            whiteSpace: 'normal',
            wordWrap: 'break-word',
            lineHeight: '1.2'
          }}
        >
          {row.actualCompletionRate ? `${row.actualCompletionRate}%` : t('N/A')}
        </Typography>
      )
    },
    {
      flex: 0.2,
      minWidth: 150,
      field: 'createdAt',
      headerName: t('Created At'),
      sortable: true,
      valueGetter: ({ row }: any) => {
        // Use the formatted date for filtering to match what's displayed
        return formatDate(row.createdAt)
      },
      renderCell: ({ row }: any) => (
        <Typography
          sx={{
            color: 'text.secondary',
            whiteSpace: 'normal',
            wordWrap: 'break-word',
            lineHeight: '1.2'
          }}
        >
          {formatDate(row.createdAt)}
        </Typography>
      )
    },
    {
      flex: 0.15,
      minWidth: 120,
      sortable: false,
      field: 'actions',
      headerName: t('Actions'),
      renderCell: ({ row }: any) => (
        <RowOptions
          id={row._id}
          onEdit={handleEditProject}
          onView={handleViewProject}
          onDelete={handleDeleteProject}
          onHistory={handleViewHistory}
          t={t}
          isRTL={isRTL}
        />
      )
    }
  ]

  if (loading) {
    return <FallbackSpinner />
  }

  // Check if user has permission to view projects
  if (!canViewProject) {
    return (
      <Box sx={{ p: 5, textAlign: 'center' }}>
        <Typography variant='h6' color='text.secondary'>
          {t('Access denied - Insufficient permissions')}
        </Typography>
      </Box>
    )
  }

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        <Card>
          <TableHeader
            selectedRows={selectedRows}
            toggle={toggleAddProjectDrawer}
            onBulkAction={handleBulkAction}
            onShowAllColumns={
              Object.keys(columnVisibilityModel).some(key => !columnVisibilityModel[key])
                ? handleShowAllColumns
                : undefined
            }
            searchValue={searchTerm}
            onSearchChange={setSearchTerm}
            canCreate={canCreateProject}
            canUpdate={canUpdateProject}
            canDelete={canDeleteProject}
          />

          <DataGrid
            autoHeight
            pagination
            rowHeight={80}
            rows={filteredProjects}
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
            columnVisibilityModel={columnVisibilityModel}
            onColumnVisibilityModelChange={setColumnVisibilityModel}
            disableColumnMenu={false}
            sx={{
              direction: 'ltr',
              '& .MuiDataGrid-cell': {
                display: 'flex',
                alignItems: 'center',
                whiteSpace: 'normal',
                wordWrap: 'break-word',
                lineHeight: '1.2'
              },
              '& .MuiDataGrid-row': {
                maxHeight: 'none !important'
              },
              '& .MuiDataGrid-renderingZone': {
                maxHeight: 'none !important'
              }
            }}
          />
        </Card>
      </Grid>

      <ProjectModal mode={modalMode} open={showProjectModal} project={selectedProject} toggle={closeProjectModal} />

      <ProjectHistoryModal
        open={showHistoryModal}
        toggle={closeHistoryModal}
        projectId={selectedProject?._id || ''}
        projectName={selectedProject?.nameEn || selectedProject?.nameAr || ''}
      />

      {/* Single Project Delete Confirmation Modal */}
      <ConfirmationModal
        open={showDeleteModal}
        toggle={() => setShowDeleteModal(false)}
        mode={t('Delete Project')}
        description={t('Are you sure you want to delete this project? This action cannot be undone.')}
        btnName={t('Delete')}
        onClick={confirmDeleteProject}
      />

      {/* Bulk Delete Confirmation Modal */}
      <ConfirmationModal
        open={showBulkDeleteModal}
        toggle={() => setShowBulkDeleteModal(false)}
        mode={t('Delete Projects')}
        description={t('Are you sure you want to delete %s project(s)? This action cannot be undone.').replace(
          '%s',
          selectedRows.length.toString()
        )}
        btnName={selectedRows.length === 1 ? t('Delete') : t('Delete All')}
        onClick={confirmBulkDelete}
      />
    </Grid>
  )
}

Projects.acl = {
  subject: 'project-management',
  action: 'view'
}

export default Projects

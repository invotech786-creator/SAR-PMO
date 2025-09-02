import React, { useEffect, useState, useMemo, useCallback } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Box,
  Button,
  Tabs,
  Tab,
  TextField,
  Chip,
  Alert,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  InputAdornment,
  TablePagination
} from '@mui/material'
import { Edit, Delete, Clear, Add as AddIcon } from '@mui/icons-material'
import FallbackSpinner from 'src/@core/components/spinner'
import { useReviewStore } from 'src/store/useReviewStore'
import { ReviewTableRow } from 'src/types/review'
import AddReviewModal from './AddReviewModal'
import EvidenceDetailsModal from './EvidenceDetailsModal'
import EditItemModal from './EditItemModal'
import useProjectStore from 'src/store/useProjectStore'
import useAuthStore from 'src/store/useAuthStore'
import {
  updateEvidence,
  deleteEvidence,
  updateEvidenceCategory,
  deleteEvidenceCategory
} from 'src/services/evidenceService'
import { useTranslation } from 'react-i18next'

// Helper function to get status color
const getStatusColor = (status: string) => {
  switch (status) {
    case 'Approved':
      return 'success'
    case 'Rejected':
      return 'error'
    case 'Pending':
      return 'warning'
    case 'Open':
      return 'primary'
    case 'Approved With Comments':
      return 'info'
    case 'Revise & Resubmit':
      return 'warning'
    case 'For Information':
      return 'primary'
    default:
      return 'primary'
  }
}

// Helper function to get translated status label
const getStatusLabel = (status: string, t: any) => {
  switch (status) {
    case 'Approved':
      return t('Approved')
    case 'Rejected':
      return t('Rejected')
    case 'Pending':
      return t('Pending')
    case 'Open':
      return t('Open')
    case 'Approved With Comments':
      return t('Approved With Comments')
    case 'Revise & Resubmit':
      return t('Revise & Resubmit')
    case 'For Information':
      return t('For Information')
    default:
      return status
  }
}

// Helper function to get status count
const getStatusCount = (rows: ReviewTableRow[] | undefined, status: string) => {
  if (!rows || !Array.isArray(rows)) return 0
  if (status === 'all') return rows.length
  return rows.filter(row => row.status === status).length
}

// Helper function to format date with locale support
const formatDate = (dateString: string | null | undefined, locale: string): string => {
  if (!dateString) return '-'
  try {
    const date = new Date(dateString)
    if (isNaN(date.getTime())) return '-'
    return date.toLocaleDateString(locale === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  } catch {
    return '-'
  }
}

// Helper function to get locale-aware name
const getLocaleName = (row: ReviewTableRow, language: string) => {
  if (language === 'ar') {
    return row.titleAr || row.titleEn || row.name || ''
  }
  return row.titleEn || row.titleAr || row.name || ''
}

// Helper function to get locale-aware reviewer name
const getReviewerName = (reviewer: any, language: string): string => {
  if (!reviewer) return '-'
  
  if (typeof reviewer === 'string') return reviewer
  
  if (typeof reviewer === 'object') {
    if (language === 'ar') {
      return reviewer.nameAr || reviewer.nameEn || reviewer.name || '-'
    }
    return reviewer.nameEn || reviewer.nameAr || reviewer.name || '-'
  }
  
  return '-'
}

export default React.memo(function ReviewsTable() {
  const { t, i18n } = useTranslation()
  const { hasPermission } = useAuthStore()
  const { tableRows, fetchEvidenceCategories, loading, error, clearData } = useReviewStore()
  const [tab, setTab] = React.useState('all')
  const [search, setSearch] = React.useState('')
  const [showAddReviewModal, setShowAddReviewModal] = useState(false)
  const [showEvidenceDetailsModal, setShowEvidenceDetailsModal] = useState(false)
  const [selectedEvidence, setSelectedEvidence] = useState<ReviewTableRow | null>(null)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [itemToDelete, setItemToDelete] = useState<ReviewTableRow | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [itemToEdit, setItemToEdit] = useState<ReviewTableRow | null>(null)
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  // Use the project change hook to get the selected project
  const { selectedProject } = useProjectStore()

  // Permission checks for reviews (evidence items are the actual reviews)
  const canViewReview = hasPermission('review-management', 'view-evidence')
  const canCreateReview = hasPermission('review-management', 'create-evidence')
  const canUpdateReview = hasPermission('review-management', 'update-evidence')
  const canDeleteReview = hasPermission('review-management', 'delete-evidence')
  const canUpdateReviewStatus = hasPermission('review-management', 'update-evidence-status')
  
  // Permission checks for categories/subcategories (organizational structure)
  const canViewCategories = hasPermission('review-management', 'view')
  const canUpdateCategories = hasPermission('review-management', 'update')

  const statusTabs = [
    { label: t('All'), value: 'all' },
    { label: t('Open'), value: 'Open' },
    { label: t('Pending'), value: 'Pending' },
    { label: t('A - Approved'), value: 'Approved' },
    { label: t('B - Approved With Comments'), value: 'Approved With Comments' },
    { label: t('C - Revise & Resubmit'), value: 'Revise & Resubmit' },
    { label: t('D - Rejected'), value: 'Rejected' },
    { label: t('E - For Information'), value: 'For Information' }
  ]

  // Optimize event handlers to prevent unnecessary re-renders
  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value)
  }, [])

  const handleTabChange = useCallback((_: React.SyntheticEvent, v: string) => {
    setTab(v)
  }, [])

  const handleOpenAddReviewModal = useCallback(() => {
    setShowAddReviewModal(true)
  }, [])

  const handleCloseAddReviewModal = useCallback(() => {
    setShowAddReviewModal(false)
  }, [])

  const handleEvidenceClick = useCallback((evidence: ReviewTableRow | null) => {
    if (evidence && evidence.type === 'evidence') {
      setSelectedEvidence(evidence)
      setShowEvidenceDetailsModal(true)
    }
  }, [])

  const handleCloseEvidenceModal = useCallback(() => {
    setShowEvidenceDetailsModal(false)
    setSelectedEvidence(null)
  }, [])

  const handleEditClick = useCallback((event: React.MouseEvent, item: ReviewTableRow) => {
    event.stopPropagation()
    
    // Check permissions based on item type
    if (item.type === 'evidence') {
      if (!canUpdateReview) return
    } else {
      if (!canUpdateCategories) return
    }
    
    setItemToEdit(item)
    setShowEditModal(true)
  }, [canUpdateReview, canUpdateCategories])

  const handleDeleteClick = useCallback((event: React.MouseEvent, item: ReviewTableRow) => {
    event.stopPropagation()
    
    // Check permissions based on item type
    if (item.type === 'evidence') {
      if (!canDeleteReview) return
    } else {
      if (!canUpdateCategories) return
    }
    
    setItemToDelete(item)
    setDeleteConfirmOpen(true)
  }, [canDeleteReview, canUpdateCategories])

  const handleDeleteConfirm = useCallback(async () => {
    if (!itemToDelete || !selectedProject?._id) return

    setActionLoading(true)
    try {
      let success = false

      if (itemToDelete.type === 'evidence') {
        success = await deleteEvidence(itemToDelete.id, selectedProject._id)
      } else if (itemToDelete.type === 'category' || itemToDelete.type === 'subcategory') {
        success = await deleteEvidenceCategory(itemToDelete.id, selectedProject._id)
      }

      if (success) {
        // Refresh the data
        await fetchEvidenceCategories()
        setDeleteConfirmOpen(false)
        setItemToDelete(null)
      } else {
        console.error('Failed to delete item')
      }
    } catch (error) {
      console.error('Error deleting item:', error)
    } finally {
      setActionLoading(false)
    }
  }, [itemToDelete, selectedProject, fetchEvidenceCategories])

  const handleDeleteCancel = useCallback(() => {
    setDeleteConfirmOpen(false)
    setItemToDelete(null)
  }, [])

  const handleEditModalClose = useCallback(() => {
    setShowEditModal(false)
    setItemToEdit(null)
  }, [])

  const handleEditSuccess = useCallback(async () => {
    // Refresh the data after successful edit
    await fetchEvidenceCategories()
  }, [fetchEvidenceCategories])

  const handleAddReviewSuccess = useCallback(async () => {
    await fetchEvidenceCategories()
  }, [fetchEvidenceCategories])

  // Pagination handlers
  const handleChangePage = useCallback((event: unknown, newPage: number) => {
    setPage(newPage)
  }, [])

  const handleChangeRowsPerPage = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10))
    setPage(0)
  }, [])

  // Reset page when search or tab changes
  useEffect(() => {
    setPage(0)
  }, [search, tab])

  useEffect(() => {
    // Fetch data whenever the selected project changes
    if (selectedProject && selectedProject._id && fetchEvidenceCategories) {
      // Clear existing data first, then fetch new data
      clearData()
      fetchEvidenceCategories()
    }
  }, [fetchEvidenceCategories, selectedProject?._id, clearData])

  // Calculate filtered data only when project is selected and data exists
  const filtered = useMemo(() => {
    if (!selectedProject || !selectedProject._id || !tableRows.length) {
      return []
    }

    return tableRows.filter(row => {
      // Always include if it matches the search
      const matchesSearch =
        getLocaleName(row, i18n.language).toLowerCase().includes(search.toLowerCase()) || 
        row.refNo.toLowerCase().includes(search.toLowerCase()) ||
        (row.titleAr && row.titleAr.includes(search)) ||
        (row.titleEn && row.titleEn.toLowerCase().includes(search.toLowerCase()))

      // If no search and no status filter, show all
      if (!search && tab === 'all') {
        return true
      }

      // If only search filter, show matching rows
      if (search && tab === 'all') {
        return matchesSearch
      }

      // If status filter is active
      if (tab !== 'all') {
        // If this row matches the status, include it
        if (row.status === tab) {
          return matchesSearch
        }

        // If this is a category, check if any of its descendants match the status
        if (row.type === 'category') {
          const hasMatchingDescendants = tableRows.some(descendantRow => {
            if (descendantRow.status === tab) {
              // Check if this descendant belongs to the current category
              if (descendantRow.type === 'evidence') {
                const parentSubcategory = tableRows.find(r => r.id === descendantRow.parentId)
                if (parentSubcategory && parentSubcategory.parentId === row.id) {
                  return true
                }
              }
            }
            return false
          })

          if (hasMatchingDescendants) {
            return matchesSearch
          }
        }

        // If this is a subcategory, check if any of its evidences match the status
        if (row.type === 'subcategory') {
          const hasMatchingEvidences = tableRows.some(evidenceRow => {
            if (evidenceRow.type === 'evidence' && evidenceRow.status === tab && evidenceRow.parentId === row.id) {
              return true
            }
            return false
          })

          if (hasMatchingEvidences) {
            return matchesSearch
          }
        }

        return false
      }

      return matchesSearch
    })
  }, [selectedProject, tableRows, search, tab])

  // Get paginated data
  const paginatedData = useMemo(() => {
    const startIndex = page * rowsPerPage
    return filtered.slice(startIndex, startIndex + rowsPerPage)
  }, [filtered, page, rowsPerPage])

  // Memoize status counts to prevent unnecessary recalculations
  const statusCounts = useMemo(
    () => ({
      all: tableRows.length,
      Open: tableRows.filter(row => row.status === 'Open').length,
      Pending: tableRows.filter(row => row.status === 'Pending').length,
      Approved: tableRows.filter(row => row.status === 'Approved').length,
      'Approved With Comments': tableRows.filter(row => row.status === 'Approved With Comments').length,
      'Revise & Resubmit': tableRows.filter(row => row.status === 'Revise & Resubmit').length,
      Rejected: tableRows.filter(row => row.status === 'Rejected').length,
      'For Information': tableRows.filter(row => row.status === 'For Information').length
    }),
    [tableRows]
  )

  // Show loading state
  if (loading) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <FallbackSpinner />
      </Box>
    )
  }

  // Show error state
  if (error) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Alert severity='error' sx={{ mb: 2 }}>
          {t('Error loading reviews:')} {error}
        </Alert>
        <Button variant='contained' onClick={fetchEvidenceCategories}>
          {t('Retry')}
        </Button>
      </Box>
    )
  }

  // Show message if no project is selected
  // Check if user can view reviews or categories
  if (!canViewReview && !canViewCategories) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Alert severity='error'>
          {t('You do not have permission to view reviews')}
        </Alert>
      </Box>
    )
  }

  if (!selectedProject || !selectedProject._id) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography variant='h6' color='text.secondary'>
          {t('Please select a project to view reviews')}
        </Typography>
      </Box>
    )
  }

  return (
    <Box>
      <Box display='flex' justifyContent='flex-end' alignItems='center' mb={2}>
        <Typography variant='h5' sx={{ flexGrow: 1 }}>
          {t('Reviews')}
        </Typography>
        <TextField
          size='small'
          placeholder={t('Search in reviews')}
          value={search}
          onChange={handleSearchChange}
          sx={{ 
            mr: 2, 
            width: 250,
            '& .MuiOutlinedInput-input': {
              textOverflow: 'ellipsis',
              overflow: 'hidden',
              whiteSpace: 'nowrap'
            }
          }}
          InputProps={{
            endAdornment: (
              <InputAdornment position='end'>
                {search && (
                  <IconButton onClick={() => setSearch('')} size='small'>
                    <Clear fontSize='small' />
                  </IconButton>
                )}
              </InputAdornment>
            )
          }}
        />
        {canCreateReview && (
          <Button variant='contained' color='primary' onClick={handleOpenAddReviewModal} disabled={!selectedProject} startIcon={<AddIcon />}>
            {t('Add Review')}
          </Button>
        )}
      </Box>

      {!selectedProject && (
        <Alert severity='info' sx={{ mb: 2 }}>
          {t('Please select a project from the header dropdown to view and add reviews.')}
        </Alert>
      )}

      {selectedProject && selectedProject._id && (
        <Alert
          severity='success'
          sx={{
            mb: 2,
            backgroundColor: theme => theme.palette.primary.main,
            color: theme => theme.palette.primary.contrastText
          }}
        >
          {t('Viewing reviews for project:')}{' '}
          <strong>
            {i18n.language === 'ar' 
              ? (selectedProject.nameAr || selectedProject.nameEn || '')
              : (selectedProject.nameEn || selectedProject.nameAr || '')
            }
          </strong>
        </Alert>
      )}

      {/* Only render Tabs when a project is selected */}
      {selectedProject && selectedProject._id && (
        <Tabs value={tab} onChange={handleTabChange} variant='scrollable' scrollButtons='auto' sx={{ mb: 2 }}>
          {statusTabs.map(t => (
            <Tab
              key={t.value}
              label={t.value === 'all' ? t.label : `${t.label} (${statusCounts[t.value as keyof typeof statusCounts]})`}
              value={t.value}
            />
          ))}
        </Tabs>
      )}

      {/* Only render Table when a project is selected */}
      {selectedProject && selectedProject._id && (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>{t('Reference Number')}</TableCell>
                <TableCell>{t('Name')}</TableCell>
                <TableCell>{t('Percentage')}</TableCell>
                <TableCell>{t('Status')}</TableCell>
                <TableCell>{t('Status Code')}</TableCell>
                <TableCell>{t('Approved by')}</TableCell>
                <TableCell>{t('Last Update Date')}</TableCell>
                {(canUpdateReview || canDeleteReview || canUpdateCategories) && (
                  <TableCell align='center'>{t('Actions')}</TableCell>
                )}
              </TableRow>
            </TableHead>
            <TableBody>
              {paginatedData.length === 0 ? (
                <TableRow>
                  {/* match the number of columns in your TableHead */}
                  <TableCell colSpan={(canUpdateReview || canDeleteReview || canUpdateCategories) ? 8 : 7}>
                    <Box sx={{ py: 6, textAlign: 'center' }}>
                      <Typography color='text.secondary'>{t('No records found')}</Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedData.map(row => (
                  <TableRow
                    key={row.id}
                    onClick={() => handleEvidenceClick(row)}
                    sx={{
                      cursor: row.type === 'evidence' ? 'pointer' : 'default',
                      '&:hover':
                        row.type === 'evidence'
                          ? {
                              backgroundColor: 'action.hover'
                            }
                          : {}
                    }}
                  >
                    <TableCell>
                      <Typography
                        variant={row.type === 'evidence' ? 'body2' : 'body1'}
                        sx={{ fontWeight: row.type !== 'evidence' ? 'bold' : 'normal' }}
                      >
                        {row.refNo}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ pl: row.level * 3 }}>
                        <Typography
                          variant={row.type === 'evidence' ? 'body2' : 'body1'}
                          sx={{
                            fontWeight: row.type !== 'evidence' ? 'bold' : 'normal',
                            color: row.type === 'evidence' ? 'text.primary' : 'text.secondary'
                          }}
                        >
                          {getLocaleName(row, i18n.language)}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography
                        variant={row.type === 'evidence' ? 'body2' : 'body1'}
                        sx={{ fontWeight: row.type !== 'evidence' ? 'bold' : 'normal' }}
                      >
                        {row.percentage}%
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {row.status ? (
                        <Button
                          size='small'
                          variant='contained'
                          color={getStatusColor(row.status)}
                          sx={{
                            borderRadius: '20px',
                            textTransform: 'none',
                            minWidth: '80px'
                          }}
                        >
                          {getStatusLabel(row.status, t)}
                        </Button>
                      ) : (
                        <Typography
                          variant={row.type === 'evidence' ? 'body2' : 'body1'}
                          sx={{ fontWeight: row.type !== 'evidence' ? 'bold' : 'normal' }}
                        >
                          -
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography
                        variant={row.type === 'evidence' ? 'body2' : 'body1'}
                        sx={{ fontWeight: row.type !== 'evidence' ? 'bold' : 'normal' }}
                      >
                        {row.statusCode || '-'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography
                        variant={row.type === 'evidence' ? 'body2' : 'body1'}
                        sx={{ fontWeight: row.type !== 'evidence' ? 'bold' : 'normal' }}
                      >
                        {getReviewerName(row.reviewer, i18n.language)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography
                        variant={row.type === 'evidence' ? 'body2' : 'body1'}
                        sx={{ fontWeight: row.type !== 'evidence' ? 'bold' : 'normal' }}
                      >
                        {formatDate(row.lastUpdate, i18n.language)}
                      </Typography>
                    </TableCell>
                    {(canUpdateReview || canDeleteReview || canUpdateCategories) && (
                      <TableCell align='center'>
                        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                          {((row.type === 'evidence' && canUpdateReview) || (row.type !== 'evidence' && canUpdateCategories)) && (
                            <Tooltip title={t('Edit')}>
                              <IconButton size='small' onClick={e => handleEditClick(e, row)} color='primary'>
                                <Edit fontSize='small' />
                              </IconButton>
                            </Tooltip>
                          )}
                          {((row.type === 'evidence' && canDeleteReview) || (row.type !== 'evidence' && canUpdateCategories)) && (
                            <Tooltip title={t('Delete')}>
                              <IconButton size='small' onClick={e => handleDeleteClick(e, row)} color='error'>
                                <Delete fontSize='small' />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Box>
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <TablePagination
            rowsPerPageOptions={[5, 10, 25, 50]}
            component='div'
            count={filtered.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            labelRowsPerPage={t('Rows per page:')}
            labelDisplayedRows={({ from, to, count }) => `${from}-${to} ${t('of')} ${count !== -1 ? count : `${t('more than')} ${to}`}`}
          />
        </TableContainer>
      )}

      <AddReviewModal open={showAddReviewModal} toggle={handleCloseAddReviewModal} onSuccess={handleAddReviewSuccess} />

      <EvidenceDetailsModal
        open={showEvidenceDetailsModal}
        onClose={handleCloseEvidenceModal}
        evidence={selectedEvidence}
      />

      <EditItemModal
        open={showEditModal}
        onClose={handleEditModalClose}
        item={itemToEdit}
        onSuccess={handleEditSuccess}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteConfirmOpen}
        onClose={handleDeleteCancel}
        aria-labelledby='delete-dialog-title'
        aria-describedby='delete-dialog-description'
      >
        <DialogTitle id='delete-dialog-title'>{t('Confirm Delete')}</DialogTitle>
        <DialogContent>
          <DialogContentText id='delete-dialog-description'>
            {t('Are you sure you want to delete')} "{itemToDelete ? getLocaleName(itemToDelete, i18n.language) : ''}"? {t('This action cannot be undone.')}
            {itemToDelete?.type === 'category' &&
              ` ${t('Deleting a category will also delete all its subcategories and evidences.')}`}
            {itemToDelete?.type === 'subcategory' &&
              ` ${t('Deleting a subcategory will also delete all its evidences.')}`}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteCancel} disabled={actionLoading}>
            {t('Cancel')}
          </Button>
          <Button onClick={handleDeleteConfirm} color='error' variant='contained' disabled={actionLoading}>
            {actionLoading ? t('Deleting...') : t('Delete')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
})

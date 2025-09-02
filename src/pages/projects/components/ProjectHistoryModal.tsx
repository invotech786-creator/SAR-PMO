import { FC, useEffect, useState } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Chip,
  Box,
  IconButton
} from '@mui/material'
import Icon from 'src/@core/components/icon'
import CloseIcon from '@mui/icons-material/Close'
import FallbackSpinner from 'src/@core/components/spinner'
import useRevisionStore from 'src/store/useRevisionStore'
import { IRevision, ProjectStatusOptions } from 'src/types'
import { useTranslation } from 'react-i18next'

interface Props {
  open: boolean
  toggle: () => void
  projectId: string
  projectName: string
}

const ProjectHistoryModal: FC<Props> = ({ open, toggle, projectId, projectName }) => {
  const { t, i18n } = useTranslation()
  const isRTL = i18n.dir() === 'rtl'
  const { getEntityHistory, loading } = useRevisionStore()
  const [revisions, setRevisions] = useState<IRevision[]>([])

  useEffect(() => {
    if (open && projectId) {
      fetchHistory()
    }
  }, [open, projectId])

  const fetchHistory = async () => {
    const history = await getEntityHistory('Project', projectId)
    setRevisions(history)
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return t('N/A')
    try {
      return new Date(dateString).toLocaleDateString(isRTL ? 'ar-SA-u-ca-gregory' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      })
    } catch (error) {
      return t('N/A')
    }
  }

  const getOperationColor = (operation: string) => {
    switch (operation) {
      case 'create':
        return 'success'
      case 'edit':
        return 'warning'
      case 'delete':
        return 'error'
      default:
        return 'default'
    }
  }

  const getOperationIcon = (operation: string) => {
    switch (operation) {
      case 'create':
        return 'tabler:plus'
      case 'edit':
        return 'tabler:edit'
      case 'delete':
        return 'tabler:trash'
      default:
        return 'tabler:history'
    }
  }

  const formatFieldValue = (fieldName: string, value: any) => {
    if (value === null || value === undefined) return t('N/A')

    switch (fieldName) {
      case 'projectStatus':
        const status = ProjectStatusOptions.find(opt => opt.value === value)
        return status ? t(status.label) : value
      case 'startDate':
      case 'endDate':
        return value ? new Date(value).toLocaleDateString(isRTL ? 'ar-SA-u-ca-gregory' : 'en-US') : t('N/A')
      case 'isActive':
        return value ? t('Active') : t('Inactive')
      case 'plannedCompletionRate':
      case 'actualCompletionRate':
      case 'expenseRate':
        return value !== null ? `${value}%` : t('N/A')
      default:
        return typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)
    }
  }

  const getUserName = (modifiedBy: any) => {
    if (typeof modifiedBy === 'object' && modifiedBy) {
      if (i18n.language === 'ar') {
        return modifiedBy.nameAr || modifiedBy.nameEn || modifiedBy.username
      }
      return modifiedBy.nameEn || modifiedBy.nameAr || modifiedBy.username
    }
    return t('System')
  }

  return (
    <Dialog fullWidth maxWidth='lg' open={open} onClose={toggle} dir={isRTL ? 'rtl' : 'ltr'}>
      <DialogTitle sx={{ textAlign: 'center', fontSize: '1.5rem !important' }}>
        <Icon icon='tabler:history' style={{ marginRight: isRTL ? 0 : 8, marginLeft: isRTL ? 8 : 0 }} />
        {t('History')}: {projectName}
        <IconButton
          onClick={toggle}
          sx={{
            position: 'absolute',
            right: theme => isRTL ? 'auto' : theme.spacing(2),
            left: theme => isRTL ? theme.spacing(2) : 'auto',
            top: theme => theme.spacing(2),
            color: theme => theme.palette.grey[500]
          }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ minHeight: '500px' }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '300px' }}>
            <FallbackSpinner />
          </Box>
        ) : revisions.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant='h6' color='text.secondary'>
              {t('No revision history found')}
            </Typography>
          </Box>
        ) : (
          <TableContainer component={Paper}>
            <Table dir={isRTL ? 'rtl' : 'ltr'}>
              <TableHead>
                <TableRow>
                  <TableCell>{t('Operation')}</TableCell>
                  <TableCell>{t('Field')}</TableCell>
                  <TableCell>{t('Previous Value')}</TableCell>
                  <TableCell>{t('New Value')}</TableCell>
                  <TableCell>{t('Modified By')}</TableCell>
                  <TableCell>{t('Date')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {revisions.map(revision => (
                  <TableRow key={revision._id}>
                    <TableCell>
                      <Chip
                        label={revision.operation.toUpperCase()}
                        color={getOperationColor(revision.operation) as any}
                        size='small'
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant='body2'>{revision.fieldName || t('All Fields')}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography
                        variant='body2'
                        sx={{
                          backgroundColor:
                            revision.operation === 'edit'
                              ? theme => (theme.palette.mode === 'dark' ? 'rgba(244, 67, 54, 0.15)' : '#ffebee')
                              : 'transparent',
                          p: 0.5,
                          borderRadius: 1,
                          fontSize: '0.8125rem',
                          maxWidth: '200px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          color:
                            revision.operation === 'edit'
                              ? theme => (theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.9)' : 'inherit')
                              : 'inherit'
                        }}
                      >
                        {revision.operation === 'create'
                          ? '-'
                          : revision.operation === 'delete'
                          ? t('Existed')
                          : formatFieldValue(revision.fieldName || '', revision.previousValue)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography
                        variant='body2'
                        sx={{
                          backgroundColor: theme => {
                            if (revision.operation === 'edit' || revision.operation === 'create') {
                              return theme.palette.mode === 'dark' ? 'rgba(76, 175, 80, 0.15)' : '#e8f5e8'
                            } else if (revision.operation === 'delete') {
                              return theme.palette.mode === 'dark' ? 'rgba(244, 67, 54, 0.15)' : '#ffebee'
                            }
                            return 'transparent'
                          },
                          p: 0.5,
                          borderRadius: 1,
                          fontSize: '0.8125rem',
                          maxWidth: '200px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          color: theme => {
                            if (
                              revision.operation === 'edit' ||
                              revision.operation === 'create' ||
                              revision.operation === 'delete'
                            ) {
                              return theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.9)' : 'inherit'
                            }
                            return 'inherit'
                          }
                        }}
                      >
                        {revision.operation === 'create'
                          ? t('Initial Data')
                          : revision.operation === 'delete'
                          ? t('Deleted Status')
                          : formatFieldValue(revision.fieldName || '', revision.currentValue)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant='body2'>{getUserName(revision.modifiedBy)}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant='body2'>{formatDate(revision.modificationDate)}</Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DialogContent>

      <DialogActions sx={{ justifyContent: 'center', p: 3 }}>
        <Button
          onClick={toggle}
          variant='outlined'
          color='inherit'
          sx={{
            color: theme => (theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.7)' : '#888'),
            borderColor: theme => (theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.3)' : '#888'),
            '&:hover': {
              backgroundColor: theme => (theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.08)' : '#f5f5f5'),
              borderColor: theme => (theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.5)' : '#888')
            }
          }}
        >
          {t('Close')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ProjectHistoryModal

import { FC, useEffect, useMemo, useState } from 'react'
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
import { useTranslation } from 'react-i18next'
import Icon from 'src/@core/components/icon'
import FallbackSpinner from 'src/@core/components/spinner'
import useRevisionStore from 'src/store/useRevisionStore'
import { IRevision, MeetingStatusOptions } from 'src/types'

interface Props {
  open: boolean
  toggle: () => void
  meetingId: string
  meetingTitle: string
}

const MeetingHistoryModal: FC<Props> = ({ open, toggle, meetingId, meetingTitle }) => {
  const { t, i18n } = useTranslation()
  const { getEntityHistory, loading } = useRevisionStore()
  const [revisions, setRevisions] = useState<IRevision[]>([])

  // Force Arabic locale with the **Gregorian** calendar (not Hijri)
  // Example output: ٢٤ أغسطس ٢٠٢٥، ٠٣:٤٥ م
  const arabicGregorianDateTime = useMemo(
    () =>
      new Intl.DateTimeFormat('ar-EG-u-ca-gregory', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }),
    []
  )

  const arabicGregorianDateOnly = useMemo(
    () =>
      new Intl.DateTimeFormat('ar-EG-u-ca-gregory', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      }),
    []
  )

  const arabicGregorianTimeOnly = useMemo(
    () =>
      new Intl.DateTimeFormat('ar-EG-u-ca-gregory', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }),
    []
  )

  useEffect(() => {
    if (open && meetingId) {
      fetchHistory()
    }
  }, [open, meetingId])

  // Force re-render when language changes
  useEffect(() => {
    // This will trigger a re-render when the language changes
  }, [i18n.language])

  const fetchHistory = async () => {
    const history = await getEntityHistory('Meeting', meetingId)
    setRevisions(history)
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return t('N/A')
    const date = new Date(dateString)
    if (isNaN(date.getTime())) return t('N/A')
    
    // Use appropriate locale based on current language
    if (i18n.language === 'ar') {
      return arabicGregorianDateTime.format(date)
    } else {
      // Use English date format
      return date.toLocaleDateString('en-US', {
        day: '2-digit',
        month: 'long', 
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      })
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
      case 'isDeleted':
        return value ? t('Deleted') : t('Not Deleted')
      case 'status': {
        const meetingStatus = MeetingStatusOptions.find(opt => opt.value === value)
        return meetingStatus ? meetingStatus.label : value || t('N/A')
      }
      case 'date': {
        if (!value) return t('N/A')
        const d = new Date(value)
        if (isNaN(d.getTime())) return t('N/A')
        
        if (i18n.language === 'ar') {
          return arabicGregorianDateOnly.format(d)
        } else {
          return d.toLocaleDateString('en-US', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
          })
        }
      }
      case 'startTime':
      case 'endTime': {
        if (!value) return t('N/A')
        try {
          const [hours, minutes] = String(value).split(':')
          const time = new Date()
          time.setHours(parseInt(hours), parseInt(minutes))
          
          if (i18n.language === 'ar') {
            return arabicGregorianTimeOnly.format(time)
          } else {
            return time.toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: true
            })
          }
        } catch {
          return value
        }
      }
      case 'createdAt':
      case 'updatedAt': {
        if (!value) return t('N/A')
        const d = new Date(value)
        if (isNaN(d.getTime())) return t('N/A')
        
        if (i18n.language === 'ar') {
          return arabicGregorianDateOnly.format(d)
        } else {
          return d.toLocaleDateString('en-US', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
          })
        }
      }
      case 'title':
      case 'purpose':
        if (typeof value === 'object' && value) {
          if (i18n.language === 'ar') {
            return value.ar || value.en || t('N/A')
          } else {
            return value.en || value.ar || t('N/A')
          }
        }
        return value || t('N/A')
      case 'organizerId':
      case 'createdBy':
      case 'modifiedBy':
        if (typeof value === 'object' && value) {
          if (i18n.language === 'ar') {
            return value.nameAr || value.nameEn || value.email || value._id || t('N/A')
          } else {
            return value.nameEn || value.nameAr || value.email || value._id || t('N/A')
          }
        }
        return value || t('N/A')
      case 'locationId':
        if (typeof value === 'object' && value) {
          return value.nameAr || value.nameEn || value._id || t('N/A')
        }
        return value || t('N/A')
      case 'projectId':
        return value || t('N/A')
      case 'meetingAgenda':
        if (Array.isArray(value)) {
          return `${value.length} ${t('agenda items')}`
        }
        return value || t('No agenda')
      case 'discussion_subjects':
        if (Array.isArray(value)) {
          return `${value.length} ${t('discussion subjects')}`
        }
        return value || t('No discussion subjects')
      case 'participants':
        if (Array.isArray(value)) {
          const confirmed = value.filter(p => p.status === 'confirmed').length
          return `${confirmed}/${value.length} ${t('participants confirmed')}`
        }
        return value || t('No participants')
      case 'previousProcesses':
        if (Array.isArray(value)) {
          return `${value.length} ${t('previous processes')}`
        }
        return value || t('No previous processes')
      case 'processes':
        if (Array.isArray(value)) {
          return `${value.length} ${t('processes')}`
        }
        return value || t('No processes')
      default:
        return typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)
    }
  }

  const getUserName = (modifiedBy: any) => {
    if (typeof modifiedBy === 'object' && modifiedBy) {
      // Use appropriate name based on current language
      if (i18n.language === 'ar') {
        return modifiedBy.nameAr || modifiedBy.nameEn || modifiedBy.username || modifiedBy.email
      } else {
        return modifiedBy.nameEn || modifiedBy.nameAr || modifiedBy.username || modifiedBy.email
      }
    }
    return t('System')
  }

  const getFieldDisplayName = (fieldName: string) => {
    switch (fieldName) {
      case 'title':
        return t('Meeting Title')
      case 'purpose':
        return t('Meeting Purpose')
      case 'date':
        return t('Meeting Date')
      case 'startTime':
        return t('Start Time')
      case 'endTime':
        return t('End Time')
      case 'status':
        return t('Meeting Status')
      case 'organizerId':
        return t('Organizer')
      case 'locationId':
        return t('Location')
      case 'projectId':
        return t('Project')
      case 'meetingAgenda':
        return t('Meeting Agenda')
      case 'discussion_subjects':
        return t('Discussion Subjects')
      case 'participants':
        return t('Participants')
      case 'previousProcesses':
        return t('Previous Processes')
      case 'processes':
        return t('Processes')
      case 'isDeleted':
        return t('Deleted Status')
      case 'createdAt':
        return t('Created Date')
      case 'updatedAt':
        return t('Updated Date')
      case 'createdBy':
        return t('Created By')
      case 'modifiedBy':
        return t('Modified By')
      default:
        return fieldName?.charAt(0).toUpperCase() + fieldName?.slice(1) || t('Field')
    }
  }

  return (
    <Dialog fullWidth maxWidth='lg' open={open} onClose={toggle}>
      <DialogTitle sx={{ textAlign: 'center', fontSize: '1.5rem !important', position: 'relative' }}>
        <Icon icon='tabler:history' style={{ marginRight: 8 }} />
        {t('Meeting History')}: {meetingTitle}
        <IconButton
          onClick={toggle}
          sx={{
            position: 'absolute',
            right: 8,
            top: 8,
            color: 'text.secondary'
          }}
        >
          <Icon icon='tabler:x' />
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
            <Table>
              <TableHead>
                <TableRow key={i18n.language}>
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
                        label={t(revision.operation.toUpperCase())}
                        color={getOperationColor(revision.operation) as any}
                        size='small'
                        icon={<Icon icon={getOperationIcon(revision.operation)} />}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant='body2'>
                        {getFieldDisplayName(revision.fieldName || t('All Fields'))}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography
                        variant='body2'
                        sx={{
                          backgroundColor: revision.operation === 'edit' ? 'error.light' : 'transparent',
                          p: 0.5,
                          borderRadius: 1,
                          fontSize: '0.8125rem',
                          maxWidth: '220px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          color: 'text.primary'
                        }}
                        title={
                          revision.operation === 'create'
                            ? '-'
                            : revision.operation === 'delete'
                            ? String(t('Existed'))
                            : String(formatFieldValue(revision.fieldName || '', revision.previousValue))
                        }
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
                          backgroundColor:
                            revision.operation === 'edit'
                              ? 'success.light'
                              : revision.operation === 'create'
                              ? 'success.light'
                              : revision.operation === 'delete'
                              ? 'error.light'
                              : 'transparent',
                          p: 0.5,
                          borderRadius: 1,
                          fontSize: '0.8125rem',
                          maxWidth: '220px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          color: 'text.primary'
                        }}
                        title={
                          revision.operation === 'create'
                            ? String(t('Initial Data'))
                            : revision.operation === 'delete'
                            ? String(t('Deleted'))
                            : String(formatFieldValue(revision.fieldName || '', revision.currentValue))
                        }
                      >
                        {revision.operation === 'create'
                          ? t('Initial Data')
                          : revision.operation === 'delete'
                          ? t('Deleted')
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
            color: '#888',
            borderColor: '#888',
            '&:hover': {
              backgroundColor: '#f5f5f5',
              borderColor: '#888'
            }
          }}
        >
          {t('Close')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default MeetingHistoryModal

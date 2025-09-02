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
import { useTranslation } from 'react-i18next'
import Icon from 'src/@core/components/icon'
import CloseIcon from '@mui/icons-material/Close'
import FallbackSpinner from 'src/@core/components/spinner'
import useRevisionStore from 'src/store/useRevisionStore'
import { IRevision } from 'src/types'

interface Props {
  open: boolean
  toggle: () => void
  documentId: string
  documentName: string
}

const DocumentHistoryModal: FC<Props> = ({ open, toggle, documentId, documentName }) => {
  const { t, i18n } = useTranslation()
  const { getEntityHistory, loading } = useRevisionStore()
  const [revisions, setRevisions] = useState<IRevision[]>([])

  useEffect(() => {
    if (open && documentId) {
      fetchHistory()
    }
  }, [open, documentId])

  const fetchHistory = async () => {
    const history = await getEntityHistory('FileSystemItem', documentId)
    setRevisions(history)
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const locale = i18n.language === 'ar' ? 'ar-SA' : 'en-US'
    
    return date.toLocaleDateString(locale, {
      calendar: 'gregory', // Georgian calendar
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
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
    if (value === null || value === undefined) return '-'
    if (typeof value === 'boolean') return value ? t('Yes') : t('No')
    if (typeof value === 'string' && value.trim() === '') return '-'
    return String(value)
  }

  const isImageUrl = (url: string) => {
    if (!url || typeof url !== 'string') return false
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg']
    const lowerUrl = url.toLowerCase()
    return imageExtensions.some(ext => lowerUrl.includes(ext))
  }

  const renderFieldValue = (fieldName: string, value: any, isCurrentValue = true) => {
    // Handle null/undefined/empty values
    if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '')) {
      // For fileUrl field, show a special message for previous values when they're empty
      if (fieldName === 'fileUrl' && !isCurrentValue) {
        return (
          <Typography variant='body2' color='text.secondary' sx={{ fontStyle: 'italic' }}>
            {t('No previous file')}
          </Typography>
        )
      }
      return <Typography variant='body2' color={isCurrentValue ? 'text.primary' : 'text.secondary'}>-</Typography>
    }
    
    if (typeof value === 'boolean') {
      return <Typography variant='body2' color={isCurrentValue ? 'text.primary' : 'text.secondary'}>{value ? t('Yes') : t('No')}</Typography>
    }

    // Special handling for fileUrl field with images
    if (fieldName === 'fileUrl' && isImageUrl(String(value))) {
      return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, maxWidth: 200 }}>
          <img
            src={String(value)}
            alt={isCurrentValue ? t('Current Image') : t('Previous Image')}
            style={{
              maxWidth: '100%',
              maxHeight: '100px',
              objectFit: 'contain',
              borderRadius: '4px',
              border: '1px solid #e0e0e0'
            }}
            onError={(e) => {
              // Fallback to text if image fails to load
              e.currentTarget.style.display = 'none'
              const nextSibling = e.currentTarget.nextSibling as HTMLElement
              if (nextSibling) {
                nextSibling.style.display = 'block'
              }
            }}
          />
          <Typography 
            variant='caption' 
            color='text.secondary' 
            sx={{ 
              wordBreak: 'break-all', 
              fontSize: '0.7rem',
              display: 'none' // Initially hidden, shown if image fails
            }}
          >
            {String(value)}
          </Typography>
        </Box>
      )
    }

    return <Typography variant='body2' color={isCurrentValue ? 'text.primary' : 'text.secondary'}>{String(value)}</Typography>
  }

  const getFieldDisplayName = (fieldName: string) => {
    const fieldMappings: { [key: string]: string } = {
      name: t('Name'),
      nameAr: t('Name (Arabic)'),
      nameEn: t('Name (English)'),
      documentNumber: t('Document Number'),
      notes: t('Notes'),
      type: t('Type'),
      parentId: t('Parent Folder'),
      path: t('Path'),
      mimeType: t('File Type'),
      size: t('File Size'),
      originalName: t('Original Filename'),
      fileUrl: t('File URL'),
      isPublic: t('Public Access'),
      projectId: t('Project')
    }
    return fieldMappings[fieldName] || fieldName
  }

  return (
    <Dialog open={open} onClose={toggle} maxWidth='lg' fullWidth>
      <DialogTitle>
        <Box display='flex' alignItems='center' justifyContent='space-between'>
          <Typography variant='h6'>{t('Document History - {{documentName}}', { documentName })}</Typography>
          <IconButton onClick={toggle} size='small'>
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>
      <DialogContent>
        {loading ? (
          <Box display='flex' justifyContent='center' alignItems='center' minHeight={200}>
            <FallbackSpinner />
          </Box>
        ) : revisions.length === 0 ? (
          <Box display='flex' flexDirection='column' alignItems='center' justifyContent='center' minHeight={200}>
            <Icon icon='tabler:history' fontSize={80} color='action' />
            <Typography variant='h6' sx={{ mt: 2, mb: 1 }}>
              {t('No History Available')}
            </Typography>
            <Typography variant='body2' color='text.secondary'>
              {t('This document has no revision history yet.')}
            </Typography>
          </Box>
        ) : (
          <Box>
            <Typography variant='body2' color='text.secondary' sx={{ mb: 2 }}>
              {t('Document revision history ({{count}} changes)', { count: revisions.length })}
            </Typography>

            <Paper sx={{ overflow: 'hidden' }}>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>{t('Operation')}</TableCell>
                      <TableCell>{t('Field')}</TableCell>
                      <TableCell>{t('Previous Value')}</TableCell>
                      <TableCell>{t('Current Value')}</TableCell>
                      <TableCell>{t('Modified Date')}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {revisions.map(revision => (
                      <TableRow key={revision._id} hover>
                        <TableCell>
                          <Box display='flex' alignItems='center' gap={1}>
                            {/* <Icon icon={getOperationIcon(revision.operation)} fontSize={20} /> */}
                            <Chip
                              label={t(revision.operation.charAt(0).toUpperCase() + revision.operation.slice(1))}
                              color={getOperationColor(revision.operation) as any}
                              size='small'
                            />
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography variant='body2' fontWeight='medium'>
                            {getFieldDisplayName(revision.fieldName || '')}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          {renderFieldValue(revision.fieldName || '', revision.previousValue, false)}
                        </TableCell>
                        <TableCell>
                          {renderFieldValue(revision.fieldName || '', revision.currentValue, true)}
                        </TableCell>
                        <TableCell>
                          <Typography variant='body2'>{formatDate(revision.modificationDate)}</Typography>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={toggle}>{t('Close')}</Button>
      </DialogActions>
    </Dialog>
  )
}

export default DocumentHistoryModal

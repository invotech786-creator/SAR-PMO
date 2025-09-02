import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  Box,
  Typography,
  Button,
  IconButton,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Tooltip,
  CircularProgress
} from '@mui/material'
import { Close as CloseIcon, Delete as DeleteIcon, Add as AddIcon } from '@mui/icons-material'
import { ReviewTableRow } from 'src/types/review'
import { deleteEvidenceReviewNote, createBulkEvidenceReviewNotes } from 'src/services/evidenceService'
import useProjectStore from 'src/store/useProjectStore'
import { showSuccessMessage, showErrorMessage } from 'src/components'
import { useTranslation } from 'react-i18next'
import { arabicNameOrNumberPattern, englishNameOrNumberPattern } from 'src/utils'

// Add CSS keyframes for spinner animation
const spinnerKeyframes = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`

// Inject the CSS
if (typeof document !== 'undefined') {
  const style = document.createElement('style')
  style.textContent = spinnerKeyframes
  document.head.appendChild(style)
}

interface SarNote {
  _id: string
  refNo: string
  pageNo: string
  contentAr: string
  contentEn: string
  responseAr: string
  responseEn: string | null
  responseAt: string
  status: string
  createdAt: string
  updatedAt: string
  revision: number
  createdBy: {
    nameAr: string
    nameEn: string
  }
}

interface Props {
  open: boolean
  onClose: () => void
  evidence: ReviewTableRow | null
  notes: SarNote[]
  evidenceReviewId?: string
  onSave: (updatedNotes: SarNote[]) => void
  onRefresh?: () => void
}

const SarEditModal: React.FC<Props> = ({ open, onClose, evidence, notes, evidenceReviewId, onSave, onRefresh }) => {
  const { t } = useTranslation()
  const { selectedProject } = useProjectStore()
  const [editedNotes, setEditedNotes] = useState<SarNote[]>([])
  const [commentsAr, setCommentsAr] = useState('')
  const [commentsEn, setCommentsEn] = useState('')
  const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<{ show: boolean; index: number; noteId: string } | null>(
    null
  )

  // Validation helper functions
  const validateArabicInput = (value: string): boolean => {
    return value === '' || arabicNameOrNumberPattern.test(value)
  }

  const validateEnglishInput = (value: string): boolean => {
    return value === '' || englishNameOrNumberPattern.test(value)
  }

  useEffect(() => {
    if (notes && notes.length > 0) {
      setEditedNotes([...notes])
    }
  }, [notes])

  const handleAddRow = () => {
    const newNote: SarNote = {
      _id: `temp_${Date.now()}`,
      refNo: '',
      pageNo: '',
      contentAr: '',
      contentEn: '',
      responseAr: '',
      responseEn: '',
      responseAt: new Date().toISOString(),
      status: 'closed',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      revision: editedNotes.length + 1,
      createdBy: {
        nameAr: '',
        nameEn: ''
      }
    }
    setEditedNotes([...editedNotes, newNote])
  }

  const handleDeleteRow = async (index: number) => {
    const noteToDelete = editedNotes[index]

    // Don't delete temporary notes (they haven't been saved to the server yet)
    if (noteToDelete._id.startsWith('temp_')) {
      const updatedNotes = editedNotes.filter((_, i) => i !== index)
      setEditedNotes(updatedNotes)
      return
    }

    // Show confirmation dialog
    setShowDeleteConfirm({ show: true, index, noteId: noteToDelete._id })
  }

  const handleConfirmDelete = async () => {
    if (!showDeleteConfirm) return

    const { index, noteId } = showDeleteConfirm
    setDeletingNoteId(noteId)

    try {
      const success = await deleteEvidenceReviewNote(noteId)

      if (success) {
        showSuccessMessage(t('Note deleted successfully'))
        const updatedNotes = editedNotes.filter((_, i) => i !== index)
        setEditedNotes(updatedNotes)

        // Call refresh callback to update parent component
        if (onRefresh) {
          onRefresh()
        }
      } else {
        showErrorMessage(t('Failed to delete note'))
      }
    } catch (error) {
      showErrorMessage(t('Failed to delete note'))
      console.error('Error deleting note:', error)
    } finally {
      setDeletingNoteId(null)
      setShowDeleteConfirm(null)
    }
  }

  const handleCancelDelete = () => {
    setShowDeleteConfirm(null)
  }

  const handleUpdateNote = (index: number, field: keyof SarNote, value: any) => {
    const updatedNotes = [...editedNotes]
    updatedNotes[index] = { ...updatedNotes[index], [field]: value }
    setEditedNotes(updatedNotes)
  }

  const handleSave = async () => {
    if (!selectedProject || !selectedProject._id) {
      showErrorMessage(t('Please select a project first'))
      return
    }

    if (!evidence || !evidence.id) {
      showErrorMessage(t('Evidence information is missing'))
      return
    }

    if (!evidenceReviewId) {
      showErrorMessage(t('Evidence review ID is missing'))
      return
    }

    setSaving(true)

    try {
      // Filter out notes that have actual content (at least one field filled)
      const validNotes = editedNotes.filter(
        note => note.refNo || note.pageNo || note.contentAr || note.contentEn || note.responseAr || note.status
      )

      if (validNotes.length === 0) {
        showErrorMessage(t('Please fill in at least one field in the notes'))
        setSaving(false)
        return
      }

      // Transform notes to the bulk API format
      const notes = validNotes.map(note => ({
        ...(note._id.startsWith('temp_') ? {} : { id: note._id }), // Only include id for existing notes
        evidenceId: evidence.id,
        evidenceReviewId: evidenceReviewId,
        refNo: note.refNo || '',
        pageNo: note.pageNo || '',
        contentAr: note.contentAr || '',
        contentEn: note.contentEn || '',
        responseAr: note.responseAr || '',
        responseEn: note.responseEn || '',
        status: note.status || '',
        revision: note.revision || 1
      }))

      // Prepare the bulk request
      const bulkRequest = {
        notes,
        commentAr: commentsAr || '',
        commentEn: commentsEn || ''
      }

      const result = await createBulkEvidenceReviewNotes(bulkRequest)

      if (result) {
        showSuccessMessage(`${t('Successfully updated')} ${validNotes.length} ${t('SAR note(s)')}`)
        // Call the legacy callback for compatibility
        onSave(editedNotes)
        // Call refresh callback to update parent component
        if (onRefresh) {
          onRefresh()
        }
        onClose()
      } else {
        showErrorMessage(t('Failed to save SAR notes. Please try again.'))
      }
    } catch (error) {
      console.error('Error saving SAR notes:', error)
      showErrorMessage(t('Failed to save SAR notes. Please try again.'))
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    setEditedNotes([...notes])
    setCommentsAr('')
    setCommentsEn('')
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth='xl'
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 2,
          maxHeight: '90vh'
        }
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid',
          borderColor: 'divider',
          pb: 2
        }}
      >
        <Typography variant='body1' sx={{ fontWeight: 'bold', fontSize: '1.25rem' }}>
          {t('The Details')}
        </Typography>
        <IconButton onClick={onClose} size='small'>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 3 }}>
        {/* Comments Section */}
        <Box sx={{ mb: 3 }}>
          <Typography variant='body2' sx={{ mb: 2, fontWeight: 'medium', color: 'text.secondary' }}>
            {t('Comments')}
          </Typography>

          {/* Arabic Comments */}
          <Box sx={{ mb: 2 }}>
            <Typography variant='body2' sx={{ mb: 1, fontWeight: 'medium' }}>
              {t('Comments (Arabic)')}
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={3}
              placeholder={t('Write comments in Arabic here')}
              value={commentsAr}
              onChange={e => {
                if (validateArabicInput(e.target.value)) {
                  setCommentsAr(e.target.value)
                }
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 1
                }
              }}
            />
          </Box>

          {/* English Comments */}
          <Box>
            <Typography variant='body2' sx={{ mb: 1, fontWeight: 'medium' }}>
              {t('Comments (English)')}
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={3}
              placeholder={t('Write your comments here in English')}
              value={commentsEn}
              onChange={e => {
                if (validateEnglishInput(e.target.value)) {
                  setCommentsEn(e.target.value)
                }
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 1
                }
              }}
            />
          </Box>
        </Box>

        {/* Table Section */}
        <Box sx={{ border: '1px solid #e0e0e0', borderRadius: 1, overflow: 'hidden' }}>
          {/* Table Header */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: '60px 1fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr 60px',
              gap: 2,
              p: 2,
              backgroundColor: '#f8f9fa',
              borderBottom: '1px solid #e0e0e0'
            }}
          >
            <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center' }}></Typography>
            <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center' }}>
              {t('The condition')}
            </Typography>
            <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center' }}>
              {t('Response from Al-Yamamah (Arabic)')}
            </Typography>
            <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center' }}>
              {t('Response from Al-Yamamah (English)')}
            </Typography>
            <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center' }}>
              {t('Version number')}
            </Typography>
            <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center' }}>
              {t('Comment (Arabic)')}
            </Typography>
            <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center' }}>
              {t('Comment (English)')}
            </Typography>
            <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center' }}>
              {t('Page number')}
            </Typography>
            <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center' }}>
              {t('Reference')}
            </Typography>
            <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center' }}>
              #
            </Typography>
          </Box>

          {/* Table Rows */}
          {editedNotes.map((note, index) => (
            <Box
              key={note._id}
              sx={{
                display: 'grid',
                gridTemplateColumns: '60px 1fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr 60px',
                gap: 2,
                p: 2,
                borderBottom: index < editedNotes.length - 1 ? '1px solid #e0e0e0' : 'none',
                alignItems: 'center'
              }}
            >
              {/* Delete button */}
              <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                <Tooltip title={t('Delete row')}>
                  <IconButton
                    size='small'
                    onClick={() => handleDeleteRow(index)}
                    disabled={deletingNoteId === note._id}
                    sx={{
                      color: 'error.main',
                      '&:hover': {
                        backgroundColor: 'error.light',
                        color: 'white'
                      },
                      '&:disabled': {
                        opacity: 0.6,
                        cursor: 'not-allowed'
                      }
                    }}
                  >
                    {deletingNoteId === note._id ? (
                      <Box
                        sx={{
                          width: 18,
                          height: 18,
                          border: '2px solid',
                          borderColor: 'error.main',
                          borderTopColor: 'transparent',
                          borderRadius: '50%',
                          animation: 'spin 1s linear infinite'
                        }}
                      />
                    ) : (
                      <DeleteIcon sx={{ fontSize: 18 }} />
                    )}
                  </IconButton>
                </Tooltip>
              </Box>

              {/* the condition */}
              <FormControl size='small' fullWidth>
                <Select
                  value={note.status}
                  onChange={e => handleUpdateNote(index, 'status', e.target.value)}
                  sx={{ fontSize: '0.8rem' }}
                >
                  <MenuItem value='closed'>{t('closed')}</MenuItem>
                  <MenuItem value='open'>{t('open')}</MenuItem>
                </Select>
              </FormControl>

              {/* Response from Al-Yamamah (Arabic) */}
              <TextField
                size='small'
                value={note.responseAr}
                onChange={e => {
                  if (validateArabicInput(e.target.value)) {
                    handleUpdateNote(index, 'responseAr', e.target.value)
                  }
                }}
                sx={{ fontSize: '0.8rem' }}
                multiline
                rows={2}
                placeholder={t('Arabic response placeholder')}
              />

              {/* Response from Al-Yamamah (English) */}
              <TextField
                size='small'
                value={note.responseEn || ''}
                onChange={e => {
                  if (validateEnglishInput(e.target.value)) {
                    handleUpdateNote(index, 'responseEn', e.target.value)
                  }
                }}
                sx={{ fontSize: '0.8rem' }}
                multiline
                rows={2}
                placeholder={t('Response in English')}
              />

              {/* Version number */}
              <FormControl size='small' fullWidth>
                <Select
                  value={note.revision}
                  onChange={e => handleUpdateNote(index, 'revision', e.target.value)}
                  sx={{ fontSize: '0.8rem' }}
                >
                  <MenuItem value={1}>1</MenuItem>
                  <MenuItem value={2}>2</MenuItem>
                  <MenuItem value={3}>3</MenuItem>
                  <MenuItem value={4}>4</MenuItem>
                  <MenuItem value={5}>5</MenuItem>
                </Select>
              </FormControl>

              {/* Comment (Arabic) */}
              <TextField
                size='small'
                value={note.contentAr}
                onChange={e => {
                  if (validateArabicInput(e.target.value)) {
                    handleUpdateNote(index, 'contentAr', e.target.value)
                  }
                }}
                sx={{ fontSize: '0.8rem' }}
                multiline
                rows={2}
                placeholder={t('Arabic comment placeholder')}
              />

              {/* Comment (English) */}
              <TextField
                size='small'
                value={note.contentEn || ''}
                onChange={e => {
                  if (validateEnglishInput(e.target.value)) {
                    handleUpdateNote(index, 'contentEn', e.target.value)
                  }
                }}
                sx={{ fontSize: '0.8rem' }}
                multiline
                rows={2}
                placeholder={t('Comment in English')}
              />

              {/* Page number */}
              <TextField
                size='small'
                value={note.pageNo}
                onChange={e => handleUpdateNote(index, 'pageNo', e.target.value)}
                sx={{ fontSize: '0.8rem' }}
              />

              {/* Reference */}
              <TextField
                size='small'
                value={note.refNo}
                onChange={e => handleUpdateNote(index, 'refNo', e.target.value)}
                sx={{ fontSize: '0.8rem' }}
              />

              {/* Row number */}
              <Typography variant='body2' sx={{ textAlign: 'center', fontSize: '0.8rem' }}>
                {index + 1}
              </Typography>
            </Box>
          ))}

          {/* Add new row button */}
          <Box sx={{ p: 2, textAlign: 'center', borderTop: '1px solid #e0e0e0' }}>
            <Button
              variant='outlined'
              startIcon={<AddIcon />}
              onClick={handleAddRow}
              sx={{
                borderRadius: 1,
                textTransform: 'none',
                borderColor: '#00778B',
                color: '#00778B',
                '&:hover': {
                  borderColor: '#005a6b',
                  backgroundColor: '#f0f8f9'
                }
              }}
            >
              {t('Add New Row')}
            </Button>
          </Box>
        </Box>

        {/* Action Buttons */}
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 3 }}>
          <Button
            variant='outlined'
            onClick={handleCancel}
            sx={{
              borderRadius: 2,
              textTransform: 'none',
              px: 4,
              py: 1.5
            }}
          >
            {t('Cancel')}
          </Button>
          <Button
            variant='contained'
            onClick={handleSave}
            disabled={saving}
            sx={{
              backgroundColor: '#00778B',
              color: 'white',
              borderRadius: 2,
              textTransform: 'none',
              px: 4,
              py: 1.5,
              '&:hover': {
                backgroundColor: '#005a6b'
              },
              '&:disabled': {
                backgroundColor: '#ccc',
                color: '#666'
              }
            }}
          >
            {saving ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <CircularProgress size={16} color='inherit' />
                {t('Saving...')}
              </Box>
            ) : (
              t('Save')
            )}
          </Button>
        </Box>

        {/* Delete Confirmation Dialog */}
        {showDeleteConfirm && (
          <Box
            sx={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999
            }}
          >
            <Box
              sx={{
                backgroundColor: 'white',
                borderRadius: 2,
                p: 3,
                maxWidth: 400,
                width: '90%',
                textAlign: 'center'
              }}
            >
              <Typography variant='h6' sx={{ mb: 2, fontWeight: 'bold' }}>
                {t('Confirm Delete')}
              </Typography>
              <Typography variant='body1' sx={{ mb: 3, color: 'text.secondary' }}>
                {t('Are you sure you want to delete this note? This action cannot be undone.')}
              </Typography>
              <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2 }}>
                <Button
                  variant='outlined'
                  onClick={handleCancelDelete}
                  disabled={deletingNoteId === showDeleteConfirm.noteId}
                  sx={{
                    borderRadius: 2,
                    textTransform: 'none',
                    px: 3,
                    py: 1
                  }}
                >
                  {t('Cancel')}
                </Button>
                <Button
                  variant='contained'
                  color='error'
                  onClick={handleConfirmDelete}
                  disabled={deletingNoteId === showDeleteConfirm.noteId}
                  sx={{
                    borderRadius: 2,
                    textTransform: 'none',
                    px: 3,
                    py: 1
                  }}
                >
                  {deletingNoteId === showDeleteConfirm.noteId ? t('Deleting...') : t('Delete')}
                </Button>
              </Box>
            </Box>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default SarEditModal

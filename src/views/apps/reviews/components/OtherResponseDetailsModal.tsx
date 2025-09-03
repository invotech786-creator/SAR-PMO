import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  Button,
  TextField,
  IconButton,
  FormControl,
  Select,
  MenuItem,
  Divider,
  CircularProgress
} from '@mui/material'
import { Close as CloseIcon, CloudUpload as CloudUploadIcon } from '@mui/icons-material'
import { ReviewTableRow } from 'src/types/review'
import { fetchEvidenceReviewAttachmentTypes, createEvidenceReview } from 'src/services/evidenceService'
import { useProjectStore } from 'src/store'
import { showSuccessMessage, showErrorMessage } from 'src/components'
import { ErrorMessage } from 'src/components'
import { useTranslation } from 'react-i18next'

interface Props {
  open: boolean
  onClose: () => void
  evidence: ReviewTableRow | null
  onEvidenceRefresh?: () => void
}

const OtherResponseDetailsModal: React.FC<Props> = ({ open, onClose, evidence, onEvidenceRefresh }) => {
  const { t, i18n } = useTranslation()
  const { selectedProject } = useProjectStore()
  const [detailsAr, setDetailsAr] = useState('')
  const [detailsEn, setDetailsEn] = useState('')
  const [selectedOption, setSelectedOption] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [attachmentTypes, setAttachmentTypes] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  // Fetch attachment types when modal opens
  useEffect(() => {
    if (open) {
      fetchAttachmentTypes()
    }
  }, [open])

  const fetchAttachmentTypes = async () => {
    setLoading(true)
    try {
      const types = await fetchEvidenceReviewAttachmentTypes()
      setAttachmentTypes(types)
    } catch (error) {
      console.error('Error fetching attachment types:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      // Define allowed file types
      const allowedTypes = ['.jpg', '.jpeg', '.png', '.pdf', '.zip', '.rar', '.xls', '.xlsx', '.csv']
      const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase()

      if (!allowedTypes.includes(fileExtension)) {
        showErrorMessage(
          t('Invalid file type. Only JPG, PNG, PDF, ZIP, RAR, XLS, XLSX, and CSV files are allowed.')
        )
        // Reset the input
        event.target.value = ''
        return
      }

      setSelectedFile(file)
    }
  }

  const handleSave = async () => {
    // Validate required fields and character limits
    if (!detailsAr.trim()) {
      showErrorMessage(t('Please enter Arabic response details'))
      return
    }

    if (detailsAr.length < 3) {
      showErrorMessage(t('Arabic response details must be at least 3 characters'))
      return
    }

    if (detailsAr.length > 500) {
      showErrorMessage(t('Arabic response details cannot exceed 500 characters'))
      return
    }

    if (!detailsEn.trim()) {
      showErrorMessage(t('Please enter English response details'))
      return
    }

    if (detailsEn.length < 3) {
      showErrorMessage(t('English response details must be at least 3 characters'))
      return
    }

    if (detailsEn.length > 500) {
      showErrorMessage(t('English response details cannot exceed 500 characters'))
      return
    }

    if (!selectedOption) {
      showErrorMessage(t('Please select an attachment type'))
      return
    }

    if (!evidence?.id) {
      showErrorMessage(t('Evidence ID is required'))
      return
    }

    if (!selectedProject?._id) {
      showErrorMessage(t('No project selected'))
      return
    }

    setSaving(true)
    try {
      const requestData = {
        evidenceId: evidence.id,
        responseAr: detailsAr.trim(),
        responseEn: detailsEn.trim(),
        responseAttachment: selectedFile || undefined,
        evidenceReviewAttachmentTypeId: selectedOption
      }

      const success = await createEvidenceReview(requestData)

      if (success) {
        showSuccessMessage(t('Evidence review created successfully'))
        // Reset form and close modal
        setDetailsAr('')
        setDetailsEn('')
        setSelectedOption('')
        setSelectedFile(null)
        onClose()

        // Refresh evidence data in parent modal
        if (onEvidenceRefresh) {
          onEvidenceRefresh()
        }
      } else {
        showErrorMessage(t('Failed to create evidence review'))
      }
    } catch (error) {
      console.error('Error creating evidence review:', error)
      showErrorMessage(t('An error occurred while creating the evidence review'))
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    // Reset form
    setDetailsAr('')
    setDetailsEn('')
    setSelectedOption('')
    setSelectedFile(null)
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={handleCancel}
      maxWidth='sm'
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 2,
          maxHeight: '100vh',
          minHeight: '100vh',
          overflow: 'hidden',
          width: '500px',
          maxWidth: '500px'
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
          pb: 2,
          pt: 3,
          px: 3,
          fontWeight: 'bold',
          color: 'text.primary',
          fontSize: '1.25rem'
        }}
      >
        {t('Response details')}
        <IconButton onClick={handleCancel} size='medium' sx={{ color: 'text.secondary' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 0, overflow: 'auto' }}>
        <Box sx={{ p: 3 }}>
          {/* Details Section */}
          <Box sx={{ mb: 4 }}>
            <Typography variant='h6' sx={{ mb: 2, fontWeight: 'bold' }}>
              {t('Details')}
            </Typography>

            {/* Arabic Details */}
            <Box sx={{ mb: 3 }}>
              <Typography variant='body2' sx={{ mb: 1, fontWeight: 'medium' }}>
                {t('Details (Arabic) *')}
              </Typography>
              <TextField
                fullWidth
                multiline
                rows={4}
                placeholder={t('Write details in Arabic here')}
                value={detailsAr}
                onChange={e => {
                  const arabicRegex = /^[\u0600-\u06FF\s\u060C\u061B\u061F\u0640]*$/
                  if (arabicRegex.test(e.target.value) || e.target.value === '') {
                    setDetailsAr(e.target.value)
                  }
                }}
                disabled={saving}
                helperText={`${detailsAr.length}/500 ${t('characters')}`}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    backgroundColor: 'background.paper'
                  }
                }}
              />
              <ErrorMessage
                error={detailsAr.trim() !== '' && detailsAr.length < 3 ? t('Arabic response details must be at least 3 characters') : detailsAr.length > 500 ? t('Arabic response details cannot exceed 500 characters') : ''}
                touched={detailsAr.trim() !== ''}
              />
            </Box>

            {/* English Details */}
            <Box>
              <Typography variant='body2' sx={{ mb: 1, fontWeight: 'medium' }}>
                {t('Details (English) *')}
              </Typography>
              <TextField
                fullWidth
                multiline
                rows={4}
                placeholder={t('Write your details in English here')}
                value={detailsEn}
                onChange={e => setDetailsEn(e.target.value)}
                disabled={saving}
                helperText={`${detailsEn.length}/500 ${t('characters')}`}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    backgroundColor: 'background.paper'
                  }
                }}
              />
              <ErrorMessage
                error={detailsEn.trim() !== '' && detailsEn.length < 3 ? t('English response details must be at least 3 characters') : detailsEn.length > 500 ? t('English response details cannot exceed 500 characters') : ''}
                touched={detailsEn.trim() !== ''}
              />
            </Box>
          </Box>

          <Divider sx={{ my: 3 }} />

          {/* Dropdown Section */}
          <Box sx={{ mb: 4 }}>
            <Typography variant='h6' sx={{ mb: 2, fontWeight: 'bold' }}>
              {t('Attachment Type')}
            </Typography>
            <FormControl fullWidth>
              <Select
                value={selectedOption}
                onChange={e => setSelectedOption(e.target.value)}
                displayEmpty
                disabled={loading || saving}
                sx={{
                  borderRadius: 2,
                  '& .MuiOutlinedInput-root': {
                    backgroundColor: 'background.paper'
                  }
                }}
              >
                <MenuItem value=''>
                  <em>{loading ? t('Loading...') : t('Choose attachment type')}</em>
                </MenuItem>
                {attachmentTypes.map(type => (
                  <MenuItem key={type._id} value={type._id}>
                    {i18n.language === 'ar' ? (type.nameAr || type.nameEn) : (type.nameEn || type.nameAr)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          {/* Attachment Section */}
          <Box sx={{ mb: 4 }}>
            <Typography variant='h6' sx={{ mb: 2, fontWeight: 'bold' }}>
              {t('Attachment')}
            </Typography>
            <Typography variant='body2' color='text.secondary' sx={{ mb: 2 }}>
              {t('To upload multiple attachments compress them into one file')}
            </Typography>
            <Typography variant='body2' color='text.secondary' sx={{ mb: 2 }}>
              {t('To download more than one attachment, please compress them into one file (Zip, Rar)')}
            </Typography>

            <Box
              sx={{
                border: '2px dashed',
                borderColor: 'grey.300',
                borderRadius: 2,
                p: 4,
                textAlign: 'center',
                backgroundColor: 'grey.50',
                '&:hover': {
                  borderColor: 'primary.main',
                  backgroundColor: 'action.hover'
                }
              }}
            >
              <input
                type='file'
                id='file-upload-response'
                style={{ display: 'none' }}
                onChange={handleFileChange}
                accept='.jpg,.jpeg,.png,.pdf,.zip,.rar,.xls,.xlsx,.csv'
                disabled={saving}
              />
              <label htmlFor='file-upload-response'>
                <Box
                  sx={{
                    cursor: saving ? 'not-allowed' : 'pointer',
                    opacity: saving ? 0.6 : 1
                  }}
                >
                  <CloudUploadIcon
                    sx={{
                      fontSize: 48,
                      color: saving ? 'text.disabled' : 'primary.main',
                      mb: 2
                    }}
                  />
                  <Typography variant='h6' sx={{ fontWeight: 'bold', mb: 1 }}>
                    {t('Upload Attachment')}
                  </Typography>
                  <Typography variant='body2' color='text.secondary'>
                    {t('Click to select files or drag and drop')}
                  </Typography>
                  {selectedFile && (
                    <Typography
                      variant='body2'
                      color='primary.main'
                      sx={{
                        mt: 1,
                        wordBreak: 'break-word',
                        whiteSpace: 'normal',
                        maxWidth: '100%',
                        overflow: 'hidden',
                        textAlign: 'center'
                      }}
                    >
                      {t('Selected:')} {selectedFile.name}
                    </Typography>
                  )}
                </Box>
              </label>
            </Box>
          </Box>
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 3, borderTop: '1px solid', borderColor: 'divider' }}>
        <Button
          onClick={handleCancel}
          variant='outlined'
          disabled={saving}
          sx={{
            borderRadius: 2,
            textTransform: 'none',
            px: 4,
            py: 1.5,
            mr: 2,
            '&:disabled': {
              borderColor: '#cccccc',
              color: '#666666'
            }
          }}
        >
          {t('Cancel')}
        </Button>
        <Button
          onClick={handleSave}
          variant='contained'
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
              backgroundColor: '#cccccc',
              color: '#666666'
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
      </DialogActions>
    </Dialog>
  )
}

export default OtherResponseDetailsModal

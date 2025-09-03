import React, { useState } from 'react'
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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  InputAdornment,
  CircularProgress
} from '@mui/material'
import {
  Close as CloseIcon,
  Delete as DeleteIcon,
  Add as AddIcon,
  CloudUpload as CloudUploadIcon
} from '@mui/icons-material'
import { ReviewTableRow } from 'src/types/review'
import { createBulkEvidenceReviewNotes } from 'src/services/evidenceService'
import { showSuccessMessage, showErrorMessage } from 'src/components/toast'
import { ErrorMessage } from 'src/components'
import useProjectStore from 'src/store/useProjectStore'
import { useTranslation } from 'react-i18next'

interface FormRow {
  id: string
  condition: string
  responseAr: string
  responseEn: string
  versionNumber: string
  commentAr: string
  commentEn: string
  pageNumber: string
  reference: string
}

interface Props {
  open: boolean
  onClose: () => void
  evidence: ReviewTableRow | null
  evidenceReviewId: string
  onSaveSuccess: () => void
}

const EvidenceDetailsFormModal: React.FC<Props> = ({ open, onClose, evidence, evidenceReviewId, onSaveSuccess }) => {
  const { t } = useTranslation()
  const { selectedProject } = useProjectStore()
  const [commentsAr, setCommentsAr] = useState('')
  const [commentsEn, setCommentsEn] = useState('')
  const [rows, setRows] = useState<FormRow[]>([
    {
      id: '1',
      condition: '',
      responseAr: '',
      responseEn: '',
      versionNumber: '1',
      commentAr: '',
      commentEn: '',
      pageNumber: '',
      reference: ''
    }
  ])
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)

  const handleAddRow = () => {
    const newRow: FormRow = {
      id: (rows.length + 1).toString(),
      condition: '',
      responseAr: '',
      responseEn: '',
      versionNumber: (rows.length + 1).toString(),
      commentAr: '',
      commentEn: '',
      pageNumber: '',
      reference: ''
    }
    setRows([...rows, newRow])
  }

  const handleDeleteRow = (id: string) => {
    if (rows.length > 1) {
      const updatedRows = rows.filter(row => row.id !== id)
      // Reorder the IDs
      const reorderedRows = updatedRows.map((row, index) => ({
        ...row,
        id: (index + 1).toString(),
        versionNumber: (index + 1).toString()
      }))
      setRows(reorderedRows)
    }
  }

  const handleRowChange = (id: string, field: keyof FormRow, value: string) => {
    const updatedRows = rows.map(row => (row.id === id ? { ...row, [field]: value } : row))
    setRows(updatedRows)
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

    // Validate character limits for comments
    if (commentsAr.trim() !== '' && (commentsAr.length < 3 || commentsAr.length > 500)) {
      showErrorMessage(t('Arabic comments must be between 3-500 characters'))
      return
    }

    if (commentsEn.trim() !== '' && (commentsEn.length < 3 || commentsEn.length > 500)) {
      showErrorMessage(t('English comments must be between 3-500 characters'))
      return
    }

    // Validate character limits for row comments
    for (const row of rows) {
      if (row.commentAr.trim() !== '' && (row.commentAr.length < 3 || row.commentAr.length > 500)) {
        showErrorMessage(t('All Arabic comment fields must be between 3-500 characters'))
        return
      }
      if (row.commentEn.trim() !== '' && (row.commentEn.length < 3 || row.commentEn.length > 500)) {
        showErrorMessage(t('All English comment fields must be between 3-500 characters'))
        return
      }
    }

    setLoading(true)

    try {
      // Process each row and create evidence review notes for rows with data
      const validRows = rows.filter(
        row => row.condition || row.commentAr || row.commentEn || row.pageNumber || row.reference
      )

      if (validRows.length === 0) {
        showErrorMessage(t('Please fill in at least one field to save'))
        setLoading(false)
        return
      }

      // Transform rows to the bulk API format
      const notes = validRows.map((row, index) => ({
        evidenceId: evidence.id,
        evidenceReviewId: evidenceReviewId,
        refNo: row.reference || `ref_${index + 1}`,
        pageNo: row.pageNumber || `page_${index + 1}`,
        contentAr: row.commentAr || '',
        contentEn: row.commentEn || '',
        responseAr: row.responseAr || '',
        responseEn: row.responseEn || '',
        status: row.condition || 'pending',
        revision: parseInt(row.versionNumber) || 1
      }))

      // Prepare the bulk request
      const bulkRequest = {
        notes,
        commentAr: commentsAr || '',
        commentEn: commentsEn || ''
      }

      const result = await createBulkEvidenceReviewNotes(bulkRequest)

      if (result) {
        showSuccessMessage(`${t('Successfully saved')} ${validRows.length} ${t('SAR response(s)')}`)
        // Call the callback to refresh evidence data in the parent module
        if (onSaveSuccess) {
          onSaveSuccess()
        }
        onClose()
      } else {
        showErrorMessage(t('Failed to save SAR response details. Please try again.'))
      }
    } catch (error) {
      console.error('Error saving SAR response details:', error)
      showErrorMessage(t('Failed to save SAR response details. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    // Reset form
    setCommentsAr('')
    setCommentsEn('')
    setRows([
      {
        id: '1',
        condition: '',
        responseAr: '',
        responseEn: '',
        versionNumber: '1',
        commentAr: '',
        commentEn: '',
        pageNumber: '',
        reference: ''
      }
    ])
    setSelectedFile(null)
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={handleCancel}
      maxWidth='lg'
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 2,
          maxHeight: '90vh',
          minHeight: '80vh',
          overflow: 'hidden',
          width: '90vw',
          maxWidth: '1200px'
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
          color: 'text.primary'
        }}
      >
        {t('The Details')}
        <IconButton onClick={handleCancel} size='medium' sx={{ color: 'text.secondary' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 0, overflow: 'auto' }}>
        <Box sx={{ p: 3 }}>
          {/* Comments Section */}
          <Box sx={{ mb: 4 }}>
            <Typography variant='h6' sx={{ mb: 2, fontWeight: 'bold' }}>
              {t('Comments')}
            </Typography>

            {/* Arabic Comments */}
            <Box sx={{ mb: 3 }}>
              <Typography variant='body2' sx={{ mb: 1, fontWeight: 'medium' }}>
                {t('Comments (Arabic)')}
              </Typography>
              <TextField
                fullWidth
                multiline
                rows={4}
                placeholder={t('Write general comments in Arabic here')}
                value={commentsAr}
                onChange={e => {
                  const arabicRegex = /^[\u0600-\u06FF\s\u060C\u061B\u061F\u0640]*$/
                  if (arabicRegex.test(e.target.value) || e.target.value === '') {
                    setCommentsAr(e.target.value)
                  }
                }}
                helperText={`${commentsAr.length}/500 ${t('characters')}`}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    backgroundColor: 'background.paper'
                  }
                }}
              />
              <ErrorMessage
                error={commentsAr.trim() !== '' && commentsAr.length < 3 ? t('Arabic comments must be between 3-500 characters') : commentsAr.length > 500 ? t('Arabic comments must be between 3-500 characters') : ''}
                touched={commentsAr.trim() !== ''}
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
                rows={4}
                placeholder={t('Write your general comments here in English')}
                value={commentsEn}
                onChange={e => setCommentsEn(e.target.value)}
                helperText={`${commentsEn.length}/500 ${t('characters')}`}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    backgroundColor: 'background.paper'
                  }
                }}
              />
              <ErrorMessage
                error={commentsEn.trim() !== '' && commentsEn.length < 3 ? t('English comments must be between 3-500 characters') : commentsEn.length > 500 ? t('English comments must be between 3-500 characters') : ''}
                touched={commentsEn.trim() !== ''}
              />
            </Box>
          </Box>

          {/* Evidence Details Table */}
          <Box sx={{ mb: 4 }}>
            <Typography variant='h6' sx={{ mb: 2, fontWeight: 'bold' }}>
              {t('Evidence Details')}
            </Typography>
            <TableContainer component={Paper} sx={{ boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
              <Table>
                <TableHead>
                  <TableRow sx={{ backgroundColor: 'grey.50' }}>
                    <TableCell sx={{ width: '50px' }}></TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>{t('Status')}</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>{t('Response from Al-Yamamah (Arabic)')}</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>{t('Response from Al-Yamamah (English)')}</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>{t('Version number')}</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>{t('Comment (Arabic)')}</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>{t('Comment (English)')}</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>{t('Page number')}</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>{t('Reference')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map(row => (
                    <TableRow key={row.id}>
                      <TableCell>
                        <IconButton
                          size='small'
                          onClick={() => handleDeleteRow(row.id)}
                          disabled={rows.length === 1}
                          sx={{ color: 'error.main' }}
                        >
                          <DeleteIcon />
                        </IconButton>
                      </TableCell>
                      <TableCell>
                        <FormControl fullWidth size='small'>
                          <Select
                            value={row.condition}
                            onChange={e => handleRowChange(row.id, 'condition', e.target.value)}
                            displayEmpty
                            renderValue={selected => {
                              if (!selected) {
                                return <span style={{ color: '#aaa' }}>{t('Choose...')}</span>
                              }
                              return selected
                            }}
                          >
                            <MenuItem value='open'>{t('Open')}</MenuItem>
                            <MenuItem value='closed'>{t('closed')}</MenuItem>
                          </Select>
                        </FormControl>
                      </TableCell>
                      <TableCell>{/* Response Arabic - No input field, header only */}</TableCell>
                      <TableCell>{/* Response English - No input field, header only */}</TableCell>
                      <TableCell>
                        <FormControl fullWidth size='small'>
                          <Select
                            value={row.versionNumber}
                            onChange={e => handleRowChange(row.id, 'versionNumber', e.target.value)}
                          >
                            {[1, 2, 3, 4, 5].map(version => (
                              <MenuItem key={version} value={version.toString()}>
                                {version}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      </TableCell>
                      <TableCell>
                        <TextField
                          fullWidth
                          size='small'
                          multiline
                          rows={2}
                          value={row.commentAr}
                          onChange={e => {
                            const arabicRegex = /^[\u0600-\u06FF\s\u060C\u061B\u061F\u0640]*$/
                            if (arabicRegex.test(e.target.value) || e.target.value === '') {
                              handleRowChange(row.id, 'commentAr', e.target.value)
                            }
                          }}
                          placeholder={t('Enter Arabic comment')}
                          helperText={`${row.commentAr.length}/500`}
                        />
                        <ErrorMessage
                          error={row.commentAr.trim() !== '' && row.commentAr.length < 3 ? t('All Arabic comment fields must be between 3-500 characters') : row.commentAr.length > 500 ? t('All Arabic comment fields must be between 3-500 characters') : ''}
                          touched={row.commentAr.trim() !== ''}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          fullWidth
                          size='small'
                          multiline
                          rows={2}
                          value={row.commentEn}
                          onChange={e => handleRowChange(row.id, 'commentEn', e.target.value)}
                          placeholder={t('Enter comment in English')}
                          helperText={`${row.commentEn.length}/500`}
                        />
                        <ErrorMessage
                          error={row.commentEn.trim() !== '' && row.commentEn.length < 3 ? t('All English comment fields must be between 3-500 characters') : row.commentEn.length > 500 ? t('All English comment fields must be between 3-500 characters') : ''}
                          touched={row.commentEn.trim() !== ''}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          fullWidth
                          size='small'
                          value={row.pageNumber}
                          onChange={e => handleRowChange(row.id, 'pageNumber', e.target.value)}
                          placeholder={t('Page number')}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          fullWidth
                          size='small'
                          value={row.reference}
                          onChange={e => handleRowChange(row.id, 'reference', e.target.value)}
                          placeholder={t('Reference')}
                          InputProps={{
                            endAdornment: (
                              <InputAdornment position='end'>
                                <Typography variant='body2' color='text.secondary'>
                                  {row.id}
                                </Typography>
                              </InputAdornment>
                            )
                          }}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            {/* Add Row Button */}
            <Button
              variant='outlined'
              startIcon={<AddIcon />}
              onClick={handleAddRow}
              sx={{
                mt: 2,
                borderRadius: 2,
                textTransform: 'none',
                px: 3,
                py: 1.5
              }}
            >
              {t('Add a response')}
            </Button>
          </Box>

          {/* Attachment Section */}
          {/* <Box sx={{ mb: 4 }}>
            <Typography variant='h6' sx={{ mb: 2, fontWeight: 'bold' }}>
              Attachment
            </Typography>
            <Typography variant='body2' color='text.secondary' sx={{ mb: 2 }}>
              To download more than one attachment, please compress them into one file (Zip, Rar)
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
                id='file-upload'
                style={{ display: 'none' }}
                onChange={handleFileChange}
                accept='.jpg,.jpeg,.png,.pdf,.zip,.rar,.xls,.xlsx,.csv'
              />
              <label htmlFor='file-upload'>
                <Box sx={{ cursor: 'pointer' }}>
                  <CloudUploadIcon sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
                  <Typography variant='h6' sx={{ fontWeight: 'bold', mb: 1 }}>
                    Upload Attachment
                  </Typography>
                  <Typography variant='body2' color='text.secondary'>
                    Click to select files or drag and drop
                  </Typography>
                  {selectedFile && (
                    <Typography variant='body2' color='primary.main' sx={{ mt: 1 }}>
                      Selected: {selectedFile.name}
                    </Typography>
                  )}
                </Box>
              </label>
            </Box>
          </Box> */}
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 3, borderTop: '1px solid', borderColor: 'divider' }}>
        <Button
          onClick={handleCancel}
          variant='outlined'
          disabled={loading}
          sx={{
            borderRadius: 2,
            textTransform: 'none',
            px: 4,
            py: 1.5,
            mr: 2
          }}
        >
          {t('Cancel')}
        </Button>
        <Button
          onClick={handleSave}
          variant='contained'
          disabled={loading}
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
          {loading ? (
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

export default EvidenceDetailsFormModal

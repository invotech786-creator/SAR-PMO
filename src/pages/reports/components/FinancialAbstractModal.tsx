import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  TextField,
  Button,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Typography,
  IconButton,
  CircularProgress,
  FormHelperText,
  styled,
  Card,
  CardContent
} from '@mui/material'
import { Close as CloseIcon, CloudUpload as UploadIcon } from '@mui/icons-material'
import { useTranslation } from 'react-i18next'

interface FinancialAbstractModalProps {
  open: boolean
  onClose: () => void
  onSave: (abstractData: FinancialAbstractFormData) => Promise<void>
  isLoading?: boolean
  initialData?: Partial<FinancialAbstractFormData>
  title?: string
}

interface FinancialAbstractFormData {
  abstractNo: string
  startDate: string
  endDate: string
  AbstractValueWithoutVat: string
  vatValue: string
  AbstractValueWithVat: string
  status: string
  attachment?: File | null
}

const UploadBox = styled(Box)(({ theme }) => ({
  border: `2px dashed ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  padding: theme.spacing(3),
  textAlign: 'center',
  cursor: 'pointer',
  transition: 'border-color 0.3s ease',
  '&:hover': {
    borderColor: theme.palette.primary.main
  },
  '&.dragover': {
    borderColor: theme.palette.primary.main,
    backgroundColor: theme.palette.action.hover
  }
}))

const FinancialAbstractModal: React.FC<FinancialAbstractModalProps> = ({
  open,
  onClose,
  onSave,
  isLoading = false,
  initialData = {},
  title
}) => {
  const { t } = useTranslation()
  const modalTitle = title || t('Financial Abstract Information in Financial Position')

  const [formData, setFormData] = useState<FinancialAbstractFormData>({
    abstractNo: initialData?.abstractNo?.toString() || '',
    startDate: initialData?.startDate ? new Date(initialData.startDate).toISOString().split('T')[0] : '',
    endDate: initialData?.endDate ? new Date(initialData.endDate).toISOString().split('T')[0] : '',
    AbstractValueWithoutVat: initialData?.AbstractValueWithoutVat?.toString() || '',
    vatValue: initialData?.vatValue?.toString() || '',
    AbstractValueWithVat: initialData?.AbstractValueWithVat?.toString() || '',
    status: initialData?.status || '',
    attachment: null
  })

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [dragOver, setDragOver] = useState(false)

  // Update form data when initialData changes
  useEffect(() => {
    if (initialData && Object.keys(initialData).length > 0) {
      setFormData({
        abstractNo: initialData?.abstractNo?.toString() || '',
        startDate: initialData?.startDate ? new Date(initialData.startDate).toISOString().split('T')[0] : '',
        endDate: initialData?.endDate ? new Date(initialData.endDate).toISOString().split('T')[0] : '',
        AbstractValueWithoutVat: initialData?.AbstractValueWithoutVat?.toString() || '',
        vatValue: initialData?.vatValue?.toString() || '',
        AbstractValueWithVat: initialData?.AbstractValueWithVat?.toString() || '',
        status: initialData?.status || '',
        attachment: null
      })
    } else {
      // Reset form when no initial data (for add new)
      setFormData({
        abstractNo: '',
        startDate: '',
        endDate: '',
        AbstractValueWithoutVat: '',
        vatValue: '',
        AbstractValueWithVat: '',
        status: '',
        attachment: null
      })
    }
    setErrors({})
  }, [initialData, open])

  // Status options matching the backend enum
  const statusOptions = [
    { value: 'under_request', label: t('Under Request') },
    { value: 'approval', label: t('Approval') },
    { value: 'approved_and_pending_disbursement', label: t('Approved and Pending Disbursement') },
    { value: 'pending_approval', label: t('Pending Approval') },
    { value: 'disbursed', label: t('Disbursed') }
  ]

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.startDate) {
      newErrors.startDate = t('This field is required')
    }

    if (!formData.endDate) {
      newErrors.endDate = t('This field is required')
    }

    if (!formData.AbstractValueWithoutVat) {
      newErrors.AbstractValueWithoutVat = t('This field is required')
    } else if (isNaN(Number(formData.AbstractValueWithoutVat)) || Number(formData.AbstractValueWithoutVat) < 0) {
      newErrors.AbstractValueWithoutVat = t('Amount Must Be Valid Number')
    }

    if (!formData.vatValue) {
      newErrors.vatValue = t('This field is required')
    } else if (isNaN(Number(formData.vatValue)) || Number(formData.vatValue) < 0) {
      newErrors.vatValue = t('VAT Amount Must Be Valid Number')
    }

    if (!formData.AbstractValueWithVat) {
      newErrors.AbstractValueWithVat = t('This field is required')
    } else if (isNaN(Number(formData.AbstractValueWithVat)) || Number(formData.AbstractValueWithVat) < 0) {
      newErrors.AbstractValueWithVat = t('Amount With VAT Must Be Valid Number')
    }

    if (!formData.status) {
      newErrors.status = t('This field is required')
    }

    // Date validation
    if (formData.startDate && formData.endDate) {
      const startDate = new Date(formData.startDate)
      const endDate = new Date(formData.endDate)
      if (startDate > endDate) {
        newErrors.endDate = t('End Date Must Be After Start Date')
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleInputChange = (field: keyof FinancialAbstractFormData, value: string | File | null) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }))
    }
  }

  const handleFileUpload = (file: File) => {
    // Validate file type
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'application/pdf',
      'application/zip',
      'application/x-rar-compressed',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv'
    ]

    if (!allowedTypes.includes(file.type)) {
      setErrors(prev => ({
        ...prev,
        attachment: t('Invalid File Type')
      }))
      return
    }

    // Validate file size (20MB max)
    if (file.size > 20 * 1024 * 1024) {
      setErrors(prev => ({
        ...prev,
        attachment: t('File Size Exceeds 20MB')
      }))
      return
    }

    handleInputChange('attachment', file)
    setErrors(prev => ({
      ...prev,
      attachment: ''
    }))
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)

    const files = e.dataTransfer.files
    if (files.length > 0) {
      handleFileUpload(files[0])
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleFileUpload(files[0])
    }
  }

  const handleSubmit = async () => {
    if (!validateForm()) return

    try {
      await onSave(formData)
      onClose()
    } catch (error) {
      console.error('Error saving financial abstract:', error)
    }
  }

  const handleCancel = () => {
    setFormData({
      abstractNo: '',
      startDate: '',
      endDate: '',
      AbstractValueWithoutVat: '',
      vatValue: '',
      AbstractValueWithVat: '',
      status: '',
      attachment: null
    })
    setErrors({})
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={handleCancel}
      maxWidth='md'
      fullWidth
      PaperProps={{
        sx: {
          minHeight: '80vh',
          maxHeight: '90vh'
        }
      }}
      sx={{
        zIndex: 10000
      }}
    >
      <DialogTitle sx={{ borderBottom: 1, borderColor: 'divider', pb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant='h6'>{modalTitle}</Typography>
          <IconButton onClick={handleCancel} size='small'>
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      {isLoading && (
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(255, 255, 255, 0.8)',
            zIndex: 1
          }}
        >
          <CircularProgress />
        </Box>
      )}

      <DialogContent sx={{ py: 3 }}>
        <Grid container spacing={3}>
          {/* Abstract Number */}
          <Grid item xs={12}>
            <TextField
              fullWidth
              label={t('Abstract Number')}
              value={formData.abstractNo}
              onChange={e => handleInputChange('abstractNo', e.target.value)}
              error={!!errors.abstractNo}
              helperText={errors.abstractNo}
              type='number'
              InputLabelProps={{
                shrink: true
              }}
            />
          </Grid>

          {/* Date Range */}
          <Grid item xs={6}>
            <TextField
              fullWidth
              required
              type='date'
              label={t('Abstract Period From')}
              value={formData.startDate}
              onChange={e => handleInputChange('startDate', e.target.value)}
              error={!!errors.startDate}
              helperText={errors.startDate}
              InputLabelProps={{
                shrink: true
              }}
            />
          </Grid>

          <Grid item xs={6}>
            <TextField
              fullWidth
              required
              type='date'
              label={t('Abstract Period To')}
              value={formData.endDate}
              onChange={e => handleInputChange('endDate', e.target.value)}
              error={!!errors.endDate}
              helperText={errors.endDate}
              InputLabelProps={{
                shrink: true
              }}
            />
          </Grid>

          {/* Amount Without VAT */}
          <Grid item xs={12}>
            <TextField
              fullWidth
              required
              label={t('Abstract Value Excluding VAT (SAR)')}
              value={formData.AbstractValueWithoutVat}
              onChange={e => {
                const value = e.target.value
                // Only allow numbers and decimal point
                if (value === '' || /^\d*\.?\d*$/.test(value)) {
                  handleInputChange('AbstractValueWithoutVat', value)
                }
              }}
              error={!!errors.AbstractValueWithoutVat}
              helperText={errors.AbstractValueWithoutVat}
              inputProps={{ inputMode: 'decimal', pattern: '[0-9]*\\.?[0-9]*' }}
              sx={{ direction: 'ltr' }}
            />
          </Grid>

          {/* VAT Amount */}
          <Grid item xs={12}>
            <TextField
              fullWidth
              required
              label={t('VAT Amount (SAR)')}
              value={formData.vatValue}
              onChange={e => {
                const value = e.target.value
                // Only allow numbers and decimal point
                if (value === '' || /^\d*\.?\d*$/.test(value)) {
                  handleInputChange('vatValue', value)
                }
              }}
              error={!!errors.vatValue}
              helperText={errors.vatValue}
              inputProps={{ inputMode: 'decimal', pattern: '[0-9]*\\.?[0-9]*' }}
              sx={{ direction: 'ltr' }}
            />
          </Grid>

          {/* Amount With VAT */}
          <Grid item xs={12}>
            <TextField
              fullWidth
              required
              label={t('Abstract Value Including VAT (SAR)')}
              value={formData.AbstractValueWithVat}
              onChange={e => {
                const value = e.target.value
                // Only allow numbers and decimal point
                if (value === '' || /^\d*\.?\d*$/.test(value)) {
                  handleInputChange('AbstractValueWithVat', value)
                }
              }}
              error={!!errors.AbstractValueWithVat}
              helperText={errors.AbstractValueWithVat}
              inputProps={{ inputMode: 'decimal', pattern: '[0-9]*\\.?[0-9]*' }}
              sx={{ direction: 'ltr' }}
            />
          </Grid>

          {/* Status */}
          <Grid item xs={12}>
            <FormControl fullWidth required error={!!errors.status}>
              <InputLabel>{t('Status')}</InputLabel>
              <Select
                value={formData.status}
                label={t('Status')}
                onChange={e => handleInputChange('status', e.target.value)}
                MenuProps={{
                  style: { zIndex: 10001 }
                }}
              >
                <MenuItem value=''>{t('Select')}</MenuItem>
                {statusOptions.map(option => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </Select>
              {errors.status && <FormHelperText error>{errors.status}</FormHelperText>}
            </FormControl>
          </Grid>

          {/* File Upload */}
          <Grid item xs={12}>
            <Typography variant='body2' sx={{ mb: 1 }}>
              {t('Upload File')}
            </Typography>
            <Card variant='outlined' elevation={0}>
              <CardContent>
                <UploadBox
                  className={dragOver ? 'dragover' : ''}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => document.getElementById('file-input')?.click()}
                >
                  <input
                    id='file-input'
                    type='file'
                    accept='.jpg,.jpeg,.png,.pdf,.zip,.rar,.xls,.xlsx,.csv'
                    onChange={handleFileInputChange}
                    style={{ display: 'none' }}
                  />

                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                    <UploadIcon sx={{ fontSize: 48, color: 'text.secondary' }} />

                    {formData.attachment ? (
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant='body2' color='primary' fontWeight='bold'>
                          {formData.attachment.name}
                        </Typography>
                        <Typography variant='caption' color='text.secondary'>
                          {(formData.attachment.size / 1024 / 1024).toFixed(2)} MB
                        </Typography>
                      </Box>
                    ) : (
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant='body1' fontWeight='bold'>
                          {t('Upload File')}
                        </Typography>
                        <Typography variant='body2' color='text.secondary'>
                          {t('JPG, PNG, PDF, ZIP, RAR, XLS, XLSX, CSV')}
                        </Typography>
                        <Typography variant='caption' color='text.secondary'>
                          {t('Maximum file size: 20MB')}
                        </Typography>
                      </Box>
                    )}
                  </Box>
                </UploadBox>

                {errors.attachment && (
                  <FormHelperText error sx={{ mt: 1 }}>
                    {errors.attachment}
                  </FormHelperText>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, borderTop: 1, borderColor: 'divider' }}>
        <Button variant='contained' onClick={handleSubmit} disabled={isLoading} sx={{ minWidth: 100 }}>
          {t('Save')}
        </Button>
        <Button variant='outlined' onClick={handleCancel} disabled={isLoading} sx={{ minWidth: 100, mr: 1 }}>
          {t('Cancel')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default FinancialAbstractModal

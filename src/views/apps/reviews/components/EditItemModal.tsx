import React, { useState, useEffect, useMemo } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  FormControl,
  Grid,
  InputLabel,
  Select,
  MenuItem,
  Typography,
  Alert,
  IconButton,
  Box
} from '@mui/material'
import { Close as CloseIcon } from '@mui/icons-material'
import FallbackSpinner from 'src/@core/components/spinner'
import * as yup from 'yup'
import { useFormik } from 'formik'
import { ErrorMessage } from 'src/components'
import { fieldRequiredMessage } from 'src/utils'
import { showSuccessMessage, showErrorMessage } from 'src/components/toast'
import { updateEvidence, updateEvidenceCategory } from 'src/services/evidenceService'
import useProjectStore from 'src/store/useProjectStore'
import { ReviewTableRow } from 'src/types/review'
import { useTranslation } from 'react-i18next'

interface Props {
  open: boolean
  onClose: () => void
  item: ReviewTableRow | null
  onSuccess: () => void
}

// Form value types
interface BaseFormValues {
  titleAr: string
  titleEn: string
  percentage: number
}

interface EvidenceFormValues extends BaseFormValues {
  status: number
}

interface CategoryFormValues extends BaseFormValues {
  // No additional fields for category/subcategory
}

type FormValues = EvidenceFormValues | CategoryFormValues

const EditItemModal: React.FC<Props> = ({ open, onClose, item, onSuccess }) => {
  const { t } = useTranslation()
  const { selectedProject } = useProjectStore()
  const [loading, setLoading] = useState(false)

  // Status options for evidence
  const statusOptions = [
    { value: 2, label: t('Approved') },
    { value: 3, label: t('Approved With Comments') },
    { value: 4, label: t('Revise & Resubmit') },
    { value: 5, label: t('Rejected') },
    { value: 6, label: t('For Information') }
  ]

  // Create validation schema based on item type
  const validationSchema = useMemo(() => {
    const baseSchema = {
      titleAr: yup.string(),
      titleEn: yup.string(),
      percentage: yup
        .number()
        .min(0, t('Percentage must be at least 0'))
        .max(100, t('Percentage must be at most 100'))
        .required(t('This field is required'))
    }

    if (item?.type === 'evidence') {
      return yup.object({
        ...baseSchema,
        status: yup.number().required(t('This field is required'))
      })
    }

    return yup.object(baseSchema)
  }, [item?.type, t])

  // Get initial values based on item type and data
  const getInitialValues = (): EvidenceFormValues | CategoryFormValues => {
    const baseValues = {
      titleAr: item?.titleAr || '',
      titleEn: item?.titleEn || '',
      percentage: item?.percentage || 0
    }

    if (item?.type === 'evidence') {
      // Map status string to number
      const getStatusValue = (statusString: string) => {
        const statusMap: { [key: string]: number } = {
          Open: 0,
          Pending: 1,
          Approved: 2,
          'Approved With Comments': 3,
          'Revise & Resubmit': 4,
          Rejected: 5,
          'For Information': 6
        }
        return statusMap[statusString] || 0
      }

      return {
        ...baseValues,
        status: getStatusValue(item?.status || 'Open')
      } as EvidenceFormValues
    }

    return baseValues as CategoryFormValues
  }

  const formik = useFormik({
    initialValues: getInitialValues(),
    validationSchema: validationSchema,
    enableReinitialize: true,
    onSubmit: async values => {
      if (!item || !selectedProject?._id) return

      setLoading(true)
      try {
        let success = false

        if (item.type === 'evidence') {
          const evidenceValues = values as EvidenceFormValues
          success = await updateEvidence(item.id, {
            titleAr: evidenceValues.titleAr,
            titleEn: evidenceValues.titleEn,
            projectId: selectedProject._id,
            percentage: evidenceValues.percentage,
            status: evidenceValues.status
          })
        } else if (item.type === 'category' || item.type === 'subcategory') {
          success = await updateEvidenceCategory(
            item.id,
            {
              titleAr: values.titleAr,
              titleEn: values.titleEn,
              projectId: selectedProject._id,
              percentage: values.percentage
            },
            selectedProject._id
          )
        }

        if (success) {
          showSuccessMessage(`${item.type} ${t('updated successfully')}`)
          onSuccess()
          onClose()
        } else {
          showErrorMessage(`${t('Failed to update')} ${item.type}`)
        }
      } catch (error) {
        console.error('Error updating item:', error)
        showErrorMessage(`${t('Error updating')} ${item.type}`)
      } finally {
        setLoading(false)
      }
    }
  })

  const handleClose = () => {
    formik.resetForm()
    onClose()
  }

  const getModalTitle = () => {
    if (!item) return t('Edit Item')
    const typeLabel = item.type === 'category' ? t('Category') : item.type === 'subcategory' ? t('Subcategory') : t('Evidence')
    return `${t('Edit')} ${typeLabel}`
  }

  const getTranslatedType = (type: string) => {
    switch (type) {
      case 'category':
        return t('Category')
      case 'subcategory':
        return t('Subcategory')
      case 'evidence':
        return t('Evidence')
      default:
        return type
    }
  }

  return (
    <Dialog open={open} onClose={handleClose} maxWidth='sm' fullWidth aria-labelledby='edit-item-dialog-title'>
      <DialogTitle
        id='edit-item-dialog-title'
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pb: 2
        }}
      >
        <Typography variant='h6' component='div'>
          {getModalTitle()}
        </Typography>
        <IconButton
          aria-label='close'
          onClick={handleClose}
          sx={{
            color: theme => theme.palette.grey[500]
          }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        {!selectedProject && (
          <Alert severity='warning' sx={{ mb: 3 }}>
            {t('Please select a project to edit items.')}
          </Alert>
        )}

        {selectedProject && item && (
          <Box component='form' onSubmit={formik.handleSubmit}>
            <Grid container spacing={3}>
              {/* Arabic Title */}
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  id='titleAr'
                  name='titleAr'
                  label={t('Title (Arabic)')}
                  value={formik.values.titleAr}
                  onChange={e => {
                    const arabicRegex = /^[\u0600-\u06FF\s]*$/
                    if (arabicRegex.test(e.target.value) || e.target.value === '') {
                      formik.setFieldValue('titleAr', e.target.value)
                    }
                  }}
                  onBlur={formik.handleBlur}
                  error={formik.touched.titleAr && Boolean(formik.errors.titleAr)}
                  helperText={formik.touched.titleAr && formik.errors.titleAr}
                  disabled={loading}
                />
              </Grid>

              {/* English Title */}
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  id='titleEn'
                  name='titleEn'
                  label={t('Title (English)')}
                  value={formik.values.titleEn}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.titleEn && Boolean(formik.errors.titleEn)}
                  helperText={formik.touched.titleEn && formik.errors.titleEn}
                  disabled={loading}
                />
              </Grid>

              {/* Percentage */}
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  id='percentage'
                  name='percentage'
                  label={t('Percentage')}
                  type='number'
                  inputProps={{ min: 0, max: 100, step: 0.01 }}
                  value={formik.values.percentage}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.percentage && Boolean(formik.errors.percentage)}
                  helperText={formik.touched.percentage && formik.errors.percentage}
                  disabled={loading}
                />
              </Grid>

              {/* Status (Only for Evidence) */}
              {item.type === 'evidence' && (
                <Grid item xs={12} sm={6}>
                  <FormControl
                    fullWidth
                    error={(formik.touched as any).status && Boolean((formik.errors as any).status)}
                  >
                    <InputLabel id='status-label'>{t('Status')}</InputLabel>
                    <Select
                      labelId='status-label'
                      id='status'
                      name='status'
                      value={(formik.values as EvidenceFormValues).status || 0}
                      label={t('Status')}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      disabled={loading}
                    >
                      {statusOptions.map(option => (
                        <MenuItem key={option.value} value={option.value}>
                          {option.label}
                        </MenuItem>
                      ))}
                    </Select>
                    <ErrorMessage error={(formik.errors as any).status} touched={(formik.touched as any).status} />
                  </FormControl>
                </Grid>
              )}

              {/* Item Info */}
              <Grid item xs={12}>
                <Alert severity='info' sx={{ mt: 2 }}>
                  <Typography variant='body2'>
                    <strong>{t('Reference:')}</strong> {item.refNo}
                    <br />
                    <strong>{t('Type:')}</strong> {getTranslatedType(item.type)}
                    {item.type !== 'category' && item.parentId && (
                      <>
                        <br />
                        <strong>{t('Parent ID:')}</strong> {item.parentId}
                      </>
                    )}
                  </Typography>
                </Alert>
              </Grid>
            </Grid>
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={handleClose} disabled={loading}>
          {t('Cancel')}
        </Button>
        <Button
          type='submit'
          variant='contained'
          color='primary'
          disabled={loading || !selectedProject || !item}
          onClick={() => formik.handleSubmit()}
        >
          {loading ? t('Saving...') : t('Save Changes')}
        </Button>
      </DialogActions>

      {loading && (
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
            backgroundColor: 'rgba(255, 255, 255, 0.7)',
            zIndex: 1
          }}
        >
          <FallbackSpinner />
        </Box>
      )}
    </Dialog>
  )
}

export default EditItemModal

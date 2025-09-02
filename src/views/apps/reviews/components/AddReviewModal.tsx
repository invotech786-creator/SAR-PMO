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
  Backdrop,
  Typography,
  Alert,
  FormControlLabel,
  Radio,
  RadioGroup,
  FormLabel,
  IconButton,
  Box
} from '@mui/material'
import { Close as CloseIcon } from '@mui/icons-material'
import FallbackSpinner from 'src/@core/components/spinner'
import * as yup from 'yup'
import { useFormik } from 'formik'
import { ErrorMessage } from 'src/components'
import useProjectStore from 'src/store/useProjectStore'
import { IProject } from 'src/types'
import { IEvidenceOption } from 'src/types/evidence'
import { fieldRequiredMessage } from 'src/utils'
import { showSuccessMessage, showErrorMessage } from 'src/components/toast'
import { fetchEvidenceCategoriesSubcategories, addEvidenceCategory } from 'src/services/evidenceService'
import { useReviewStore } from 'src/store/useReviewStore'
import { useTranslation } from 'react-i18next'

interface Props {
  open: boolean
  toggle: () => void
  onSuccess?: () => void
}

const AddReviewModal: React.FC<Props> = ({ open, toggle, onSuccess }) => {
  const { t, i18n } = useTranslation()
  const { selectedProject } = useProjectStore()
  const { fetchEvidenceCategories } = useReviewStore()
  const [loading, setLoading] = useState(false)
  const [evidenceOptions, setEvidenceOptions] = useState<IEvidenceOption[]>([])
  const [evidenceLoading, setEvidenceLoading] = useState(false)

  // Fetch evidence categories when project is selected
  useEffect(() => {
    if (selectedProject && selectedProject._id && open) {
      setEvidenceLoading(true)
      fetchEvidenceCategoriesSubcategories()
        .then(options => {
          setEvidenceOptions(options)
        })
        .catch(error => {
          console.error('Error fetching evidence categories:', error)
          showErrorMessage(t('Failed to fetch evidence categories'))
        })
        .finally(() => {
          setEvidenceLoading(false)
        })
    } else {
      setEvidenceOptions([])
    }
  }, [selectedProject, open])

  const validationSchema = useMemo(
    () =>
      yup.object().shape({
        title: yup.string().required(t('Arabic title is required')),
        titleEn: yup.string().required(t('English title is required')),
        referenceNo: yup.string().optional(),
        evidenceId: yup.string().when('type', {
          is: (type: string) => type === 'evidence',
          then: () => yup.string().required(t('Parent evidence/category is required when creating evidence')),
          otherwise: () => yup.string().optional()
        }),
        type: yup.string().required(t('Please select whether this is an evidence or category'))
      }),
    [t]
  )

  const formik = useFormik({
    initialValues: {
      title: '',
      titleEn: '',
      referenceNo: '',
      evidenceId: '',
      type: ''
    },
    validationSchema,
    enableReinitialize: true,
    onSubmit: async values => {
      if (!selectedProject) {
        showErrorMessage(t('Please select a project first'))
        return
      }

      // Additional safety check for _id
      if (!selectedProject._id) {
        showErrorMessage(t('Invalid project data. Please select a project again.'))
        return
      }

      setLoading(true)
      try {
        // Determine if this is a category based on user selection
        const isCategory = values.type === 'category'

        // Prepare request data for the API - only include values that are not empty
        const requestData = {
          titleAr: values.title,
          titleEn: values.titleEn,
          projectId: selectedProject._id,
          refNo: values.referenceNo && values.referenceNo.trim() !== '' ? values.referenceNo : undefined,
          parentId: values.evidenceId && values.evidenceId.trim() !== '' ? values.evidenceId : undefined,
          isCategory: isCategory
        }

        // Call the API to add evidence category
        const result = await addEvidenceCategory(requestData)

        if (result.success) {
          // Show success message first
          showSuccessMessage(t('Review added successfully'))

          // Refresh the table data
          await fetchEvidenceCategories()

          // Call parent success callback to ensure data refresh
          if (onSuccess) {
            await onSuccess()
          }

          // Close modal and reset form
          toggle()
          formik.resetForm()
        } else {
          // Show specific error message from backend
          showErrorMessage(result.errorMessage || t('Failed to add review'))
        }
      } catch (error) {
        console.error('Error creating review:', error)
        showErrorMessage(t('Failed to add review'))
      } finally {
        setLoading(false)
      }
    }
  })

  const handleCancel = () => {
    formik.resetForm()
    toggle()
  }

  const renderEvidenceOption = (option: IEvidenceOption) => {
    const title =
      i18n.language === 'ar' ? option.titleAr || option.titleEn || '' : option.titleEn || option.titleAr || ''
    const displayText = title.length > 100 ? `${title.substring(0, 100)}...` : title

    return (
      <MenuItem key={option.id} value={option.id}>
        <Typography
          variant='body2'
          sx={{
            fontWeight: option.type === 'category' ? 'bold' : 'normal',
            fontStyle: option.type === 'category' ? 'normal' : 'italic'
          }}
        >
          {option.type === 'category' ? `${option.refNo || ''}. ` : '  '}
          {displayText}
        </Typography>
      </MenuItem>
    )
  }

  // Show warning if no project is selected
  if (!selectedProject) {
    return (
      <Dialog fullWidth maxWidth='md' open={open} onClose={handleCancel}>
        <DialogTitle
          sx={{
            textAlign: 'center',
            fontSize: '1.5rem !important',
            px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(15)} !important`],
            pt: theme => [`${theme.spacing(8)} !important`, `${theme.spacing(12.5)} !important`]
          }}
        >
          {t('Add Review')}
        </DialogTitle>
        <DialogContent
          sx={{
            pb: theme => `${theme.spacing(8)} !important`,
            px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(15)} !important`]
          }}
        >
          <Alert severity='warning' sx={{ mb: 2 }}>
            {t('Please select a project from the header dropdown before adding a review.')}
          </Alert>
        </DialogContent>
        <DialogActions
          sx={{
            justifyContent: 'center',
            px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(15)} !important`],
            pb: theme => [`${theme.spacing(8)} !important`, `${theme.spacing(12.5)} !important`]
          }}
        >
          <Button onClick={handleCancel} variant='outlined' color='inherit'>
            {t('Close')}
          </Button>
        </DialogActions>
      </Dialog>
    )
  }

  return (
    <Dialog fullWidth maxWidth='md' open={open} onClose={handleCancel}>
      <form onSubmit={formik.handleSubmit}>
        <DialogTitle
          sx={{
            textAlign: 'center',
            fontSize: '1.5rem !important',
            px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(15)} !important`],
            pt: theme => [`${theme.spacing(8)} !important`, `${theme.spacing(12.5)} !important`],
            position: 'relative'
          }}
        >
          <Box sx={{ position: 'absolute', right: 8, top: 8 }}>
            <IconButton
              aria-label='close'
              onClick={handleCancel}
              sx={{
                color: theme => theme.palette.grey[500],
                '&:hover': {
                  color: theme => theme.palette.grey[700]
                }
              }}
            >
              <CloseIcon />
            </IconButton>
          </Box>
          {t('Add Review')}
        </DialogTitle>

        <DialogContent
          sx={{
            pb: theme => `${theme.spacing(8)} !important`,
            px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(15)} !important`]
          }}
        >
          <Grid container spacing={6}>
            <Grid item xs={12}>
              <Alert
                severity='info'
                sx={{
                  mb: 2,
                  backgroundColor: theme => theme.palette.primary.main,
                  color: theme => theme.palette.primary.contrastText
                }}
              >
                {t('Selected Project')}:{' '}
                <strong>
                  {selectedProject.nameEn} - {selectedProject.nameAr}
                </strong>
              </Alert>
            </Grid>

            <Grid item xs={12}>
              <FormControl fullWidth>
                <TextField
                  label={t('Title (Arabic)')}
                  name='title'
                  value={formik.values.title}
                  onChange={e => {
                    const arabicRegex = /^[\u0600-\u06FF0-9\s]*$/
                    if (arabicRegex.test(e.target.value) || e.target.value === '') {
                      formik.setFieldValue('title', e.target.value)
                    }
                  }}
                  onBlur={formik.handleBlur}
                  error={formik.touched.title && Boolean(formik.errors.title)}
                  required
                />
                <ErrorMessage error={formik.errors.title} touched={formik.touched.title} />
              </FormControl>
            </Grid>

            <Grid item xs={12}>
              <FormControl fullWidth>
                <TextField
                  label={t('Title (English)')}
                  name='titleEn'
                  value={formik.values.titleEn}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.titleEn && Boolean(formik.errors.titleEn)}
                  required
                />
                <ErrorMessage error={formik.errors.titleEn} touched={formik.touched.titleEn} />
              </FormControl>
            </Grid>

            <Grid item xs={12}>
              <FormControl fullWidth>
                <TextField
                  label={t('Reference No. (Optional)')}
                  name='referenceNo'
                  value={formik.values.referenceNo}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.referenceNo && Boolean(formik.errors.referenceNo)}
                  helperText={t('Optional reference number for the review')}
                />
                <ErrorMessage error={formik.errors.referenceNo} touched={formik.touched.referenceNo} />
              </FormControl>
            </Grid>

            <Grid item xs={12}>
              <FormControl component='fieldset' fullWidth>
                <FormLabel component='legend'>{t('Review Type')}</FormLabel>
                <RadioGroup name='type' value={formik.values.type} onChange={formik.handleChange} row>
                  <FormControlLabel value='evidence' control={<Radio />} label={t('Evidence')} />
                  <FormControlLabel value='category' control={<Radio />} label={t('Category')} />
                </RadioGroup>
                <ErrorMessage error={formik.errors.type} touched={formik.touched.type} />
              </FormControl>
            </Grid>

            <Grid item xs={12}>
              <FormControl fullWidth>
                <InputLabel id='evidence-select-label'>
                  {t('Parent Evidence/Category')}{' '}
                  {formik.values.type === 'evidence' ? t('(Required)') : t('(Optional)')}
                </InputLabel>
                <Select
                  labelId='evidence-select-label'
                  name='evidenceId'
                  value={formik.values.evidenceId}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.evidenceId && Boolean(formik.errors.evidenceId)}
                  label={`${t('Parent Evidence/Category')} ${
                    formik.values.type === 'evidence' ? t('(Required)') : t('(Optional)')
                  }`}
                  disabled={evidenceLoading}
                >
                  <MenuItem value=''>
                    <em>{t('No parent (create as top-level item)')}</em>
                  </MenuItem>
                  {evidenceOptions.map(option => {
                    // If Evidence is selected, disable categories and only show subcategories
                    // If Category is selected, disable subcategories and only show categories
                    const isDisabled =
                      (formik.values.type === 'evidence' && option.type === 'category') ||
                      (formik.values.type === 'category' && option.type !== 'category')
                    return (
                      <MenuItem key={option.id} value={option.id} disabled={isDisabled}>
                        <Typography
                          variant='body2'
                          sx={{
                            fontWeight: option.type === 'category' ? 'bold' : 'normal',
                            fontStyle: option.type === 'category' ? 'normal' : 'italic',
                            opacity: isDisabled ? 0.5 : 1
                          }}
                        >
                          {option.refNo ? `${option.refNo}. ` : ''}
                          {i18n.language === 'ar'
                            ? option.titleAr || option.titleEn || ''
                            : option.titleEn || option.titleAr || ''}
                        </Typography>
                      </MenuItem>
                    )
                  })}
                </Select>
                <ErrorMessage error={formik.errors.evidenceId} touched={formik.touched.evidenceId} />
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions
          sx={{
            justifyContent: 'center',
            px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(15)} !important`],
            pb: theme => [`${theme.spacing(8)} !important`, `${theme.spacing(12.5)} !important`]
          }}
        >
          <Button onClick={() => formik.handleSubmit()} variant='contained' disabled={loading || evidenceLoading}>
            {t('Add')}
          </Button>
          <Button
            onClick={handleCancel}
            variant='outlined'
            color='inherit'
            type='button'
            disabled={loading}
            sx={{
              color: '#888',
              borderColor: '#888',
              '&:hover': {
                backgroundColor: '#f5f5f5',
                borderColor: '#888'
              }
            }}
          >
            {t('Cancel')}
          </Button>
        </DialogActions>
      </form>

      <Backdrop
        sx={{
          color: '#00778B',
          zIndex: theme => theme.zIndex.drawer + 1,
          backgroundColor: 'transparent'
        }}
        open={loading || evidenceLoading}
      >
        <FallbackSpinner />
      </Backdrop>
    </Dialog>
  )
}

export default AddReviewModal

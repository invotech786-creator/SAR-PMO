import { FC, useState, useEffect, useCallback } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  Button,
  TextField,
  FormControl,
  Grid,
  DialogActions,
  Backdrop,
  MenuItem,
  Select,
  InputLabel,
  IconButton,
  Box
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import CloseIcon from '@mui/icons-material/Close'
import FallbackSpinner from 'src/@core/components/spinner'
import * as yup from 'yup'
import { useFormik } from 'formik'

import { ErrorMessage } from 'src/components'
import { useProjectStore } from 'src/store'
import { IProject, ProjectStatusOptions } from 'src/types'
import {
  arabicCharacterRequiredMessage,
  arabicNameOrNumberPattern,
  englishCharacterRequiredMessage,
  englishNameOrNumberPattern,
  fieldRequiredMessage,
  preventInvalidDecimalInput
} from 'src/utils'
import { useTranslation } from 'react-i18next'

interface Props {
  open: boolean
  toggle: () => void
  project?: IProject
  mode: 'Add' | 'Edit' | 'View'
}

const ProjectModal: FC<Props> = ({ open, toggle, project, mode }) => {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const isRTL = i18n.dir() === 'rtl'
  const { createProject, updateProject } = useProjectStore()
  const [loading, setLoading] = useState(false)
  const [hasChanges, setHasChanges] = useState(false)

  const validationSchema = yup.object().shape({
    nameAr: yup
      .string()
      .required(t('This field is required'))
      .matches(arabicNameOrNumberPattern, arabicCharacterRequiredMessage),
    nameEn: yup
      .string()
      .required(t('This field is required'))
      .matches(englishNameOrNumberPattern, englishCharacterRequiredMessage),
    projectNo: yup.number().required(t('This field is required')).positive(t('Project number must be positive')),
    consultantNameEn: yup.string().required(t('This field is required')),
    consultantNameAr: yup
      .string()
      .required(t('This field is required'))
      .matches(arabicNameOrNumberPattern, arabicCharacterRequiredMessage),
    startDate: yup.string().required(t('This field is required')),
    endDate: yup
      .string()
      .required(t('This field is required'))
      .test('end-date-after-start', t('End date must be after start date'), function (value) {
        const { startDate } = this.parent
        if (!startDate || !value) return true
        return new Date(value) >= new Date(startDate)
      }),
    plannedCompletionRate: yup.number().min(0, t('Must be at least 0')).max(100, t('Must be at most 100')).default(0),
    actualCompletionRate: yup.number().min(0, t('Must be at least 0')).max(100, t('Must be at most 100')).default(0),
    projectStatus: yup.number().required(t('This field is required')),
    expenseRate: yup
      .number()
      .min(0, t('Must be at least 0'))
      .max(100, t('Must be at most 100'))
      .required(t('This field is required'))
  })

  const initialValues = {
    nameAr: project?.nameAr || '',
    nameEn: project?.nameEn || '',
    projectNo: project?.projectNo || 1,
    consultantNameEn: project?.consultantNameEn || '',
    consultantNameAr: project?.consultantNameAr || '',
    startDate: project?.startDate ? project.startDate.split('T')[0] : '',
    endDate: project?.endDate ? project.endDate.split('T')[0] : '',
    plannedCompletionRate: project?.plannedCompletionRate ?? 0,
    actualCompletionRate: project?.actualCompletionRate ?? 0,
    projectStatus: project?.projectStatus || 0,
    expenseRate: project?.expenseRate || 0,
    isActive: project?.isActive ?? true
  }

  const checkForChanges = useCallback(
    (values: typeof initialValues) => {
      if (mode === 'Add') return true

      const originalData = {
        nameAr: project?.nameAr || '',
        nameEn: project?.nameEn || '',
        projectNo: project?.projectNo || 1,
        consultantNameEn: project?.consultantNameEn || '',
        consultantNameAr: project?.consultantNameAr || '',
        startDate: project?.startDate ? project.startDate.split('T')[0] : '',
        endDate: project?.endDate ? project.endDate.split('T')[0] : '',
        plannedCompletionRate: project?.plannedCompletionRate ?? 0,
        actualCompletionRate: project?.actualCompletionRate ?? 0,
        projectStatus: project?.projectStatus || 0,
        expenseRate: project?.expenseRate || 0,
        isActive: project?.isActive ?? true
      }

      return Object.keys(originalData).some(
        key => values[key as keyof typeof values] !== originalData[key as keyof typeof originalData]
      )
    },
    [mode, project]
  )

  const onSubmit = async (values: typeof initialValues) => {
    setLoading(true)
    try {
      let result = false
      if (mode === 'Add') {
        result = await createProject(values)
      } else {
        result = await updateProject(project?._id || '', values)
      }

      if (result) {
        toggle()
      }
    } catch (error) {
      console.error('Error submitting project form:', error)
    } finally {
      setLoading(false)
    }
  }

  const { values, errors, touched, handleChange, handleBlur, handleSubmit, setFieldValue } = useFormik({
    initialValues,
    validationSchema,
    onSubmit,
    enableReinitialize: true
  })

  useEffect(() => {
    const changes = checkForChanges(values)
    setHasChanges(changes)
  }, [values, mode, project, checkForChanges])

  // Effect to fix date picker icon colors based on theme
  useEffect(() => {
    if (open) {
      const fixIconColors = () => {
        const isDarkMode = theme.palette.mode === 'dark'
        const dateInputs = document.querySelectorAll('input[type="date"]')

        // Apply styling to all date inputs
        dateInputs.forEach(input => {
          const htmlInput = input as HTMLInputElement
          if (isDarkMode) {
            htmlInput.style.filter = 'invert(1)'
            htmlInput.style.opacity = '0.9'
          } else {
            htmlInput.style.filter = 'none'
            htmlInput.style.opacity = '0.8'
          }
        })
      }

      // Apply immediately
      fixIconColors()

      // Apply after a short delay to ensure inputs are rendered
      const timer = setTimeout(fixIconColors, 100)

      return () => clearTimeout(timer)
    }
  }, [open, theme.palette.mode])

  return (
    <Dialog fullWidth maxWidth='lg' open={open} onClose={toggle} dir={isRTL ? 'rtl' : 'ltr'}>
      <form onSubmit={e => e.preventDefault()}>
        <DialogTitle
          sx={{
            textAlign: 'center',
            fontSize: '1.5rem !important',
            px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(15)} !important`],
            pt: theme => [`${theme.spacing(8)} !important`, `${theme.spacing(12.5)} !important`]
          }}
        >
          {t(mode)} {t('Project')}
          <IconButton
            onClick={toggle}
            sx={{
              position: 'absolute',
              right: theme => (isRTL ? 'auto' : theme.spacing(2)),
              left: theme => (isRTL ? theme.spacing(2) : 'auto'),
              top: theme => theme.spacing(2),
              color: '#888'
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent
          sx={{
            pb: theme => `${theme.spacing(8)} !important`,
            px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(15)} !important`]
          }}
        >
          <Grid container spacing={6}>
            <Grid item sm={12} md={6}>
              <FormControl fullWidth>
                <TextField
                  label={t('Name (Arabic)')}
                  name='nameAr'
                  value={values.nameAr}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  // multiline
                  // rows={2}
                  InputProps={{
                    disabled: mode === 'View'
                  }}
                  sx={{
                    '& .MuiInputBase-root': {
                      minHeight: 'auto',
                      height: 'auto'
                    },
                    '& .MuiInputBase-input': {
                      fontFamily: 'Arial, Tahoma, sans-serif',
                      direction: 'rtl',
                      textAlign: 'right',
                      lineHeight: '1.5',
                      padding: '16.5px 14px'
                    },
                    '& .MuiInputLabel-root': {
                      fontFamily: 'Arial, Tahoma, sans-serif',
                      direction: 'rtl',
                      textAlign: 'right'
                    },
                    '& .MuiInputBase-input.Mui-disabled': {
                      WebkitTextFillColor: '#666',
                      color: '#666'
                    }
                  }}
                />
                <ErrorMessage error={errors.nameAr} touched={touched.nameAr} />
              </FormControl>
            </Grid>

            <Grid item sm={12} md={6}>
              <FormControl fullWidth>
                <TextField
                  label={t('Name (English)')}
                  name='nameEn'
                  value={values.nameEn}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  InputProps={{
                    disabled: mode === 'View'
                  }}
                  sx={{
                    '& .MuiInputBase-input.Mui-disabled': {
                      WebkitTextFillColor: '#666',
                      color: '#666'
                    }
                  }}
                />
                <ErrorMessage error={errors.nameEn} touched={touched.nameEn} />
              </FormControl>
            </Grid>

            <Grid item sm={12} md={6}>
              <FormControl fullWidth>
                <TextField
                  label={t('Project Number')}
                  name='projectNo'
                  type='number'
                  value={values.projectNo}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  onKeyDown={preventInvalidDecimalInput}
                  inputProps={{
                    min: 1,
                    step: 1
                  }}
                  InputProps={{
                    disabled: mode === 'View'
                  }}
                  sx={{
                    '& .MuiInputBase-input.Mui-disabled': {
                      WebkitTextFillColor: '#666',
                      color: '#666'
                    }
                  }}
                />
                <ErrorMessage error={errors.projectNo} touched={touched.projectNo} />
              </FormControl>
            </Grid>

            <Grid item sm={12} md={6}>
              <FormControl fullWidth>
                <InputLabel>{t('Project Status')}</InputLabel>
                <Select
                  name='projectStatus'
                  value={values.projectStatus}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  disabled={mode === 'View'}
                  label={t('Project Status')}
                  sx={{
                    '& .MuiSelect-select.Mui-disabled': {
                      WebkitTextFillColor: '#666',
                      color: '#666'
                    }
                  }}
                >
                  {ProjectStatusOptions.map(option => (
                    <MenuItem key={option.value} value={option.value}>
                      {t(option.label)}
                    </MenuItem>
                  ))}
                </Select>
                <ErrorMessage error={errors.projectStatus} touched={touched.projectStatus} />
              </FormControl>
            </Grid>

            <Grid item sm={12} md={6}>
              <FormControl fullWidth>
                <TextField
                  label={t('Consultant Name (English)')}
                  name='consultantNameEn'
                  value={values.consultantNameEn}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  InputProps={{
                    disabled: mode === 'View'
                  }}
                  sx={{
                    '& .MuiInputBase-input.Mui-disabled': {
                      WebkitTextFillColor: '#666',
                      color: '#666'
                    }
                  }}
                />
                <ErrorMessage error={errors.consultantNameEn} touched={touched.consultantNameEn} />
              </FormControl>
            </Grid>

            <Grid item sm={12} md={6}>
              <FormControl fullWidth>
                <TextField
                  label={t('Consultant Name (Arabic)')}
                  name='consultantNameAr'
                  value={values.consultantNameAr}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  // multiline
                  // rows={2}
                  InputProps={{
                    disabled: mode === 'View'
                  }}
                  sx={{
                    '& .MuiInputBase-root': {
                      minHeight: 'auto',
                      height: 'auto'
                    },
                    '& .MuiInputBase-input': {
                      fontFamily: 'Arial, Tahoma, sans-serif',
                      direction: 'rtl',
                      textAlign: 'right',
                      lineHeight: '1.5',
                      padding: '16.5px 14px'
                    },
                    '& .MuiInputLabel-root': {
                      fontFamily: 'Arial, Tahoma, sans-serif',
                      direction: 'rtl',
                      textAlign: 'right'
                    },
                    '& .MuiInputBase-input.Mui-disabled': {
                      WebkitTextFillColor: '#666',
                      color: '#666'
                    }
                  }}
                />
                <ErrorMessage error={errors.consultantNameAr} touched={touched.consultantNameAr} />
              </FormControl>
            </Grid>

            <Grid item sm={12} md={6}>
              <FormControl fullWidth>
                <TextField
                  label={t('Start Date')}
                  name='startDate'
                  type='date'
                  value={values.startDate}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  InputProps={{
                    disabled: mode === 'View'
                  }}
                  InputLabelProps={{
                    shrink: true
                  }}
                  sx={{
                    '& .MuiInputBase-input.Mui-disabled': {
                      WebkitTextFillColor: '#666',
                      color: '#666'
                    }
                  }}
                />
                <ErrorMessage error={errors.startDate} touched={touched.startDate} />
              </FormControl>
            </Grid>

            <Grid item sm={12} md={6}>
              <FormControl fullWidth>
                <TextField
                  label={t('End Date')}
                  name='endDate'
                  type='date'
                  value={values.endDate}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  InputProps={{
                    disabled: mode === 'View'
                  }}
                  InputLabelProps={{
                    shrink: true
                  }}
                  inputProps={{
                    min: values.startDate || undefined
                  }}
                  sx={{
                    '& .MuiInputBase-input.Mui-disabled': {
                      WebkitTextFillColor: '#666',
                      color: '#666'
                    }
                  }}
                />
                <ErrorMessage error={errors.endDate} touched={touched.endDate} />
              </FormControl>
            </Grid>

            <Grid item sm={12} md={6}>
              <FormControl fullWidth>
                <TextField
                  label={t('Planned Completion Rate')}
                  name='plannedCompletionRate'
                  type='number'
                  value={values.plannedCompletionRate}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  onKeyDown={preventInvalidDecimalInput}
                  InputProps={{
                    disabled: mode === 'View'
                  }}
                  inputProps={{ min: 0, max: 100 }}
                  sx={{
                    '& .MuiInputBase-input.Mui-disabled': {
                      WebkitTextFillColor: '#666',
                      color: '#666'
                    }
                  }}
                />
                <ErrorMessage error={errors.plannedCompletionRate} touched={touched.plannedCompletionRate} />
              </FormControl>
            </Grid>

            <Grid item sm={12} md={6}>
              <FormControl fullWidth>
                <TextField
                  label={t('Actual Completion')}
                  name='actualCompletionRate'
                  type='number'
                  value={values.actualCompletionRate}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  onKeyDown={preventInvalidDecimalInput}
                  InputProps={{
                    disabled: mode === 'View'
                  }}
                  inputProps={{ min: 0, max: 100 }}
                  sx={{
                    '& .MuiInputBase-input.Mui-disabled': {
                      WebkitTextFillColor: '#666',
                      color: '#666'
                    }
                  }}
                />
                <ErrorMessage error={errors.actualCompletionRate} touched={touched.actualCompletionRate} />
              </FormControl>
            </Grid>

            <Grid item sm={12} md={6}>
              <FormControl fullWidth>
                <TextField
                  label={t('Disbursement Rate')}
                  name='expenseRate'
                  type='number'
                  value={values.expenseRate}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  onKeyDown={preventInvalidDecimalInput}
                  InputProps={{
                    disabled: mode === 'View'
                  }}
                  inputProps={{ min: 0, max: 100 }}
                  sx={{
                    '& .MuiInputBase-input.Mui-disabled': {
                      WebkitTextFillColor: '#666',
                      color: '#666'
                    }
                  }}
                />
                <ErrorMessage error={errors.expenseRate} touched={touched.expenseRate} />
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
          {mode !== 'View' && (
            <Button
              onClick={() => handleSubmit()}
              variant='contained'
              disabled={loading || (mode === 'Edit' && !hasChanges)}
            >
              {t('Save')}
            </Button>
          )}
          <Button
            onClick={toggle}
            variant='outlined'
            color='inherit'
            type='button'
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
        open={loading}
      >
        <FallbackSpinner />
      </Backdrop>
    </Dialog>
  )
}

export default ProjectModal

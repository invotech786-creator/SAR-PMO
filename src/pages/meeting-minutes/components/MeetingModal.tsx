import { FC, useState, useEffect, useCallback, useMemo } from 'react'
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
  Chip,
  IconButton,
  Typography,
  Box,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  useTheme
} from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import FallbackSpinner from 'src/@core/components/spinner'
import Icon from 'src/@core/components/icon'
import * as yup from 'yup'
import { useFormik } from 'formik'

import { ErrorMessage } from 'src/components'
import { useMeetingStore, useCompanyStore, useUserStore, useJobTitleStore, useLocationStore } from 'src/store'
import { useTranslation } from 'react-i18next'
import {
  IMeeting,
  IMeetingFormData,
  ProcessStatusOptions,
  ParticipantStatusOptions,
  ICompany,
  IUser,
  IJobTitle,
  ILocation,
  IMeetingProcess,
  IAgendaItem,
  IDiscussionSubject,
  ITranslatableText
} from 'src/types'
import {
  arabicCharacterRequiredMessage,
  arabicNameOrNumberPattern,
  englishCharacterRequiredMessage,
  englishNameOrNumberPattern,
  fieldRequiredMessage
} from 'src/utils'

interface Props {
  open: boolean
  toggle: () => void
  meeting?: IMeeting
  mode: 'Add' | 'Edit' | 'View'
}

const MeetingModal: FC<Props> = ({ open, toggle, meeting, mode }) => {
  const theme = useTheme()
  const { createMeeting, updateMeeting } = useMeetingStore()
  const { getCompanies, companies } = useCompanyStore()
  const { getUsers, users } = useUserStore()
  const { getJobTitles, jobTitles } = useJobTitleStore()
  const { getLocations, locations } = useLocationStore()
  const { t, i18n } = useTranslation()

  const [loading, setLoading] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [participantsChanged, setParticipantsChanged] = useState(false)
  const [processesChanged, setProcessesChanged] = useState(false)
  const [previousProcessesChanged, setPreviousProcessesChanged] = useState(false)

  const [meetingProcesses] = useState<IMeetingProcess[]>([])

  const validationSchema = yup.object().shape({
    title: yup.object().shape({
      ar: yup.string().required(t('This field is required')),
      en: yup.string().required(t('This field is required'))
    }),
    purpose: yup.object().shape({
      ar: yup
        .string()
        .required(t('This field is required'))
        .min(3, t('Purpose must be at least 3 characters'))
        .max(500, t('Purpose cannot exceed 500 characters')),
      en: yup
        .string()
        .required(t('This field is required'))
        .min(3, t('Purpose must be at least 3 characters'))
        .max(500, t('Purpose cannot exceed 500 characters'))
    }),
    date: yup.string().required(t('This field is required')),
    startTime: yup.string().required(t('This field is required')),
    endTime: yup
      .string()
      .required(t('This field is required'))
      .test('is-after-start', t('End time must be after start time'), function(value) {
        const { startTime } = this.parent
        if (!value || !startTime) return true
        return value > startTime
      }),
    organizerId: yup.string().required(t('This field is required')),
    locationId: yup.string().required(t('This field is required'))
  })

  const initialValues: IMeetingFormData = useMemo(
    () => ({
      title: meeting?.title ? meeting.title : { ar: '', en: '' },
      purpose: meeting?.purpose ? meeting.purpose : { ar: '', en: '' },
      date: meeting?.date ? meeting.date.split('T')[0] : '',
      startTime: meeting?.startTime || '',
      endTime: meeting?.endTime || '',
      status: meeting?.status || 'not_confirmed',
      organizerId: typeof meeting?.organizerId === 'string' ? meeting.organizerId : meeting?.organizerId?._id || '',
      locationId: typeof meeting?.locationId === 'string' ? meeting.locationId : meeting?.locationId?._id || '',
      meetingAgenda: meeting?.meetingAgenda?.length ? meeting.meetingAgenda : [{ ar: '', en: '' }],
      previousProcesses:
        meeting?.previousProcesses?.map(pp => ({
          previousProcesses: pp.previousProcesses,
          deliver_date: pp.deliver_date ? pp.deliver_date.split('T')[0] : '',
          status: pp.status,
          company: typeof pp.company === 'string' ? pp.company : pp.company?._id || ''
        })) || [],
      processes:
        meeting?.processes?.map(p => ({
          process: p.process,
          deliver_date: p.deliver_date ? p.deliver_date.split('T')[0] : '',
          status: p.status,
          company: typeof p.company === 'string' ? p.company : p.company?._id || ''
        })) || [],
      discussion_subjects: meeting?.discussion_subjects?.length ? meeting.discussion_subjects : [{ ar: '', en: '' }],
      participants:
        meeting?.participants?.map(p => ({
          user: typeof p.user === 'string' ? p.user : p.user?._id || '',
          status: p.status || 'tentative' // Ensure status has a default value
        })) || []
    }),
    [meeting]
  )

  const onSubmit = async (values: IMeetingFormData) => {
    setLoading(true)
    setSubmitError('')
    try {
      // Validate that all selected participants are active users
      const inactiveParticipants = values.participants
        .map(p => (users || []).find(user => user._id === p.user))
        .filter(user => user && user.isActive === false)

      if (inactiveParticipants.length > 0) {
        const inactiveNames = inactiveParticipants.map(user =>
          i18n.language === 'ar' ? (user?.nameAr || user?.nameEn) : (user?.nameEn || user?.nameAr)
        ).join(', ')
        setSubmitError(`${t('Cannot add inactive users as participants')}: ${inactiveNames}`)
        setLoading(false)
        return
      }

      const processedValues = {
        ...values,
        participants: values.participants.map(p => ({
          user: p.user,
          status: p.status || 'tentative' // Ensure status always has a value
        })),
        previousProcesses: values.previousProcesses.filter(
          pp => pp.previousProcesses?.trim() && pp.deliver_date && pp.company
        ),
        processes: values.processes.filter(p => p.process?.trim() && p.deliver_date && p.company)
      }

      let result
      if (mode === 'Add') {
        result = await createMeeting(processedValues)
      } else {
        result = await updateMeeting(meeting?._id || '', processedValues)
      }

      if (result.success == true) {
        resetForm({ values: initialValues })
        toggle()
      } else {
        console.error('Error submitting meeting form:', result.message)
        setSubmitError(
          result.message || t('An error occurred while saving the meeting. Please check your input and try again.')
        )
      }
    } catch (error) {
      console.error('Error submitting meeting form:', error)
      setSubmitError(t('An error occurred while saving the meeting. Please check your input and try again.'))
    } finally {
      setLoading(false)
    }
  }

  const {
    values,
    errors,
    touched,
    handleChange,
    handleBlur,
    handleSubmit,
    setFieldValue,
    setFieldTouched,
    resetForm,
    dirty
  } = useFormik({
    initialValues,
    validationSchema,
    onSubmit,
    enableReinitialize: false
  })

  useEffect(() => {
    if (open) {
      setSubmitError('')
      setParticipantsChanged(false)
      setProcessesChanged(false)
      setPreviousProcessesChanged(false)
      resetForm({ values: initialValues })
      getCompanies({ limit: 1000 })
      getUsers({ limit: 1000 })
      getJobTitles({ limit: 1000 })
      getLocations({ limit: 1000 })
    }
  }, [open, initialValues, resetForm])

  useEffect(() => {
    if (open) {
      const fixIconColors = () => {
        const isDarkMode = theme.palette.mode === 'dark'
        const dateInputs = document.querySelectorAll('input[type="date"]')
        const timeInputs = document.querySelectorAll('input[type="time"]')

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

        timeInputs.forEach(input => {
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

      fixIconColors()
      const timer = setTimeout(fixIconColors, 100)
      return () => clearTimeout(timer)
    }
  }, [open, theme.palette.mode])

  const addAgendaItem = () => {
    setFieldValue('meetingAgenda', [...values.meetingAgenda, { ar: '', en: '' }])
  }

  const removeAgendaItem = (index: number) => {
    const newAgenda = values.meetingAgenda.filter((_, i) => i !== index)
    setFieldValue('meetingAgenda', newAgenda)
  }

  const addDiscussionSubject = () => {
    setFieldValue('discussion_subjects', [...values.discussion_subjects, { ar: '', en: '' }])
  }

  const removeDiscussionSubject = (index: number) => {
    const newSubjects = values.discussion_subjects.filter((_, i) => i !== index)
    setFieldValue('discussion_subjects', newSubjects)
  }

  const addParticipant = () => {
    const newParticipant = { user: '', status: 'tentative' }
    const newParticipants = [...values.participants, newParticipant]
    setFieldValue('participants', newParticipants)
  }

  const removeParticipant = (index: number) => {
    const newParticipants = values.participants.filter((_, i) => i !== index)
    setFieldValue('participants', newParticipants)
  }

  const addPreviousProcess = () => {
    setFieldValue('previousProcesses', [
      ...values.previousProcesses,
      { previousProcesses: '', deliver_date: '', status: 'pending', company: '' }
    ])
  }

  const removePreviousProcess = (index: number) => {
    const newPreviousProcesses = values.previousProcesses.filter((_, i) => i !== index)
    setFieldValue('previousProcesses', newPreviousProcesses)
  }

  const addProcess = () => {
    setFieldValue('processes', [...values.processes, { process: '', deliver_date: '', status: 'pending', company: '' }])
  }

  const removeProcess = (index: number) => {
    const newProcesses = values.processes.filter((_, i) => i !== index)
    setFieldValue('processes', newProcesses)
  }

  const filterArabicInput = (value: string) => {
    return value.replace(/[^[\u0600-\u06FF0-9\s\p{P}\p{S}]/gu, '')
  }

  const filterEnglishInput = (value: string) => {
    return value.replace(/[^A-Za-z0-9\s\p{P}\p{S}]/gu, '')
  }

  return (
    <Dialog fullWidth maxWidth='xl' open={open} onClose={toggle}>
      <form onSubmit={e => e.preventDefault()}>
        <DialogTitle
          sx={{
            textAlign: 'center',
            fontSize: '1.5rem !important',
            px: theme => [`${theme.spacing(5)} !important`, `${theme.spacing(15)} !important`],
            pt: theme => [`${theme.spacing(8)} !important`, `${theme.spacing(12.5)} !important`],
            position: 'relative'
          }}
        >
          {t(`${mode} Meeting`)}
          <IconButton
            onClick={toggle}
            sx={{
              position: 'absolute',
              right: 8,
              top: 8,
              color: 'text.secondary'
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
            <Grid item xs={12}>
              <Box
                sx={{
                  backgroundColor: 'primary.main',
                  color: 'white',
                  py: 2,
                  px: 3,
                  borderRadius: 1,
                  mb: 4,
                  textAlign: 'center'
                }}
              >
                <Typography variant='h6' sx={{ fontWeight: 600, color: 'white' }}>
                  {t('Meeting Information')}
                </Typography>
              </Box>
            </Grid>

            <Grid item sm={12} md={6}>
              <FormControl fullWidth>
                <TextField
                  label={t('Meeting Title (Arabic)')}
                  value={values.title.ar}
                  onChange={e => setFieldValue('title.ar', filterArabicInput(e.target.value))}
                  onBlur={() => setFieldTouched('title.ar', true)}
                  disabled={mode === 'View'}
                  data-field='arabic'
                />
                <ErrorMessage error={errors.title?.ar} touched={touched.title?.ar} />
              </FormControl>
            </Grid>

            <Grid item sm={12} md={6}>
              <FormControl fullWidth>
                <TextField
                  label={t('Meeting Title (English)')}
                  value={values.title.en}
                  onChange={e => setFieldValue('title.en', filterEnglishInput(e.target.value))}
                  onBlur={() => setFieldTouched('title.en', true)}
                  disabled={mode === 'View'}
                  data-field='english'
                />
                <ErrorMessage error={errors.title?.en} touched={touched.title?.en} />
              </FormControl>
            </Grid>

            <Grid item sm={12} md={6}>
              <FormControl fullWidth>
                <TextField
                  label={t('Purpose (Arabic)')}
                  multiline
                  rows={3}
                  value={values.purpose.ar}
                  onChange={e => {
                    const value = filterArabicInput(e.target.value)
                    setFieldValue('purpose.ar', value)
                    setFieldTouched('purpose.ar', true)
                  }}
                  onBlur={() => setFieldTouched('purpose.ar', true)}
                  disabled={mode === 'View'}
                  data-field='arabic'
                  helperText={`${values.purpose.ar.length}/500 ${t('characters')}`}
                  error={touched.purpose?.ar && !!errors.purpose?.ar}
                />
                <ErrorMessage error={errors.purpose?.ar} touched={touched.purpose?.ar} />
              </FormControl>
            </Grid>

            <Grid item sm={12} md={6}>
              <FormControl fullWidth>
                <TextField
                  label={t('Purpose (English)')}
                  multiline
                  rows={3}
                  value={values.purpose.en}
                  onChange={e => {
                    const value = filterEnglishInput(e.target.value)
                    setFieldValue('purpose.en', value)
                    setFieldTouched('purpose.en', true)
                  }}
                  onBlur={() => setFieldTouched('purpose.en', true)}
                  disabled={mode === 'View'}
                  data-field='english'
                  helperText={`${values.purpose.en.length}/500 ${t('characters')}`}
                  error={touched.purpose?.en && !!errors.purpose?.en}
                />
                <ErrorMessage error={errors.purpose?.en} touched={touched.purpose?.en} />
              </FormControl>
            </Grid>

            <Grid item sm={12} md={4}>
              <FormControl fullWidth>
                <TextField
                  label={t('Meeting Date')}
                  name='date'
                  type='date'
                  value={values.date}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  disabled={mode === 'View'}
                  InputLabelProps={{ shrink: true }}
                  {...(mode === 'Add' && {
                    inputProps: {
                      min: new Date().toISOString().split('T')[0]
                    }
                  })}
                  sx={{
                    '& .MuiInputAdornment-root': {
                      color: 'text.primary'
                    },
                    '& .MuiInputBase-input': {
                      color: 'text.primary',
                      '&::-webkit-calendar-picker-indicator': {
                        filter: theme.palette.mode === 'dark' ? 'invert(1)' : 'none'
                      }
                    }
                  }}
                />
                <ErrorMessage error={errors.date} touched={touched.date} />
              </FormControl>
            </Grid>

            <Grid item sm={12} md={4}>
              <FormControl fullWidth>
                <TextField
                  label={t('Start Time')}
                  name='startTime'
                  type='time'
                  value={values.startTime}
                  onChange={e => {
                    handleChange(e)
                    // Validate end time when start time changes
                    if (values.endTime && e.target.value >= values.endTime) {
                      setFieldValue('endTime', '')
                    }
                  }}
                  onBlur={handleBlur}
                  disabled={mode === 'View'}
                  InputLabelProps={{ shrink: true }}
                  sx={{
                    '& .MuiInputAdornment-root': {
                      color: 'text.primary'
                    },
                    '& .MuiInputBase-input': {
                      color: 'text.primary',
                      '&::-webkit-calendar-picker-indicator': {
                        filter: theme.palette.mode === 'dark' ? 'invert(1)' : 'none'
                      }
                    }
                  }}
                />
                <ErrorMessage error={errors.startTime} touched={touched.startTime} />
              </FormControl>
            </Grid>

            <Grid item sm={12} md={4}>
              <FormControl fullWidth>
                <TextField
                  label={t('End Time')}
                  name='endTime'
                  type='time'
                  value={values.endTime}
                  onChange={e => {
                    // Only allow end time if it's after start time
                    if (!values.startTime || e.target.value > values.startTime) {
                      handleChange(e)
                    }
                  }}
                  onBlur={handleBlur}
                  disabled={mode === 'View'}
                  InputLabelProps={{ shrink: true }}
                  inputProps={{
                    min: values.startTime || undefined // Set minimum time based on start time
                  }}
                  sx={{
                    '& .MuiInputAdornment-root': {
                      color: 'text.primary'
                    },
                    '& .MuiInputBase-input': {
                      color: 'text.primary',
                      '&::-webkit-calendar-picker-indicator': {
                        filter: theme.palette.mode === 'dark' ? 'invert(1)' : 'none'
                      }
                    }
                  }}
                />
                <ErrorMessage error={errors.endTime} touched={touched.endTime} />
              </FormControl>
            </Grid>

            <Grid item sm={12} md={6}>
              <FormControl fullWidth>
                <InputLabel>{t('Meeting Organizer')}</InputLabel>
                <Select
                  name='organizerId'
                  value={values.organizerId}
                  onChange={handleChange}
                  disabled={mode === 'View'}
                  label={t('Meeting Organizer')}
                >
                  {(companies || []).filter(company => company.isActive === true).map(company => (
                    <MenuItem key={company._id} value={company._id}>
                      {company.nameEn} - {company.nameAr}
                    </MenuItem>
                  ))}
                </Select>
                <ErrorMessage error={errors.organizerId} touched={touched.organizerId} />
              </FormControl>
            </Grid>

            <Grid item sm={12} md={6}>
              <FormControl fullWidth>
                <InputLabel>{t('Location')}</InputLabel>
                <Select
                  name='locationId'
                  value={values.locationId}
                  onChange={handleChange}
                  disabled={mode === 'View'}
                  label={t('Location')}
                >
                  {(locations || []).map(location => (
                    <MenuItem key={location._id} value={location._id}>
                      {location.nameEn} - {location.nameAr}
                    </MenuItem>
                  ))}
                </Select>
                <ErrorMessage error={errors.locationId} touched={touched.locationId} />
              </FormControl>
            </Grid>

            {/* Meeting Agenda */}
            <Grid item xs={12}>
              <Box
                sx={{
                  backgroundColor: 'primary.main',
                  color: 'white',
                  py: 2,
                  px: 3,
                  borderRadius: 1,
                  mb: 4,
                  mt: 4,
                  textAlign: 'center'
                }}
              >
                <Typography variant='h6' sx={{ fontWeight: 600, color: 'white' }}>
                  {t('Meeting Agenda')}
                </Typography>
              </Box>
            </Grid>

            <Grid item xs={12}>
              {mode !== 'View' && (
                <Box display='flex' justifyContent='flex-end' mb={2}>
                  <Button size='small' onClick={addAgendaItem} startIcon={<Icon icon='tabler:plus' />}>
                    {t('Add Item')}
                  </Button>
                </Box>
              )}
              {values.meetingAgenda.map((agendaItem, index) => (
                <Box key={index} display='flex' alignItems='flex-start' mb={2} gap={2}>
                  <Typography sx={{ minWidth: 30, mt: 1 }}>{index + 1}.</Typography>
                  <Grid container spacing={2} sx={{ flexGrow: 1 }}>
                    <Grid item xs={12} md={6}>
                      <TextField
                        fullWidth
                        placeholder={t('Arabic')}
                        value={agendaItem.ar}
                        onChange={e => {
                          const newAgenda = [...values.meetingAgenda]
                          newAgenda[index] = { ...newAgenda[index], ar: filterArabicInput(e.target.value) }
                          setFieldValue('meetingAgenda', newAgenda)
                        }}
                        disabled={mode === 'View'}
                        size='small'
                        data-field='arabic'
                      />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <TextField
                        fullWidth
                        placeholder={t('English')}
                        value={agendaItem.en}
                        onChange={e => {
                          const newAgenda = [...values.meetingAgenda]
                          newAgenda[index] = { ...newAgenda[index], en: filterEnglishInput(e.target.value) }
                          setFieldValue('meetingAgenda', newAgenda)
                        }}
                        disabled={mode === 'View'}
                        size='small'
                        data-field='english'
                      />
                    </Grid>
                  </Grid>
                  {mode !== 'View' && values.meetingAgenda.length > 1 && (
                    <IconButton onClick={() => removeAgendaItem(index)} size='small'>
                      <Icon icon='tabler:x' />
                    </IconButton>
                  )}
                </Box>
              ))}
            </Grid>

            {/* Participants */}
            <Grid item xs={12}>
              <Box
                sx={{
                  backgroundColor: 'primary.main',
                  color: 'white',
                  py: 2,
                  px: 3,
                  borderRadius: 1,
                  mb: 4,
                  mt: 4,
                  textAlign: 'center'
                }}
              >
                <Typography variant='h6' sx={{ fontWeight: 600, color: 'white' }}>
                  {t('Attendees')}
                </Typography>
              </Box>
              {mode !== 'View' && (
                <Button onClick={addParticipant} startIcon={<Icon icon='tabler:plus' />} sx={{ mb: 2 }}>
                  {t('Add Participant')}
                </Button>
              )}
              <TableContainer component={Paper}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>{t('Name')}</TableCell>
                      <TableCell>{t('Job Title')}</TableCell>
                      <TableCell>{t('Company')}</TableCell>
                      <TableCell>{t('Status')}</TableCell>
                      {mode !== 'View' && <TableCell>{t('Actions')}</TableCell>}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {values.participants.map((participant, index) => {
                      const selectedUser = (users || []).find(user => user._id === participant.user)
                      const userJobTitle = selectedUser?.jobTitle || selectedUser?.jobTitleId
                      const userCompany = selectedUser?.company || selectedUser?.companyId

                      return (
                        <TableRow key={index}>
                          <TableCell>
                            <Select
                              fullWidth
                              value={participant.user}
                              onChange={e => {
                                const selectedUserId = e.target.value
                                const selectedUser = (users || []).find(user => user._id === selectedUserId)

                                // Check if selected user is inactive
                                if (selectedUser && selectedUser.isActive === false) {
                                  const userName = i18n.language === 'ar' ? (selectedUser.nameAr || selectedUser.nameEn) : (selectedUser.nameEn || selectedUser.nameAr)
                                  setSubmitError(`${t('Cannot select inactive user')}: ${userName}`)
                                  return
                                }

                                // Clear any previous error
                                setSubmitError('')

                                const newParticipants = [...values.participants]
                                newParticipants[index] = {
                                  ...newParticipants[index],
                                  user: selectedUserId,
                                  status: newParticipants[index].status || 'tentative' // Ensure status is preserved or set to default
                                }
                                setFieldValue('participants', newParticipants)
                              }}
                              disabled={mode === 'View'}
                              size='small'
                            >
                              {(users || []).filter(user => user.isActive !== false).map(user => (
                                <MenuItem key={user._id} value={user._id}>
                                  {user.nameEn} - {user.nameAr}
                                </MenuItem>
                              ))}
                            </Select>
                          </TableCell>
                          <TableCell>
                            <TextField
                              fullWidth
                              value={
                                typeof userJobTitle === 'object' && userJobTitle !== null
                                  ? `${userJobTitle.nameEn} - ${userJobTitle.nameAr}`
                                  : ''
                              }
                              disabled
                              size='small'
                              placeholder={!selectedUser ? t('Select user first') : t('No job title')}
                            />
                          </TableCell>
                          <TableCell>
                            <TextField
                              fullWidth
                              value={
                                typeof userCompany === 'object' && userCompany !== null
                                  ? `${userCompany.nameEn} - ${userCompany.nameAr}`
                                  : ''
                              }
                              disabled
                              size='small'
                              placeholder={!selectedUser ? t('Select user first') : t('No company')}
                            />
                          </TableCell>
                          <TableCell>
                            <Select
                              fullWidth
                              value={participant.status || 'tentative'}
                              onChange={e => {
                                const newParticipants = [...values.participants]
                                newParticipants[index] = { ...newParticipants[index], status: e.target.value }
                                setFieldValue('participants', newParticipants)
                                setFieldTouched('participants', true)
                                setParticipantsChanged(true)
                              }}
                              disabled={mode === 'View'}
                              size='small'
                            >
                              {ParticipantStatusOptions.map(option => (
                                <MenuItem key={option.value} value={option.value}>
                                  {i18n.language === 'ar' ? option.labelAr : option.label}
                                </MenuItem>
                              ))}
                            </Select>
                          </TableCell>
                          {mode !== 'View' && (
                            <TableCell>
                              <IconButton onClick={() => removeParticipant(index)} size='small'>
                                <Icon icon='tabler:trash' />
                              </IconButton>
                            </TableCell>
                          )}
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            </Grid>

            {/* Previous Processes */}
            <Grid item xs={12}>
              <Box
                sx={{
                  backgroundColor: 'primary.main',
                  color: 'white',
                  py: 2,
                  px: 3,
                  borderRadius: 1,
                  mb: 4,
                  mt: 4,
                  textAlign: 'center'
                }}
              >
                <Typography variant='h6' sx={{ fontWeight: 600, color: 'white' }}>
                  {t('Previous Processes')}
                </Typography>
              </Box>
              {mode !== 'View' && (
                <Button onClick={addPreviousProcess} startIcon={<Icon icon='tabler:plus' />} sx={{ mb: 2 }}>
                  {t('Add Previous Process')}
                </Button>
              )}
              <TableContainer component={Paper}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>{t('Previous Process')}</TableCell>
                      <TableCell>{t('Delivery Date')}</TableCell>
                      <TableCell>{t('Status')}</TableCell>
                      <TableCell>{t('Company')}</TableCell>
                      {mode !== 'View' && <TableCell>{t('Actions')}</TableCell>}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {values.previousProcesses.map((previousProcess, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <TextField
                            fullWidth
                            value={previousProcess.previousProcesses}
                            onChange={e => {
                              const newPreviousProcesses = [...values.previousProcesses]
                              newPreviousProcesses[index].previousProcesses = e.target.value
                              setFieldValue('previousProcesses', newPreviousProcesses)
                              setPreviousProcessesChanged(true)
                            }}
                            disabled={mode === 'View'}
                            size='small'
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            fullWidth
                            type='date'
                            value={previousProcess.deliver_date}
                            onChange={e => {
                              const newPreviousProcesses = [...values.previousProcesses]
                              newPreviousProcesses[index].deliver_date = e.target.value
                              setFieldValue('previousProcesses', newPreviousProcesses)
                              setPreviousProcessesChanged(true)
                            }}
                            disabled={mode === 'View'}
                            size='small'
                            InputLabelProps={{ shrink: true }}
                          />
                        </TableCell>
                        <TableCell>
                          <Select
                            fullWidth
                            value={previousProcess.status}
                            onChange={e => {
                              const newPreviousProcesses = [...values.previousProcesses]
                              newPreviousProcesses[index].status = e.target.value
                              setFieldValue('previousProcesses', newPreviousProcesses)
                              setPreviousProcessesChanged(true)
                            }}
                            disabled={mode === 'View'}
                            size='small'
                          >
                            {ProcessStatusOptions.map(option => (
                              <MenuItem key={option.value} value={option.value}>
                                {i18n.language === 'ar' ? option.labelAr : option.label}
                              </MenuItem>
                            ))}
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Select
                            fullWidth
                            value={
                              typeof previousProcess.company === 'string'
                                ? previousProcess.company
                                : (previousProcess.company as any)?._id || ''
                            }
                            onChange={e => {
                              const newPreviousProcesses = [...values.previousProcesses]
                              newPreviousProcesses[index].company = e.target.value
                              setFieldValue('previousProcesses', newPreviousProcesses)
                              setPreviousProcessesChanged(true)
                            }}
                            disabled={mode === 'View'}
                            size='small'
                            displayEmpty
                            renderValue={selected => {
                              if (!selected) {
                                return <em style={{ color: '#999' }}>{t('Select Company')}</em>
                              }
                              const company = (companies || []).find(c => c._id === selected)
                              return company ? `${company.nameEn} - ${company.nameAr}` : selected
                            }}
                          >
                            <MenuItem disabled value=''>
                              <em>{t('Select Company')}</em>
                            </MenuItem>
                            {(companies || []).map(company => (
                              <MenuItem key={company._id} value={company._id}>
                                {company.nameEn} - {company.nameAr}
                              </MenuItem>
                            ))}
                          </Select>
                        </TableCell>
                        {mode !== 'View' && (
                          <TableCell>
                            <IconButton onClick={() => removePreviousProcess(index)} size='small'>
                              <Icon icon='tabler:trash' />
                            </IconButton>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Grid>

            {/* Current Processes */}
            <Grid item xs={12}>
              <Box
                sx={{
                  backgroundColor: 'primary.main',
                  color: 'white',
                  py: 2,
                  px: 3,
                  borderRadius: 1,
                  mb: 4,
                  mt: 4,
                  textAlign: 'center'
                }}
              >
                <Typography variant='h6' sx={{ fontWeight: 600, color: 'white' }}>
                  {t('Current Processes')}
                </Typography>
              </Box>
              {mode !== 'View' && (
                <Button onClick={addProcess} startIcon={<Icon icon='tabler:plus' />} sx={{ mb: 2 }}>
                  {t('Add Current Process')}
                </Button>
              )}
              <TableContainer component={Paper}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>{t('Process')}</TableCell>
                      <TableCell>{t('Delivery Date')}</TableCell>
                      <TableCell>{t('Status')}</TableCell>
                      <TableCell>{t('Company')}</TableCell>
                      {mode !== 'View' && <TableCell>{t('Actions')}</TableCell>}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {values.processes.map((process, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <TextField
                            fullWidth
                            value={process.process}
                            onChange={e => {
                              const newProcesses = [...values.processes]
                              newProcesses[index].process = e.target.value
                              setFieldValue('processes', newProcesses)
                              setProcessesChanged(true)
                            }}
                            disabled={mode === 'View'}
                            size='small'
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            fullWidth
                            type='date'
                            value={process.deliver_date}
                            onChange={e => {
                              const newProcesses = [...values.processes]
                              newProcesses[index].deliver_date = e.target.value
                              setFieldValue('processes', newProcesses)
                              setProcessesChanged(true)
                            }}
                            disabled={mode === 'View'}
                            size='small'
                            InputLabelProps={{ shrink: true }}
                          />
                        </TableCell>
                        <TableCell>
                          <Select
                            fullWidth
                            value={process.status}
                            onChange={e => {
                              const newProcesses = [...values.processes]
                              newProcesses[index].status = e.target.value
                              setFieldValue('processes', newProcesses)
                              setProcessesChanged(true)
                            }}
                            disabled={mode === 'View'}
                            size='small'
                          >
                            {ProcessStatusOptions.map(option => (
                              <MenuItem key={option.value} value={option.value}>
                                {i18n.language === 'ar' ? option.labelAr : option.label}
                              </MenuItem>
                            ))}
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Select
                            fullWidth
                            value={typeof process.company === 'string' ? process.company : (process.company as any)?._id || ''}
                            onChange={e => {
                              const newProcesses = [...values.processes]
                              newProcesses[index].company = e.target.value
                              setFieldValue('processes', newProcesses)
                              setProcessesChanged(true)
                            }}
                            disabled={mode === 'View'}
                            size='small'
                            displayEmpty
                            renderValue={selected => {
                              if (!selected) {
                                return <em style={{ color: '#999' }}>{t('Select Company')}</em>
                              }
                              const company = (companies || []).find(c => c._id === selected)
                              return company ? `${company.nameEn} - ${company.nameAr}` : selected
                            }}
                          >
                            <MenuItem disabled value=''>
                              <em>{t('Select Company')}</em>
                            </MenuItem>
                            {(companies || []).map(company => (
                              <MenuItem key={company._id} value={company._id}>
                                {company.nameEn} - {company.nameAr}
                              </MenuItem>
                            ))}
                          </Select>
                        </TableCell>
                        {mode !== 'View' && (
                          <TableCell>
                            <IconButton onClick={() => removeProcess(index)} size='small'>
                              <Icon icon='tabler:trash' />
                            </IconButton>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Grid>

            {/* Discussion Topics */}
            <Grid item xs={12}>
              <Box
                sx={{
                  backgroundColor: 'primary.main',
                  color: 'white',
                  py: 2,
                  px: 3,
                  borderRadius: 1,
                  mb: 4,
                  mt: 4,
                  textAlign: 'center'
                }}
              >
                <Typography variant='h6' sx={{ fontWeight: 600, color: 'white' }}>
                  {t('Discussion Topics')}
                </Typography>
              </Box>
            </Grid>

            <Grid item xs={12}>
              {mode !== 'View' && (
                <Box display='flex' justifyContent='flex-end' mb={2}>
                  <Button size='small' onClick={addDiscussionSubject} startIcon={<Icon icon='tabler:plus' />}>
                    {t('Add Topic')}
                  </Button>
                </Box>
              )}
              {values.discussion_subjects.map((subject, index) => (
                <Box key={index} display='flex' alignItems='flex-start' mb={2} gap={2}>
                  <Typography sx={{ minWidth: 30, mt: 1 }}>{index + 1}.</Typography>
                  <Grid container spacing={2} sx={{ flexGrow: 1 }}>
                    <Grid item xs={12} md={6}>
                      <TextField
                        fullWidth
                        multiline
                        rows={2}
                        placeholder={t('Arabic')}
                        value={subject.ar}
                        onChange={e => {
                          const newSubjects = [...values.discussion_subjects]
                          newSubjects[index] = { ...newSubjects[index], ar: filterArabicInput(e.target.value) }
                          setFieldValue('discussion_subjects', newSubjects)
                        }}
                        disabled={mode === 'View'}
                        size='small'
                        data-field='arabic'
                      />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <TextField
                        fullWidth
                        multiline
                        rows={2}
                        placeholder={t('English')}
                        value={subject.en}
                        onChange={e => {
                          const newSubjects = [...values.discussion_subjects]
                          newSubjects[index] = { ...newSubjects[index], en: filterEnglishInput(e.target.value) }
                          setFieldValue('discussion_subjects', newSubjects)
                        }}
                        disabled={mode === 'View'}
                        size='small'
                        data-field='english'
                      />
                    </Grid>
                  </Grid>
                  {mode !== 'View' && values.discussion_subjects.length > 1 && (
                    <IconButton onClick={() => removeDiscussionSubject(index)} size='small'>
                      <Icon icon='tabler:x' />
                    </IconButton>
                  )}
                </Box>
              ))}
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
          {submitError && (
            <Box sx={{ width: '100%', mb: 2 }}>
              <Typography color='error' variant='body2' sx={{ textAlign: 'center' }}>
                {submitError}
              </Typography>
            </Box>
          )}
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
            {mode !== 'View' && (
              <Button
                onClick={() => handleSubmit()}
                variant='contained'
                disabled={
                  loading ||
                  (mode === 'Edit' && !dirty && !participantsChanged && !processesChanged && !previousProcessesChanged)
                }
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
          </Box>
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

export default MeetingModal

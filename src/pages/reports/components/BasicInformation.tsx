import React, { useState, useEffect, forwardRef } from 'react'
import {
  Box,
  Button,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  styled,
  Stack,
  Modal,
  Typography,
  TextField,
  Grid,
  MenuItem,
  IconButton,
  Chip
} from '@mui/material'
import DatePicker from 'react-datepicker'
import DatePickerWrapper from 'src/@core/styles/libs/react-datepicker'
import { Close as CloseIcon, CalendarToday as CalendarIcon } from '@mui/icons-material'
import { Edit as EditIcon, Print as PrintIcon } from '@mui/icons-material'
import { format } from 'date-fns'
import { ar } from 'date-fns/locale'
import { useTranslation } from 'react-i18next'
import useReportStore from 'src/store/useReportStore'
import useProjectStore from 'src/store/useProjectStore'
import useUserStore from 'src/store/useUserStore'
import useAuthStore from 'src/store/useAuthStore'
import { preventInvalidDecimalInput } from 'src/utils'

const StyledTableContainer = styled(TableContainer)<{ component?: React.ElementType }>(({ theme }) => ({
  marginTop: theme.spacing(1),
  border: `1px solid ${theme.palette.mode === 'dark' ? theme.palette.grey : theme.palette.grey[300]}`,
  borderRadius: 0,
  boxShadow: 'none'
}))

const StyledHeaderCell = styled(TableCell)(({ theme }) => ({
  backgroundColor: theme.palette.primary.main,
  color: 'white',
  fontWeight: 600,
  padding: theme.spacing(1.5, 2),
  border: `1px solid ${theme.palette.primary.main}`,
  fontSize: '1rem',
  height: '52px',
  textAlign: 'center'
}))

const StyledTableCell = styled(TableCell)(({ theme }) => ({
  padding: theme.spacing(1.5, 2),
  height: '48px',
  border: `1px solid ${theme.palette.mode === 'dark' ? theme.palette.grey : theme.palette.grey[300]}`,
  verticalAlign: 'top',
  fontSize: '0.875rem'
}))

const StyledLabelCell = styled(StyledTableCell)(({ theme }) => ({
  backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey : theme.palette.grey[50],
  fontWeight: 600,
  color: theme.palette.text.primary,
  minWidth: '160px'
}))

const StyledValueCell = styled(StyledTableCell)(({ theme }) => ({
  backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey : 'white',
  fontWeight: 500
}))

const StyledRow = styled(TableRow)(({ theme }) => ({
  '&:nth-of-type(even)': {
    backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey : theme.palette.grey[25] || 'rgba(0, 0, 0, 0.02)',
    '& .MuiTableCell-root': {
      backgroundColor: 'inherit'
    },
    '& .MuiTableCell-root.label-cell': {
      backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey : theme.palette.grey[75] || 'rgba(0, 0, 0, 0.06)'
    }
  },
  '&.kpi-row': {
    backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey : theme.palette.primary[50] || 'rgba(0, 150, 136, 0.04)',
    '& .MuiTableCell-root': {
      backgroundColor: 'inherit'
    },
    '& .label-cell': {
      backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey : theme.palette.primary[100] || 'rgba(0, 150, 136, 0.08)'
    }
  }
}))

const ActionsBar = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(1),
  marginBottom: theme.spacing(2),
  height: '48px',
  alignItems: 'center',
  justifyContent: 'flex-end'
}))

const StyledActionButton = styled(Button)(({ theme }) => ({
  height: '48px',
  padding: theme.spacing(0, 3),
  fontSize: '0.875rem',
  fontWeight: 500,
  minWidth: '140px'
}))

const ModalStyle = {
  position: 'absolute' as 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: { xs: '90%', sm: '80%', md: '70%', lg: '60%' },
  maxWidth: '800px',
  maxHeight: '90vh',
  overflow: 'auto',
  bgcolor: 'background.paper',
  borderRadius: 2,
  boxShadow: 24,
  p: 4
}

const PrintStyles = `
  @media print {
    body * {
      visibility: hidden;
    }
    .print-content, .print-content * {
      visibility: visible;
    }
    .print-content {
      position: absolute;
      left: 0;
      top: 0;
      width: 100%;
    }
    .no-print {
      display: none !important;
    }
  }
`

const CustomDateInput = forwardRef<HTMLInputElement, any>(({ label, ...props }, ref) => (
  <TextField
    inputRef={ref}
    {...props}
    label={label}
    fullWidth
    InputLabelProps={{ shrink: true }}
    InputProps={{
      sx: { 
        color: theme => theme.palette.mode === 'dark' ? 'white' : 'black'
      },
      endAdornment: (
        <CalendarIcon 
          sx={{ 
            color: theme => theme.palette.mode === 'dark' ? 'white' : 'black',
            cursor: 'pointer'
          }} 
        />
      )
    }}
  />
))

const BasicInformation = () => {
  const { projectInfo, error, fetchAllReports, invalidateCache } = useReportStore()
  const { updateProject, selectedProject, setSelectedProject } = useProjectStore()
  const { users, getUsers } = useUserStore()
  const { t, i18n } = useTranslation()
  const { hasPermission } = useAuthStore()

  const canUpdateReport = hasPermission('report-management', 'update')
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [currentLanguage, setCurrentLanguage] = useState(i18n.language)
  const [saving, setSaving] = useState(false)
  const [isInitialLoad, setIsInitialLoad] = useState(true)
  const [editFormData, setEditFormData] = useState({
    nameAr: '',
    nameEn: '',
    projectNo: 0,
    owningEntity: '',
    consultantNameAr: '',
    consultantNameEn: '',
    projectManager: '',
    startDate: '',
    endDate: '',
    plannedCompletionRate: 0,
    actualCompletionRate: 0,
    projectStatus: 0,
    expenseRate: 0,
    contractValue: 0
  })

  useEffect(() => {
    setCurrentLanguage(i18n.language)
    const handleLanguageChange = (lng: string) => {
      setCurrentLanguage(lng)
    }
    i18n.on('languageChanged', handleLanguageChange)
    return () => {
      i18n.off('languageChanged', handleLanguageChange)
    }
  }, [i18n])

  useEffect(() => {
    getUsers({ limit: 1000, status: 'active' })
  }, [])

  useEffect(() => {
    if (selectedProject && !isInitialLoad) {
      // Reload reports data instead of full page reload
      invalidateCache(selectedProject._id)
      fetchAllReports(true)
    } else if (selectedProject) {
      setIsInitialLoad(false)
    }
  }, [selectedProject?._id])

  const getLocalizedText = (arText?: string, enText?: string): string => {
    if (currentLanguage === 'ar') {
      return arText || enText || t('Not Specified')
    } else {
      return enText || arText || t('Not Specified')
    }
  }

  const initializeFormData = () => {
    if (projectInfo) {
      setEditFormData({
        nameAr: projectInfo.nameAr || '',
        nameEn: projectInfo.nameEn || '',
        projectNo: projectInfo.projectNo || 0,
        owningEntity: projectInfo.owningEntity || '',
        consultantNameAr: projectInfo.consultantNameAr || '',
        consultantNameEn: projectInfo.consultantNameEn || '',
        projectManager: projectInfo.projectManager || '',
        startDate: projectInfo.startDate ? new Date(projectInfo.startDate).toISOString().split('T')[0] : '',
        endDate: projectInfo.endDate ? new Date(projectInfo.endDate).toISOString().split('T')[0] : '',
        plannedCompletionRate: projectInfo.plannedCompletionRate || 0,
        actualCompletionRate: projectInfo.actualCompletionRate || 0,
        projectStatus: projectInfo.projectStatus || 0,
        expenseRate: projectInfo.expenseRate || 0,
        contractValue: projectInfo.contractValue || 0
      })
    }
  }

  if (!selectedProject) {
    return (
      <Alert severity='warning' sx={{ mb: 3 }}>
        {t('Please Select Project')}
      </Alert>
    )
  }

  if (error) {
    return (
      <Alert severity='error' sx={{ mb: 3 }}>
        {error}
      </Alert>
    )
  }

  if (!projectInfo) {
    return (
      <Alert severity='info' sx={{ mb: 3 }}>
        {t('No Financial Data Found')}
      </Alert>
    )
  }

  const formatDate = (date: Date | string | undefined) => {
    if (!date) return t('Not Specified')
    const dateObj = typeof date === 'string' ? new Date(date) : date
    return dateObj.toLocaleDateString(currentLanguage === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const formatPercentage = (value: number | undefined) => {
    if (value === undefined || value === null) return '0%'
    return `${Number(value).toFixed(1)}%`
  }

  const getStatusText = (status: number | undefined) => {
    switch (status) {
      case 0:
        return t('On Time')
      case 1:
        return t('Late')
      case 2:
        return t('Ahead')
      default:
        return t('Not Specified')
    }
  }

  const getStatusChip = (status: number | undefined) => {
    return (
      <Chip
        label={status === 0 ? t('On Time') : status === 1 ? t('Late') : status === 2 ? t('Ahead') : t('Not Specified')}
        sx={{
          backgroundColor: theme => theme.palette.primary.main,
          color: theme => theme.palette.primary.contrastText,
          fontWeight: 700
        }}
        size='small'
      />
    )
  }

  const getProjectManagerName = (projectManagerId?: string) => {
    if (!projectManagerId) return t('Not Specified')

    if (!projectManagerId.match(/^[0-9a-fA-F]{24}$/)) {
      return projectManagerId
    }

    const user = users.find(u => u._id === projectManagerId)
    if (user) {
      return getLocalizedText(user.nameAr, user.nameEn)
    }

    return t('Not Specified')
  }

  const handleEdit = async () => {
    initializeFormData()
    await getUsers({ limit: 1000, status: 'active' })
    setEditModalOpen(true)
  }

  const handleCloseModal = () => {
    setEditModalOpen(false)
  }

  const handleFormChange = (field: string, value: any) => {
    setEditFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleSaveEdit = async () => {
    if (!selectedProject?._id) {
      return
    }

    setSaving(true)
    try {
      const updateData = {
        nameAr: editFormData.nameAr,
        nameEn: editFormData.nameEn,
        projectNo: editFormData.projectNo,
        owningEntity: editFormData.owningEntity,
        consultantNameAr: editFormData.consultantNameAr,
        consultantNameEn: editFormData.consultantNameEn,
        projectManager: editFormData.projectManager,
        startDate: editFormData.startDate,
        endDate: editFormData.endDate,
        plannedCompletionRate: editFormData.plannedCompletionRate,
        actualCompletionRate: editFormData.actualCompletionRate,
        projectStatus: editFormData.projectStatus,
        expenseRate: editFormData.expenseRate,
        contractValue: editFormData.contractValue
      }

      const success = await updateProject(selectedProject._id, updateData)

      if (success) {
        // Refresh the selected project with updated data
        const updatedProject = { ...selectedProject, ...updateData }
        setSelectedProject(updatedProject)
        
        setEditModalOpen(false)
        invalidateCache(selectedProject._id)
        await fetchAllReports(true)
        console.log('Reports refreshed successfully')
      }
    } catch (error) {
      console.error('Error updating project:', error)
    } finally {
      setSaving(false)
    }
  }

  const handlePrint = () => {
    const styleElement = document.createElement('style')
    styleElement.innerHTML = PrintStyles
    document.head.appendChild(styleElement)
    window.print()
    setTimeout(() => {
      document.head.removeChild(styleElement)
    }, 1000)
  }

  return (
    <Box key={currentLanguage}>
      <ActionsBar className='no-print'>
        <Stack direction='row' spacing={1}>
          {canUpdateReport && (
            <StyledActionButton
              sx={{ 
                bgcolor: theme => theme.palette.mode === 'dark' ? theme.palette.primary.main : theme.palette.primary.main,
                color: theme => theme.palette.mode === 'dark' ? 'white' : 'white',
                border: theme => theme.palette.mode === 'dark' ? `1px solid ${theme.palette.primary.main}` : `1px solid ${theme.palette.primary.main}`,
                '&:hover': {
                  bgcolor: theme => theme.palette.mode === 'dark' ? theme.palette.primary.dark : theme.palette.primary.dark,
                  borderColor: theme => theme.palette.mode === 'dark' ? theme.palette.primary.dark : theme.palette.primary.dark
                }
              }}
              variant='outlined'
              startIcon={<EditIcon />}
              onClick={handleEdit}
            >
              {t('Edit Information')}
            </StyledActionButton>
          )}
          <StyledActionButton variant='contained' startIcon={<PrintIcon />} onClick={handlePrint}>
            {t('Print Report')}
          </StyledActionButton>
        </Stack>
      </ActionsBar>

      <div className='print-content'>
        <StyledTableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <StyledHeaderCell colSpan={4}>{t('Project Details')}</StyledHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <StyledRow>
                <StyledLabelCell>{t('Project Name')}</StyledLabelCell>
                <StyledValueCell>{getLocalizedText(projectInfo.nameAr, projectInfo.nameEn)}</StyledValueCell>
                <StyledLabelCell>{t('Project Number')}</StyledLabelCell>
                <StyledValueCell>{projectInfo.projectNo || t('Not Specified')}</StyledValueCell>
              </StyledRow>

              <StyledRow>
                <StyledLabelCell>{t('Owning Entity')}</StyledLabelCell>
                <StyledValueCell>{projectInfo.owningEntity || t('Not Specified')}</StyledValueCell>
                <StyledLabelCell>{t('Consultant')}</StyledLabelCell>
                <StyledValueCell>
                  {getLocalizedText(projectInfo.consultantNameAr, projectInfo.consultantNameEn)}
                </StyledValueCell>
              </StyledRow>

              <StyledRow>
                <StyledLabelCell>{t('Project Manager')}</StyledLabelCell>
                <StyledValueCell>{getProjectManagerName(projectInfo.projectManager)}</StyledValueCell>
              </StyledRow>

              <StyledRow className='kpi-row'>
                <StyledLabelCell>{t('Project Start Date (Site Handover)')}</StyledLabelCell>
                <StyledValueCell>{formatDate(projectInfo.startDate)}</StyledValueCell>
                <StyledLabelCell>{t('Expected End Date')}</StyledLabelCell>
                <StyledValueCell>{formatDate(projectInfo.endDate)}</StyledValueCell>
              </StyledRow>

              <StyledRow>
                <StyledLabelCell>{t('Planned Completion Rate')}</StyledLabelCell>
                <StyledValueCell>
                  <Box component='span' sx={{ fontWeight: 700, color: 'primary.main', fontSize: '1rem' }}>
                    {formatPercentage(projectInfo.plannedCompletionRate)}
                  </Box>
                </StyledValueCell>
                <StyledLabelCell>{t('Actual Completion')}</StyledLabelCell>
                <StyledValueCell>
                  <Box component='span' sx={{ fontWeight: 700, color: 'primary.main', fontSize: '1rem' }}>
                    {formatPercentage(projectInfo.actualCompletionRate)}
                  </Box>
                </StyledValueCell>
              </StyledRow>

              <StyledRow>
                <StyledLabelCell>{t('Project Status')}</StyledLabelCell>
                <StyledValueCell>{getStatusChip(projectInfo.projectStatus)}</StyledValueCell>
                <StyledLabelCell>{t('Disbursement Rate')}</StyledLabelCell>
                <StyledValueCell>
                  <Box component='span' sx={{ fontWeight: 700, color: 'primary.main', fontSize: '1rem' }}>
                    {formatPercentage(projectInfo.expenseRate)}
                  </Box>
                </StyledValueCell>
              </StyledRow>
            </TableBody>
          </Table>
        </StyledTableContainer>
      </div>

      <Modal
        open={editModalOpen}
        onClose={handleCloseModal}
        aria-labelledby='edit-project-modal'
        aria-describedby='edit-project-form'
      >
        <Box sx={ModalStyle}>
          <Box display='flex' justifyContent='space-between' alignItems='center' mb={3}>
            <Typography variant='h5' component='h2'>
              {t('Edit Information')}
            </Typography>
            <IconButton onClick={handleCloseModal} sx={{ color: 'text.primary' }}>
              <CloseIcon />
            </IconButton>
          </Box>

          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label={t('Project Name') + ' (العربي)'}
                value={editFormData.nameAr}
                onChange={e => handleFormChange('nameAr', e.target.value)}
                dir='rtl'
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label={t('Project Name') + ' (English)'}
                value={editFormData.nameEn}
                onChange={e => handleFormChange('nameEn', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label={t('Project Number')}
                type='number'
                value={editFormData.projectNo}
                onChange={e => handleFormChange('projectNo', parseInt(e.target.value) || 0)}
                onKeyDown={preventInvalidDecimalInput}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label={t('Owning Entity')}
                value={editFormData.owningEntity}
                onChange={e => handleFormChange('owningEntity', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label={t('Consultant') + ' (العربي)'}
                value={editFormData.consultantNameAr}
                onChange={e => handleFormChange('consultantNameAr', e.target.value)}
                dir='rtl'
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label={t('Consultant') + ' (English)'}
                value={editFormData.consultantNameEn}
                onChange={e => handleFormChange('consultantNameEn', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                select
                label={t('Project Manager')}
                value={editFormData.projectManager}
                onChange={e => handleFormChange('projectManager', e.target.value)}
              >
                <MenuItem value=''>{t('Select Project Manager')}</MenuItem>
                {users
                  .filter(user => user.isActive)
                  .map(user => (
                    <MenuItem key={user._id} value={user._id}>
                      {getLocalizedText(user.nameAr, user.nameEn)} ({user.email})
                    </MenuItem>
                  ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={6}>
              <DatePickerWrapper>
                <DatePicker
                  selected={editFormData.startDate ? new Date(editFormData.startDate) : null}
                  onChange={(date: Date | null) => {
                    const dateString = date ? date.toISOString().split('T')[0] : ''
                    handleFormChange('startDate', dateString)
                  }}
                  dateFormat="yyyy-MM-dd"
                  customInput={<CustomDateInput label={t('Project Start Date (Site Handover)')} />}
                />
              </DatePickerWrapper>
            </Grid>
            <Grid item xs={12} md={6}>
              <DatePickerWrapper>
                <DatePicker
                  selected={editFormData.endDate ? new Date(editFormData.endDate) : null}
                  onChange={(date: Date | null) => {
                    const dateString = date ? date.toISOString().split('T')[0] : ''
                    handleFormChange('endDate', dateString)
                  }}
                  dateFormat="yyyy-MM-dd"
                  customInput={<CustomDateInput label={t('Expected End Date')} />}
                />
              </DatePickerWrapper>
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label={t('Planned Completion Rate') + ' (%)'}
                type='number'
                value={editFormData.plannedCompletionRate}
                onChange={e => handleFormChange('plannedCompletionRate', parseFloat(e.target.value) || 0)}
                onKeyDown={preventInvalidDecimalInput}
                inputProps={{ min: 0, max: 100 }}
                InputProps={{
                  sx: { color: 'primary.main', fontWeight: 700 }
                }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label={t('Actual Completion') + ' (%)'}
                type='number'
                value={editFormData.actualCompletionRate}
                onChange={e => handleFormChange('actualCompletionRate', parseFloat(e.target.value) || 0)}
                onKeyDown={preventInvalidDecimalInput}
                inputProps={{ min: 0, max: 100 }}
                InputProps={{
                  sx: { color: 'primary.main', fontWeight: 700 }
                }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                select
                label={t('Project Status')}
                value={editFormData.projectStatus}
                onChange={e => handleFormChange('projectStatus', parseInt(e.target.value))}
              >
                <MenuItem value={0}>{t('On Time')}</MenuItem>
                <MenuItem value={1}>{t('Late')}</MenuItem>
                <MenuItem value={2}>{t('Ahead')}</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label={t('Disbursement Rate') + ' (%)'}
                type='number'
                value={editFormData.expenseRate}
                onChange={e => handleFormChange('expenseRate', parseFloat(e.target.value) || 0)}
                onKeyDown={preventInvalidDecimalInput}
                inputProps={{ min: 0, max: 100 }}
                InputProps={{
                  sx: { color: 'primary.main', fontWeight: 700 }
                }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label={t('Contract Value') + ' (SAR)'}
                type='number'
                value={editFormData.contractValue}
                onChange={e => handleFormChange('contractValue', parseFloat(e.target.value) || 0)}
                onKeyDown={preventInvalidDecimalInput}
                inputProps={{ min: 0 }}
              />
            </Grid>
          </Grid>

          <Box display='flex' justifyContent='flex-end' gap={2} mt={4}>
            <Button variant='outlined' onClick={handleCloseModal} disabled={saving}>
              {t('Cancel')}
            </Button>
            <Button variant='contained' onClick={handleSaveEdit} disabled={saving}>
              {saving ? t('Saving...') : t('Save')}
            </Button>
          </Box>
        </Box>
      </Modal>
    </Box>
  )
}

export default BasicInformation

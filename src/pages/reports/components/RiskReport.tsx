import React, { useEffect, useState, useCallback } from 'react'
import {
  Box,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  CircularProgress,
  Alert,
  Paper,
  TablePagination,
  TextField,
  InputAdornment,
  IconButton,
  Button,
  Menu,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  Grid,
  Collapse,
  Divider,
  styled
} from '@mui/material'
import { Search, FilterList, Download, Add, Close, ExpandMore, ExpandLess } from '@mui/icons-material'
import { format } from 'date-fns'
import { ar } from 'date-fns/locale'
import { useTranslation } from 'react-i18next'
import i18n from 'src/configs/i18n'
import * as XLSX from 'xlsx'
import useReportStore from 'src/store/useReportStore'
import useProjectStore from 'src/store/useProjectStore'
import RiskModal from './RiskModal'
import useAuthStore from 'src/store/useAuthStore'

const ActionsBar = styled(Box)(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(1),
  marginBottom: theme.spacing(2),
  height: '48px',
  alignItems: 'center',
  justifyContent: 'space-between'
}))

const FilterCard = styled(Card)(({ theme }) => ({
  position: 'fixed',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: '600px',
  maxWidth: '90vw',
  maxHeight: '80vh',
  zIndex: 9999,
  boxShadow: theme.shadows[16],
  overflow: 'auto',
  // Ensure it doesn't go beyond viewport and is centered
  '@media (max-width: 768px)': {
    width: '95vw',
    maxHeight: '70vh'
  },
  '@media (max-width: 480px)': {
    width: 'calc(100vw - 20px)',
    maxHeight: '70vh'
  }
}))

const RiskIndicator = styled('div')<{ color: string }>(({ color }) => ({
  width: '12px',
  height: '12px',
  borderRadius: '50%',
  backgroundColor: color,
  display: 'inline-block'
}))

const RiskReport = () => {
  const { risks, riskPagination, loading, error, getRisks, createRisk } = useReportStore()
  const { selectedProject } = useProjectStore()
  const { t } = useTranslation()
  const { hasPermission } = useAuthStore()
  const isRTL = i18n.dir() === 'rtl'

  const canCreateRisk = hasPermission('report-management', 'manage-risks')
  const canUpdateRisk = hasPermission('report-management', 'manage-risks')
  const canDeleteRisk = hasPermission('report-management', 'manage-risks')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [searchTerm, setSearchTerm] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [riskModalOpen, setRiskModalOpen] = useState(false)
  const [isModalLoading, setIsModalLoading] = useState(false)
  const [filters, setFilters] = useState({
    category: '',
    source: '',
    effect: '',
    effectField: '',
    probability: '',
    expectedDate: '',
    riskManagementStrategy: '',
    status: ''
  })

  useEffect(() => {
    if (selectedProject?._id && page > 0) {
      getRisks({
        page: page + 1,
        limit: rowsPerPage,
        search: searchTerm
      })
    }
  }, [page, selectedProject?._id, getRisks, rowsPerPage, searchTerm])

  useEffect(() => {
    if (selectedProject?._id && searchTerm !== '') {
      const timeoutId = setTimeout(() => {
        setPage(0)
        getRisks({
          page: 1,
          limit: rowsPerPage,
          search: searchTerm
        })
      }, 500)

      return () => clearTimeout(timeoutId)
    }
  }, [searchTerm, selectedProject?._id, getRisks, rowsPerPage])

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage)
  }

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newRowsPerPage = parseInt(event.target.value, 10)
    setRowsPerPage(newRowsPerPage)
    setPage(0)

    if (selectedProject?._id) {
      getRisks({
        page: 1,
        limit: newRowsPerPage,
        search: searchTerm
      })
    }
  }

  const handleSearch = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value)
    setPage(0)
  }

  if (!selectedProject) {
    return (
      <Alert severity='warning' sx={{ mb: 3 }}>
        {t('Please Select Project')}
      </Alert>
    )
  }

  if (loading && risks.length === 0) {
    return (
      <Box display='flex' justifyContent='center' alignItems='center' minHeight='300px'>
        <CircularProgress />
      </Box>
    )
  }

  if (error) {
    return (
      <Alert severity='error' sx={{ mb: 3 }}>
        {error}
      </Alert>
    )
  }

  const getRiskSeverityChip = (effect: string) => {
    const effectLower = effect?.toLowerCase() || ''

    if (effectLower.includes('high') || effectLower.includes('عالي')) {
      return <Chip label={t('High Risk')} color='error' size='small' />
    } else if (effectLower.includes('medium') || effectLower.includes('متوسط')) {
      return <Chip label={t('Medium Risk')} color='warning' size='small' />
    } else if (effectLower.includes('low') || effectLower.includes('منخفض')) {
      return <Chip label={t('Low Risk')} color='success' size='small' />
    } else if (effectLower.includes('critical') || effectLower.includes('حرج')) {
      return <Chip label={t('Critical')} color='error' size='small' variant='filled' />
    }

    return <Chip label={effect || t('Not Specified')} color='default' size='small' />
  }

  const getStatusChip = (status: string) => {
    const statusLower = status?.toLowerCase() || ''

    if (statusLower.includes('active') || statusLower.includes('نشط')) {
      return <Chip label={t('Active')} color='warning' size='small' />
    } else if (statusLower.includes('resolved') || statusLower.includes('محلول')) {
      return <Chip label={t('Resolved')} color='success' size='small' />
    } else if (statusLower.includes('monitoring') || statusLower.includes('مراقبة')) {
      return <Chip label={t('Under Monitoring')} color='info' size='small' />
    } else if (statusLower.includes('inactive') || statusLower.includes('غير نشط')) {
      return <Chip label={t('Inactive')} color='default' size='small' />
    }

    return <Chip label={status || t('Not Specified')} color='default' size='small' />
  }

  const formatDate = (date: Date | string | undefined) => {
    if (!date) return t('Not Specified')
    const dateObj = typeof date === 'string' ? new Date(date) : date
    return format(dateObj, 'dd/MM/yyyy', { locale: ar })
  }

  const filterOptions = {
    category: [t('Contractual'), t('Operational'), t('Logistical'), t('Administrative'), t('Technical')],
    source: [t('Internal'), t('Owner'), t('Consultant'), t('External Party')],
    effect: [t('High Risk'), t('Medium Risk'), t('Low Risk')],
    effectField: [
      t('Cost'),
      t('Duration'),
      t('Quality'),
      t('Scope'),
      t('Joint Financial Time Impact'),
      t('Complete Project Stop')
    ],
    probability: [t('Almost Certain'), t('Likely'), t('Rare')],
    riskManagementStrategy: [t('Avoid Risk'), t('Reduce Risk'), t('Transfer Risk'), t('Accept Risk')],
    status: [t('Active'), t('Resolved'), t('Under Monitoring'), t('Inactive'), t('Expected')]
  }

  const handleFilterChange = (field: string, value: string) => {
    setFilters(prev => ({ ...prev, [field]: value }))
  }

  const handleFilterSubmit = () => {
    getRisks({
      page: 1,
      limit: rowsPerPage,
      search: searchTerm,
      ...filters
    })
    setFiltersOpen(false)
    setPage(0)
  }

  const handleFilterReset = () => {
    setFilters({
      category: '',
      source: '',
      effect: '',
      effectField: '',
      probability: '',
      expectedDate: '',
      riskManagementStrategy: '',
      status: ''
    })
    getRisks({
      page: 1,
      limit: rowsPerPage,
      search: searchTerm
    })
    setPage(0)
  }

  const handleExport = async () => {
    if (!selectedProject?._id) {
      return
    }

    try {
      const allRisksResponse = await getRisks({
        page: 1,
        limit: 10000,
        search: searchTerm,
        ...filters
      })

      const risksToExport = risks || []

      if (risksToExport.length === 0) {
        return
      }

      const translateStatus = (status: string) => {
        const statusLower = status?.toLowerCase() || ''
        if (statusLower.includes('active') || statusLower.includes('نشط')) return t('Active')
        if (statusLower.includes('resolved') || statusLower.includes('محلول')) return t('Resolved')
        if (statusLower.includes('monitoring') || statusLower.includes('مراقبة')) return t('Under Monitoring')
        if (statusLower.includes('inactive') || statusLower.includes('غير نشط')) return t('Inactive')
        return status || t('Not Specified')
      }

      const translateEffect = (effect: string) => {
        const effectLower = effect?.toLowerCase() || ''
        if (effectLower.includes('high') || effectLower.includes('عالي')) return t('High Risk')
        if (effectLower.includes('medium') || effectLower.includes('متوسط')) return t('Medium Risk')
        if (effectLower.includes('low') || effectLower.includes('منخفض')) return t('Low Risk')
        if (effectLower.includes('critical') || effectLower.includes('حرج')) return t('Critical')
        return effect || t('Not Specified')
      }

      const exportData = risksToExport.map((risk, index) => ({
        [t('Risk Table Header Number')]: index + 1,
        [t('Risk Table Header Name')]: risk.nameAr || risk.nameEn || `${t('Risk Name')} ${index + 1}`,
        [t('Risk Table Header Description')]: risk.descriptionAr || risk.descriptionEn || t('No Description'),
        [t('Risk Table Header Category')]: risk.category || t('Not Specified'),
        [t('Risk Table Header Source')]: risk.source || t('Not Specified'),
        [t('Risk Table Header Responsible')]: risk.responsiblePerson || t('Not Specified'),
        [t('Risk Table Header Effect Field')]: risk.effectField || t('Not Specified'),
        [t('Risk Table Header Effect')]: translateEffect(risk.effect),
        [t('Risk Table Header Probability')]: risk.probability || t('Not Specified'),
        [t('Risk Table Header Expected Date')]: formatDate(risk.expectedDate),
        [t('Risk Table Header Strategy')]: risk.riskManagementStrategy || t('Not Specified'),
        [t('Risk Table Header Procedures')]: risk.procedures || t('Not Specified'),
        [t('Risk Table Header Status')]: translateStatus(risk.status),
        [t('Risk Table Header Comments')]: risk.comments || t('No Comments')
      }))

      const workbook = XLSX.utils.book_new()
      const worksheet = XLSX.utils.json_to_sheet(exportData)

      const colWidths = [
        { wch: 8 },
        { wch: 25 },
        { wch: 35 },
        { wch: 15 },
        { wch: 15 },
        { wch: 20 },
        { wch: 18 },
        { wch: 15 },
        { wch: 15 },
        { wch: 15 },
        { wch: 25 },
        { wch: 30 },
        { wch: 12 },
        { wch: 25 }
      ]
      worksheet['!cols'] = colWidths

      XLSX.utils.book_append_sheet(workbook, worksheet, t('Risk Report'))

      const currentDate = format(new Date(), 'yyyy-MM-dd')
      const projectName = selectedProject?.nameAr || selectedProject?.nameEn || t('Projects')
      const filename = `${t('Risk Report')}_${projectName}_${currentDate}.xlsx`

      XLSX.writeFile(workbook, filename)
    } catch (error) {
      console.error('Export failed:', error)
    }
  }

  const handleAddNew = () => {
    setRiskModalOpen(true)
  }

  const handleSaveRisk = async (riskData: any) => {
    if (!selectedProject?._id) return

    setIsModalLoading(true)
    try {
      const success = await createRisk({
        ...riskData,
        projectId: selectedProject._id
      })

      if (success) {
        await getRisks({
          page: 1,
          limit: rowsPerPage,
          search: searchTerm
        })

        setRiskModalOpen(false)
      }
    } catch (error) {
      console.error('Error creating risk:', error)
    } finally {
      setIsModalLoading(false)
    }
  }

  const getRiskIndicatorColor = (effect: string) => {
    const effectLower = effect?.toLowerCase() || ''
    if (effectLower.includes('high') || effectLower.includes('عالي')) return '#ff4444'
    if (effectLower.includes('medium') || effectLower.includes('متوسط')) return '#FDDD60'
    if (effectLower.includes('low') || effectLower.includes('منخفض')) return '#4CAF50'
    return '#9E9E9E'
  }

  const isFiltered = Object.values(filters).some(value => value !== '')

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant='h4'>{/* {t('Risk Report')} */}</Typography>

        <Box sx={{ display: 'flex', gap: 1, position: 'relative', overflow: 'visible' }}>
          <Button
            variant={filtersOpen || isFiltered ? 'contained' : 'outlined'}
            startIcon={<FilterList />}
            onClick={() => setFiltersOpen(!filtersOpen)}
            sx={{ height: 40 }}
          >
            {t('Filter')}
          </Button>

          <Button variant='outlined' startIcon={<Download />} onClick={handleExport} sx={{ height: 40 }}>
            {t('Export Report')}
          </Button>

          {canCreateRisk && (
            <Button variant='contained' startIcon={<Add />} onClick={handleAddNew} sx={{ height: 40 }}>
              {t('Add New')}
            </Button>
          )}

          {filtersOpen && (
            <FilterCard>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', right: '400px', mb: 2, direction: isRTL ? 'rtl' : 'ltr' }}>
                  <Typography variant='h6'>{t('Filter Results')}</Typography>
                  <IconButton onClick={() => setFiltersOpen(false)} size='small'>
                    <Close />
                  </IconButton>
                </Box>

                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth size='small'>
                      <InputLabel>{t('Risk Category')}</InputLabel>
                      <Select
                        value={filters.category}
                        label={t('Risk Category')}
                        onChange={e => handleFilterChange('category', e.target.value)}
                        MenuProps={{
                          style: { zIndex: 10000 }
                        }}
                      >
                        <MenuItem value=''>{t('Select Category')}</MenuItem>
                        {filterOptions.category.map(option => (
                          <MenuItem key={option} value={option}>
                            {option}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth size='small'>
                      <InputLabel>{t('Risk Source')}</InputLabel>
                      <Select
                        value={filters.source}
                        label={t('Risk Source')}
                        onChange={e => handleFilterChange('source', e.target.value)}
                        MenuProps={{
                          style: { zIndex: 10000 }
                        }}
                      >
                        <MenuItem value=''>{t('Select Source')}</MenuItem>
                        {filterOptions.source.map(option => (
                          <MenuItem key={option} value={option}>
                            {option}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth size='small'>
                      <InputLabel>{t('Risk Table Header Effect')}</InputLabel>
                      <Select
                        value={filters.effect}
                        label={t('Risk Table Header Effect')}
                        onChange={e => handleFilterChange('effect', e.target.value)}
                        MenuProps={{
                          style: { zIndex: 10000 }
                        }}
                      >
                        <MenuItem value=''>{t('Select Effect')}</MenuItem>
                        {filterOptions.effect.map(option => (
                          <MenuItem key={option} value={option}>
                            {option}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth size='small'>
                      <InputLabel>{t('Risk Table Header Effect Field')}</InputLabel>
                      <Select
                        value={filters.effectField}
                        label={t('Risk Table Header Effect Field')}
                        onChange={e => handleFilterChange('effectField', e.target.value)}
                        MenuProps={{
                          style: { zIndex: 10000 }
                        }}
                      >
                        <MenuItem value=''>{t('Select Field')}</MenuItem>
                        {filterOptions.effectField.map(option => (
                          <MenuItem key={option} value={option}>
                            {option}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth size='small'>
                      <InputLabel>{t('Risk Table Header Probability')}</InputLabel>
                      <Select
                        value={filters.probability}
                        label={t('Risk Table Header Probability')}
                        onChange={e => handleFilterChange('probability', e.target.value)}
                        MenuProps={{
                          style: { zIndex: 10000 }
                        }}
                      >
                        <MenuItem value=''>{t('Select Probability')}</MenuItem>
                        {filterOptions.probability.map(option => (
                          <MenuItem key={option} value={option}>
                            {option}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth size='small'>
                      <InputLabel>{t('Risk Management Strategy')}</InputLabel>
                      <Select
                        value={filters.riskManagementStrategy}
                        label={t('Risk Management Strategy')}
                        onChange={e => handleFilterChange('riskManagementStrategy', e.target.value)}
                        MenuProps={{
                          style: { zIndex: 10000 }
                        }}
                      >
                        <MenuItem value=''>{t('Select Strategy')}</MenuItem>
                        {filterOptions.riskManagementStrategy.map(option => (
                          <MenuItem key={option} value={option}>
                            {option}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth size='small'>
                      <InputLabel>{t('Risk Table Header Status')}</InputLabel>
                      <Select
                        value={filters.status}
                        label={t('Risk Table Header Status')}
                        onChange={e => handleFilterChange('status', e.target.value)}
                        MenuProps={{
                          style: { zIndex: 10000 }
                        }}
                      >
                        <MenuItem value=''>{t('Select Status')}</MenuItem>
                        {filterOptions.status.map(option => (
                          <MenuItem key={option} value={option}>
                            {option}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                </Grid>

                <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mt: 3 }}>
                  <Button variant='contained' onClick={handleFilterSubmit} disabled={!isFiltered}>
                    {t('Apply Filter')}
                  </Button>
                  {isFiltered && (
                    <Button variant='outlined' onClick={handleFilterReset} startIcon={<Close />}>
                      {t('Clear Filter')}
                    </Button>
                  )}
                </Box>
              </CardContent>
            </FilterCard>
          )}
        </Box>
      </Box>

      <Card>
        <CardContent>
          {risks.length === 0 ? (
            <Alert severity='info'>{t('No Risks Recorded')}</Alert>
          ) : (
            <>
              <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Risk Table Header Number')}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 'bold' }}>{t('Risk Table Header Name')}</TableCell>
                      <TableCell sx={{ fontWeight: 'bold' }}>{t('Risk Table Header Description')}</TableCell>
                      <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Risk Table Header Category')}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Risk Table Header Source')}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Risk Table Header Responsible')}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Risk Table Header Effect Field')}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Risk Table Header Effect')}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Risk Table Header Indicator')}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Risk Table Header Probability')}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Risk Table Header Expected Date')}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Risk Table Header Strategy')}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Risk Table Header Procedures')}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Risk Table Header Status')}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Risk Table Header Comments')}
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {risks.map((risk, index) => (
                      <TableRow key={risk._id} sx={{ '&:hover': { bgcolor: 'action.hover' } }}>
                        <TableCell align='center'>
                          <Typography variant='body2'>{page * rowsPerPage + index + 1}</Typography>
                        </TableCell>

                        <TableCell sx={{ maxWidth: 160 }}>
                          <Typography variant='body2' fontWeight={500}>
                            {risk.nameAr || risk.nameEn || `${t('Risk')} ${index + 1}`}
                          </Typography>
                        </TableCell>

                        <TableCell sx={{ maxWidth: 230 }}>
                          <Typography variant='body2'>
                            {risk.descriptionAr || risk.descriptionEn || t('No Description')}
                          </Typography>
                        </TableCell>

                        <TableCell align='center'>
                          <Typography variant='body2'>{risk.category || t('Not Specified')}</Typography>
                        </TableCell>

                        <TableCell align='center'>
                          <Typography variant='body2'>{risk.source || t('Not Specified')}</Typography>
                        </TableCell>

                        <TableCell align='center'>
                          <Typography variant='body2'>{risk.responsiblePerson || t('Not Specified')}</Typography>
                        </TableCell>

                        <TableCell align='center'>
                          <Typography variant='body2'>{risk.effectField || t('Not Specified')}</Typography>
                        </TableCell>

                        <TableCell align='center'>
                          <Typography variant='body2'>{risk.effect || t('Not Specified')}</Typography>
                        </TableCell>

                        <TableCell align='center'>
                          <RiskIndicator color={getRiskIndicatorColor(risk.effect)} />
                        </TableCell>

                        <TableCell align='center'>
                          <Typography variant='body2'>{risk.probability || t('Not Specified')}</Typography>
                        </TableCell>

                        <TableCell align='center'>
                          <Typography variant='body2'>{formatDate(risk.expectedDate)}</Typography>
                        </TableCell>

                        <TableCell align='center'>
                          <Typography variant='body2'>{risk.riskManagementStrategy || t('Not Specified')}</Typography>
                        </TableCell>

                        <TableCell sx={{ maxWidth: 380 }}>
                          <Typography variant='body2'>{risk.procedures || t('Not Specified')}</Typography>
                        </TableCell>

                        <TableCell align='center'>{getStatusChip(risk.status)}</TableCell>

                        <TableCell sx={{ maxWidth: 255 }}>
                          <Typography variant='body2'>{risk.comments || t('No Comments')}</Typography>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              <TablePagination
                component='div'
                count={riskPagination.total}
                page={page}
                onPageChange={handleChangePage}
                rowsPerPage={rowsPerPage}
                onRowsPerPageChange={handleChangeRowsPerPage}
                rowsPerPageOptions={[5, 10, 25]}
                labelRowsPerPage={t('Rows per page')}
                labelDisplayedRows={({ from, to, count }) =>
                  `${from}-${to} ${t('of')} ${count !== -1 ? count : `${t('more than')} ${to}`}`
                }
              />

              <Box sx={{ mt: 4, p: 3, borderRadius: 2 }}>
                <Typography variant='h6' sx={{ mb: 2 }}>
                  {t('Risk Summary')}
                </Typography>

                <Box sx={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  <Box>
                    <Typography variant='body2' color='text.secondary'>
                      {t('Total Risks')}
                    </Typography>
                    <Typography variant='h6' color='primary'>
                      {riskPagination.total}
                    </Typography>
                  </Box>

                  <Box>
                    <Typography variant='body2' color='text.secondary'>
                      {t('Active Risks')}
                    </Typography>
                    <Typography variant='h6' color='warning.main'>
                      {
                        risks.filter(
                          risk =>
                            risk.status?.toLowerCase().includes('active') || risk.status?.toLowerCase().includes('نشط')
                        ).length
                      }
                    </Typography>
                  </Box>

                  <Box>
                    <Typography variant='body2' color='text.secondary'>
                      {t('High Risks')}
                    </Typography>
                    <Typography variant='h6' color='error.main'>
                      {
                        risks.filter(
                          risk =>
                            risk.effect?.toLowerCase().includes('high') ||
                            risk.effect?.toLowerCase().includes('عالي') ||
                            risk.effect?.toLowerCase().includes('critical') ||
                            risk.effect?.toLowerCase().includes('حرج')
                        ).length
                      }
                    </Typography>
                  </Box>

                  <Box>
                    <Typography variant='body2' color='text.secondary'>
                      {t('Resolved Risks')}
                    </Typography>
                    <Typography variant='h6' color='success.main'>
                      {
                        risks.filter(
                          risk =>
                            risk.status?.toLowerCase().includes('resolved') ||
                            risk.status?.toLowerCase().includes('محلول')
                        ).length
                      }
                    </Typography>
                  </Box>
                </Box>
              </Box>
            </>
          )}
        </CardContent>
      </Card>

      <RiskModal
        open={riskModalOpen}
        onClose={() => setRiskModalOpen(false)}
        onSave={handleSaveRisk}
        isLoading={isModalLoading}
      />
    </Box>
  )
}

export default RiskReport

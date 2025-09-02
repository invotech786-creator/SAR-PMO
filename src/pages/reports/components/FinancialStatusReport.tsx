import React, { useEffect, useState } from 'react'
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  CircularProgress,
  Alert,
  useTheme,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  styled,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  DialogContentText
} from '@mui/material'
import { Download, Add, Edit, Delete } from '@mui/icons-material'
import ReactApexcharts from 'src/@core/components/react-apexcharts'
import { useTranslation } from 'react-i18next'
import * as XLSX from 'xlsx'
import { format } from 'date-fns'
import useReportStore from 'src/store/useReportStore'
import useProjectStore from 'src/store/useProjectStore'
import FinancialAbstractModal from './FinancialAbstractModal'
import useAuthStore from 'src/store/useAuthStore'

const FinancialHeadingCard = styled(Box)(({ theme }) => ({
  padding: theme.spacing(2),
  textAlign: 'center',
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  backgroundColor: theme.palette.background.paper,
  minHeight: '100px',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  height: '100%'
}))

const FinancialStatusReport = () => {
  const {
    financialReport,
    financialData,
    loading,
    error,
    getFinancialReport,
    getFinancialAbstracts,
    createFinancialAbstract,
    updateFinancialAbstract,
    deleteFinancialAbstract
  } = useReportStore()
  const { selectedProject } = useProjectStore()
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const isArabic = i18n.language === 'ar'
  const { hasPermission } = useAuthStore()

  const canCreateFinancial = hasPermission('report-management', 'create')
  const canUpdateFinancial = hasPermission('report-management', 'update')
  const canDeleteFinancial = hasPermission('report-management', 'delete')
  const [modalOpen, setModalOpen] = useState(false)
  const [modalLoading, setModalLoading] = useState(false)
  const [editingItem, setEditingItem] = useState<any>(null)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [itemToDelete, setItemToDelete] = useState<string | null>(null)

  const handleExport = async () => {
    if (!financialData || financialData.length === 0) {
      return
    }

    try {
      const exportData = financialData.map((item, index) => ({
        [t('Abstract Number')]: item.abstractNo || `${index + 1}`,
        [t('From')]: item.startDate ? format(new Date(item.startDate), 'yyyy/MM/dd') : t('Not Specified'),
        [t('To')]: item.endDate ? format(new Date(item.endDate), 'yyyy/MM/dd') : t('Not Specified'),
        [t('Abstract Value Including VAT')]: formatCurrency(item.AbstractValueWithVat || 0),
        [t('VAT Amount')]: formatCurrency(item.vatValue || 0),
        [t('Abstract Value Excluding VAT')]: formatCurrency(item.AbstractValueWithoutVat || 0),
        [t('Abstract Status')]: item.status || t('Not Specified'),
        [t('Attachments')]: item.attachment || t('No Attachments')
      }))

      const workbook = XLSX.utils.book_new()
      const worksheet = XLSX.utils.json_to_sheet(exportData)

      const colWidths = [
        { wch: 15 },
        { wch: 15 },
        { wch: 15 },
        { wch: 20 },
        { wch: 25 },
        { wch: 25 },
        { wch: 15 },
        { wch: 20 }
      ]
      worksheet['!cols'] = colWidths
      XLSX.utils.book_append_sheet(workbook, worksheet, t('Financial Report'))

      const currentDate = format(new Date(), 'yyyy-MM-dd')
      const projectName = selectedProject?.nameAr || selectedProject?.nameEn || t('Projects')
      const filename = `${t('Financial Report')}_${projectName}_${currentDate}.xlsx`

      XLSX.writeFile(workbook, filename)
    } catch (error) {
      console.error('Export failed:', error)
    }
  }

  const handleAddNew = () => {
    setEditingItem(null)
    setModalOpen(true)
  }

  const handleEdit = (item: any) => {
    setEditingItem(item)
    setModalOpen(true)
  }

  const handleModalClose = () => {
    setModalOpen(false)
    setEditingItem(null)
  }

  const handleModalSave = async (abstractData: any) => {
    setModalLoading(true)
    try {
      const formData = new FormData()

      if (abstractData.abstractNo) formData.append('abstractNo', abstractData.abstractNo)
      formData.append('startDate', abstractData.startDate)
      formData.append('endDate', abstractData.endDate)
      formData.append('AbstractValueWithoutVat', abstractData.AbstractValueWithoutVat)
      formData.append('AbstractValueWithVat', abstractData.AbstractValueWithVat)
      formData.append('vatValue', abstractData.vatValue)
      formData.append('status', abstractData.status)

      if (abstractData.attachment) {
        formData.append('attachment', abstractData.attachment)
      }

      let success
      if (editingItem) {
        success = await updateFinancialAbstract(editingItem._id, formData)
      } else {
        success = await createFinancialAbstract(formData)
      }

      if (success) {
        setModalOpen(false)
        setEditingItem(null)
        await getFinancialReport()
        await getFinancialAbstracts()
      }
    } catch (error) {
      console.error('Error saving financial abstract:', error)
    } finally {
      setModalLoading(false)
    }
  }

  const handleDelete = (id: string) => {
    setItemToDelete(id)
    setDeleteConfirmOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (itemToDelete) {
      await deleteFinancialAbstract(itemToDelete)
      await getFinancialReport()
      await getFinancialAbstracts()
    }
    setDeleteConfirmOpen(false)
    setItemToDelete(null)
  }

  const handleDeleteCancel = () => {
    setDeleteConfirmOpen(false)
    setItemToDelete(null)
  }

  if (!selectedProject) {
    return (
      <Alert severity='warning' sx={{ mb: 3 }}>
        {t('Please Select Project')}
      </Alert>
    )
  }

  if (loading) {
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

  if (!financialReport) {
    return (
      <Alert severity='info' sx={{ mb: 3 }}>
        {t('No Financial Data Found')}
      </Alert>
    )
  }

  const formatCurrency = (value: number) => {
    const locale = isArabic ? 'ar-SA' : 'en-US'
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'SAR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
      currencyDisplay: 'symbol'
    }).format(value)
  }

  const formatNumber = (value: number) => {
    const locale = isArabic ? 'ar-SA' : 'en-US'
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value)
  }

  const formatPercentage = (value: number) => {
    const locale = isArabic ? 'ar-SA' : 'en-US'
    return new Intl.NumberFormat(locale, {
      style: 'percent',
      minimumFractionDigits: 1,
      maximumFractionDigits: 1
    }).format((value || 0) / 100)
  }

  const financialTotals = [
    {
      key: 'contract_total',
      label: t('Contract Value'),
      value: financialReport?.contractValue || 0
    },
    {
      key: 'under_request_total',
      label: t('Total Under Request'),
      value: financialReport?.totalAbstractUnderRequest || 0
    },
    {
      key: 'approval_total',
      label: t('Total Approval'),
      value: financialReport?.totalAbstractApproval || 0
    },
    {
      key: 'approved_pending_expense_total',
      label: t('Total Approved and Pending Disbursement'),
      value: financialReport?.totalAbstractApprovedAndPendingDisbursement || 0
    },
    {
      key: 'pending_approval_total',
      label: t('Total Pending Approval'),
      value: financialReport?.totalAbstractPendingApproval || 0
    },
    {
      key: 'spent_total',
      label: t('Total Disbursed Abstracts'),
      value: financialReport?.totalAbstractDisbursed || 0
    },
    {
      key: 'contract_remaining_total',
      label: t('Contract Remaining Total'),
      value: financialReport?.contractValueLeft || 0
    }
  ]

  const calculatePercentages = () => {
    const contractValue = financialReport?.contractValue || 0
    return {
      underRequest: contractValue > 0 ? ((financialReport?.totalAbstractUnderRequest || 0) / contractValue) * 100 : 0,
      approval: contractValue > 0 ? ((financialReport?.totalAbstractApproval || 0) / contractValue) * 100 : 0,
      pendingApproval:
        contractValue > 0 ? ((financialReport?.totalAbstractPendingApproval || 0) / contractValue) * 100 : 0,
      disbursed: contractValue > 0 ? ((financialReport?.totalAbstractDisbursed || 0) / contractValue) * 100 : 100
    }
  }

  const percentages = calculatePercentages()

  const chartOptions = {
    chart: {
      type: 'bar' as const,
      height: 400,
      toolbar: { show: false },
      fontFamily: theme.typography.fontFamily,
      sparkline: {
        enabled: false
      },
      foreColor: theme.palette.mode === 'dark' ? 'white' : 'black'
    },
    plotOptions: {
      bar: {
        horizontal: true,
        borderRadius: 4,
        barHeight: '60%'
      }
    },
    colors: [theme.palette.primary.main],
    dataLabels: {
      enabled: true,
      formatter: (val: number) => formatPercentage(val),
      style: {
        colors: [theme.palette.mode === 'dark' ? 'white' : 'black'],
        fontWeight: 'bold',
        fontSize: '12px'
      },
      offsetX: isArabic ? 50 : 0,
      textAnchor: isArabic ? 'start' : 'middle',
      distributed: false,
      dropShadow: {
        enabled: false
      }
    },
    xaxis: {
      min: 0,
      max: 100,
      labels: {
        formatter: (val: number) => formatNumber(val),
        style: {
          fontFamily: theme.typography.fontFamily,
          color: theme.palette.mode === 'dark' ? 'white' : 'black'
        }
      }
    },
    yaxis: {
      labels: {
        style: {
          fontFamily: theme.typography.fontFamily,
          fontSize: '12px',
          color: theme.palette.mode === 'dark' ? 'white' : 'black'
        },
        maxWidth: isArabic ? 300 : undefined,
        trim: false,
        rotate: 0,
        offsetX: isArabic ? -200 : -10
      }
    },
    tooltip: {
      y: {
        formatter: (val: number) => formatPercentage(val)
      },
      theme: theme.palette.mode === 'dark' ? 'dark' : 'light',
      style: {
        fontSize: '12px'
      },
      x: {
        show: true
      },
      marker: {
        show: true
      }
    },
    legend: {
      show: false
    },
    grid: {
      show: true,
      borderColor: theme.palette.mode === 'dark' ? '#666666' : theme.palette.divider,
      xaxis: {
        lines: {
          show: true,
          color: theme.palette.mode === 'dark' ? '#666666' : theme.palette.divider
        }
      },
      yaxis: {
        lines: {
          show: false
        }
      }
    }
  }

  const chartSeries = [
    {
      name: t('Percentage'),
      data: [
        { x: t('Total Approved Abstracts and Pending Disbursement'), y: percentages.underRequest },
        { x: t('Total Disbursed Abstracts From Contract'), y: percentages.approval },
        { x: t('Total Abstracts Pending Approval'), y: percentages.pendingApproval },
        { x: t('Total Executed From Contract'), y: percentages.disbursed }
      ]
    }
  ]

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant='h4'>{/* {t('Financial Status Report')} */}</Typography>

        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant='outlined'
            startIcon={<Download />}
            onClick={handleExport}
            sx={{ height: 40, color: theme.palette.mode === 'dark' ? 'white' : 'black' }}
          >
            {t('Export Report')}
          </Button>

          {canCreateFinancial && (
            <Button variant='contained' startIcon={<Add />} onClick={handleAddNew} sx={{ height: 40 }}>
              {t('Add New')}
            </Button>
          )}
        </Box>
      </Box>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {financialTotals.map(totalItem => (
          <Grid item xs={12} sm={6} md={2.4} key={totalItem.key}>
            <FinancialHeadingCard>
              <Typography variant='body2' color='text.secondary' sx={{ mb: 1 }}>
                {totalItem.label}
              </Typography>
              <Typography
                variant='h6'
                color='primary'
                fontWeight='bold'
                sx={{
                  direction: 'ltr',
                  textAlign: isArabic ? 'right' : 'center'
                }}
              >
                {formatCurrency(totalItem.value)}
              </Typography>
            </FinancialHeadingCard>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
                <Table className='widget-datatable table table-bordered table-hover'>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 'bold', border: '1px solid', borderColor: 'divider' }}>
                        {t('Abstract Number')}
                      </TableCell>
                      <TableCell
                        sx={{ fontWeight: 'bold', textAlign: 'center', border: '1px solid', borderColor: 'divider' }}
                      >
                        {t('From')}
                      </TableCell>
                      <TableCell
                        sx={{ fontWeight: 'bold', textAlign: 'center', border: '1px solid', borderColor: 'divider' }}
                      >
                        {t('To')}
                      </TableCell>
                      <TableCell
                        sx={{
                          fontWeight: 'bold',
                          textAlign: 'center',
                          width: 250,
                          border: '1px solid',
                          borderColor: 'divider'
                        }}
                      >
                        {t('Abstract Value Including VAT')}
                      </TableCell>
                      <TableCell
                        sx={{
                          fontWeight: 'bold',
                          textAlign: 'center',
                          width: 250,
                          border: '1px solid',
                          borderColor: 'divider'
                        }}
                      >
                        {t('VAT Amount')}
                      </TableCell>
                      <TableCell
                        sx={{
                          fontWeight: 'bold',
                          textAlign: 'center',
                          width: 250,
                          border: '1px solid',
                          borderColor: 'divider'
                        }}
                      >
                        {t('Abstract Value Excluding VAT')}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 'bold', border: '1px solid', borderColor: 'divider' }}>
                        {t('Abstract Status')}
                      </TableCell>
                      <TableCell
                        sx={{ fontWeight: 'bold', textAlign: 'center', border: '1px solid', borderColor: 'divider' }}
                      >
                        {t('Attachments')}
                      </TableCell>
                      {(canUpdateFinancial || canDeleteFinancial) && (
                        <TableCell
                          sx={{ fontWeight: 'bold', textAlign: 'center', border: '1px solid', borderColor: 'divider' }}
                        >
                          {t('Actions')}
                        </TableCell>
                      )}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {!financialData || financialData.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={(canUpdateFinancial || canDeleteFinancial) ? 9 : 8} align='center' sx={{ border: '1px solid', borderColor: 'divider' }}>
                          <Typography color='text.secondary'>{t('No Financial Records')}</Typography>
                        </TableCell>
                      </TableRow>
                    ) : (
                      financialData.map((item, index) => (
                        <TableRow key={item._id || index} sx={{ '&:hover': { bgcolor: 'action.hover' } }}>
                          <TableCell sx={{ border: '1px solid', borderColor: 'divider' }}>
                            {item.abstractNo || `${index + 1}`}
                          </TableCell>
                          <TableCell align='center' sx={{ border: '1px solid', borderColor: 'divider' }}>
                            {item.startDate ? format(new Date(item.startDate), 'yyyy/MM/dd') : t('Not Specified')}
                          </TableCell>
                          <TableCell align='center' sx={{ border: '1px solid', borderColor: 'divider' }}>
                            {item.endDate ? format(new Date(item.endDate), 'yyyy/MM/dd') : t('Not Specified')}
                          </TableCell>
                          <TableCell
                            align='center'
                            sx={{
                              border: '1px solid',
                              borderColor: 'divider',
                              direction: 'ltr',
                              textAlign: isArabic ? 'right' : 'center'
                            }}
                          >
                            {formatCurrency(item.AbstractValueWithVat)}
                          </TableCell>
                          <TableCell
                            align='center'
                            sx={{
                              border: '1px solid',
                              borderColor: 'divider',
                              direction: 'ltr',
                              textAlign: isArabic ? 'right' : 'center'
                            }}
                          >
                            {formatCurrency(item.vatValue)}
                          </TableCell>
                          <TableCell
                            align='center'
                            sx={{
                              border: '1px solid',
                              borderColor: 'divider',
                              direction: 'ltr',
                              textAlign: isArabic ? 'right' : 'center'
                            }}
                          >
                            {formatCurrency(item.AbstractValueWithoutVat)}
                          </TableCell>
                          <TableCell sx={{ border: '1px solid', borderColor: 'divider' }}>{item.status}</TableCell>
                          <TableCell align='center' sx={{ border: '1px solid', borderColor: 'divider' }}>
                            {item.attachment && (
                              <Button
                                variant='text'
                                size='small'
                                href={item.attachment}
                                target='_blank'
                                sx={{ minWidth: 'auto', p: 1 }}
                              >
                                <Download />
                              </Button>
                            )}
                          </TableCell>
                          {(canUpdateFinancial || canDeleteFinancial) && (
                            <TableCell align='center' sx={{ border: '1px solid', borderColor: 'divider' }}>
                              <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                                {canUpdateFinancial && (
                                  <Button
                                    variant='text'
                                    size='small'
                                    onClick={() => handleEdit(item)}
                                    sx={{ minWidth: 'auto', p: 1, color: 'primary.main' }}
                                  >
                                    <Edit />
                                  </Button>
                                )}
                                {canDeleteFinancial && (
                                  <Button
                                    variant='text'
                                    size='small'
                                    onClick={() => handleDelete(item._id)}
                                    sx={{ minWidth: 'auto', p: 1, color: 'error.main' }}
                                  >
                                    <Delete />
                                  </Button>
                                )}
                              </Box>
                            </TableCell>
                          )}
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12}>
          <Card>
            <CardContent sx={{ border: 1, borderColor: 'divider', px: 2, pb: 5 }}>
              <Typography
                variant='h5'
                align='center'
                sx={{
                  mt: 3,
                  mb: 4,
                  color: theme => (theme.palette.mode === 'dark' ? 'white' : 'inherit')
                }}
              >
                {t('Project Financial Status')}
              </Typography>

              {!loading && (
                <Box
                  sx={{
                    width: isArabic ? 'calc(100% + 400px)' : 'calc(100% + 200px)',
                    overflow: 'visible',
                    paddingLeft: isArabic ? '400px' : '200px',
                    marginLeft: isArabic ? '-400px' : '-200px',
                    marginRight: '-200px'
                  }}
                >
                  <ReactApexcharts type='bar' height={400} options={chartOptions} series={chartSeries} />
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <FinancialAbstractModal
        open={modalOpen}
        onClose={handleModalClose}
        onSave={handleModalSave}
        isLoading={modalLoading}
        title={editingItem ? t('Edit Financial Abstract') : t('Financial Abstract Information in Financial Position')}
        initialData={editingItem}
      />

      <Dialog
        open={deleteConfirmOpen}
        onClose={handleDeleteCancel}
        aria-labelledby='delete-dialog-title'
        aria-describedby='delete-dialog-description'
      >
        <DialogTitle id='delete-dialog-title'>{t('Confirm Delete')}</DialogTitle>
        <DialogContent>
          <DialogContentText id='delete-dialog-description'>
            {t('Are you sure you want to delete this financial abstract?')}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteCancel} color='primary'>
            {t('Cancel')}
          </Button>
          <Button onClick={handleDeleteConfirm} color='error' variant='contained'>
            {t('Delete')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

export default FinancialStatusReport

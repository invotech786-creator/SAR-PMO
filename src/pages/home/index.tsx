import React, { useEffect } from 'react'
import {
  Box,
  Grid,
  Typography,
  CircularProgress,
  Alert,
  Button
} from '@mui/material'
import { Refresh } from '@mui/icons-material'
import { useTranslation } from 'react-i18next'
import useDashboardStore from 'src/store/useDashboardStore'
import useProjectStore from 'src/store/useProjectStore'
import SPIProjectStatusChart from './components/SPIProjectStatusChart'
import CompletionPercentageChart from './components/CompletionPercentageChart'
import ReviewsByStatusChart from './components/ReviewsByStatusChart'
import PlannedVsActualProgressChart from './components/PlannedVsActualProgressChart'
import ProjectFinancialStatusChart from './components/ProjectFinancialStatusChart'
import FinancialClaimsChart from './components/FinancialClaimsChart'

const Home = () => {
  const { t, i18n } = useTranslation()
  const isRTL = i18n.dir() === 'rtl'
  const { selectedProject } = useProjectStore()
  const {
    loading,
    error,
    dashboardData,
    getDashboardData,
    clearDashboardData
  } = useDashboardStore()

  useEffect(() => {
    if (selectedProject) {
      getDashboardData()
    } else {
      clearDashboardData()
    }
  }, [selectedProject, getDashboardData, clearDashboardData])

  const handleRefresh = () => {
    clearDashboardData()
    getDashboardData()
  }

  if (!selectedProject) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="warning">
          {t('Please Select Project')}
        </Alert>
      </Box>
    )
  }

  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '50vh'
        }}
      >
        <CircularProgress />
      </Box>
    )
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert
          severity="error"
          action={
            <Button
              color="inherit"
              size="small"
              startIcon={!isRTL ? <Refresh /> : undefined}
              endIcon={isRTL ? <Refresh /> : undefined}
              onClick={handleRefresh}
              sx={{
                '& .MuiButton-startIcon': {
                  marginLeft: isRTL ? 0 : undefined,
                  marginRight: isRTL ? '8px' : undefined,
                },
                '& .MuiButton-endIcon': {
                  marginLeft: isRTL ? '8px' : undefined,
                  marginRight: isRTL ? 0 : undefined,
                }
              }}
            >
              {t('Retry')}
            </Button>
          }
        >
          {error}
        </Alert>
      </Box>
    )
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        mb: 3,
        flexDirection:  'row'
      }}>
        <Typography variant="h4" component="h1">
          {t('Dashboard')}
        </Typography>
        <Button
          variant="outlined"
          startIcon={!isRTL ? <Refresh /> : undefined}
          endIcon={isRTL ? <Refresh /> : undefined}
          onClick={handleRefresh}
          disabled={loading}
          sx={{
            '& .MuiButton-startIcon': {
              marginLeft: isRTL ? 0 : undefined,
              marginRight: isRTL ? '8px' : undefined,
            },
            '& .MuiButton-endIcon': {
              marginLeft: isRTL ? '8px' : undefined,
              marginRight: isRTL ? 0 : undefined,
            }
          }}
        >
          {t('Refresh')}
        </Button>
      </Box>

      {/* Dashboard Grid */}
      <Grid container spacing={3}>
        {/* Row 1 - SPI Project Status, Completion Percentage, Reviews By Status */}
        <Grid item xs={12} md={4}>
          <SPIProjectStatusChart
            actualCompletion={dashboardData?.projectActualCompletion || 0}
            plannedCompletion={dashboardData?.projectPlannedCompletion || 100}
          />
        </Grid>

        <Grid item xs={12} md={4}>
          <CompletionPercentageChart
            actualCompletion={dashboardData?.projectActualCompletion || 55}
            plannedCompletion={dashboardData?.projectPlannedCompletion || 83}
          />
        </Grid>

        <Grid item xs={12} md={4}>
          <ReviewsByStatusChart
            reviewsData={dashboardData?.reviewsReport || {}}
          />
        </Grid>

        {/* Row 2 - Planned vs Actual Progress (Full Width) */}
        <Grid item xs={12}>
          <PlannedVsActualProgressChart
            costData={dashboardData?.costReport?.monthlyCosts || []}
            chartData={dashboardData?.costReport?.chartData}
          />
        </Grid>

        {/* Row 3 - Project Financial Status, Financial Claims */}
        <Grid item xs={12} md={6}>
          <ProjectFinancialStatusChart
            financialData={dashboardData?.financialReport || {
              contractValue: 1000000,
              totalAbstractUnderRequest: 0,
              totalAbstractApproval: 0,
              totalAbstractApprovedAndPendingDisbursement: 0,
              totalAbstractPendingApproval: 0,
              totalAbstractDisbursed: 0,
              contractValueLeft: 0
            }}
          />
        </Grid>

        <Grid item xs={12} md={6}>
          <FinancialClaimsChart
            financialData={dashboardData?.financialReport || {
              contractValue: 1000000,
              totalAbstractUnderRequest: 0,
              totalAbstractApproval: 0,
              totalAbstractApprovedAndPendingDisbursement: 0,
              totalAbstractPendingApproval: 0,
              totalAbstractDisbursed: 0,
              contractValueLeft: 0
            }}
          />
        </Grid>
      </Grid>
    </Box>
  )
}

export default Home

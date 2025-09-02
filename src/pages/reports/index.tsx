import React, { useState, useEffect } from 'react'
import { Box, Card, CardContent, Tabs, Tab, Typography, CircularProgress, Alert, Button, styled } from '@mui/material'
import { useTranslation } from 'react-i18next'
import BasicInformation from './components/BasicInformation'
import ProjectStatusReport from './components/ProjectStatusReport'
import RiskReport from './components/RiskReport'
import FinancialStatusReport from './components/FinancialStatusReport'
import useReportStore from 'src/store/useReportStore'
import useProjectStore from 'src/store/useProjectStore'
import useAuthStore from 'src/store/useAuthStore'

interface TabPanelProps {
  children?: React.ReactNode
  index: number
  value: number
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`simple-tabpanel-${index}`}
      aria-labelledby={`simple-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  )
}

function a11yProps(index: number) {
  return {
    id: `simple-tab-${index}`,
    'aria-controls': `simple-tabpanel-${index}`
  }
}

const StyledTabsContainer = styled(Box)(({ theme }) => ({
  '& .widget-datatable-tabs': {
    display: 'flex',
    width: '100%',
    height: '48px',
    borderBottom: `1px solid ${theme.palette.mode === 'dark' ? theme.palette.grey[700] : theme.palette.grey[300]}`,
    marginBottom: theme.spacing(2),
    backgroundColor: theme.palette.mode === 'dark' ? theme.palette.background.default : 'white',
    position: 'relative',
    '& .item': {
      flex: 1,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100%',
      cursor: 'pointer',
      backgroundColor: theme.palette.mode === 'dark' ? theme.palette.background.paper : 'white',
      color: theme.palette.mode === 'dark' ? 'white' : 'black',
      transition: 'all 0.2s ease',
      borderRight: `1px solid ${theme.palette.mode === 'dark' ? theme.palette.grey[700] : theme.palette.grey[300]}`,
      borderRadius: 0,
      margin: 0,
      position: 'relative',
      '&:last-child': {
        borderRight: 'none'
      },
      '&:hover:not(.active)': {
        backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[800] : theme.palette.grey[50],
        color: theme.palette.mode === 'dark' ? 'white' : 'black'
      },
      '&.active': {
        backgroundColor: theme.palette.primary.main,
        color: 'white',
        borderTopLeftRadius: theme.spacing(1),
        borderTopRightRadius: theme.spacing(1),
        borderRight: `1px solid ${theme.palette.primary.main}`,
        '&::before': {
          content: '""',
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: '1px',
          backgroundColor: theme.palette.primary.main,
          zIndex: 1
        }
      },
      '& .title': {
        fontWeight: 500,
        fontSize: '0.875rem',
        textAlign: 'center',
        whiteSpace: 'nowrap'
      }
    }
  }
}))

const ReportsView = () => {
  const [value, setValue] = useState(0)
  const [initialLoad, setInitialLoad] = useState(true)
  const { t, ready } = useTranslation()
  const {
    loading,
    error,
    retryReports,
    getProjectStatusReport,
    getFinancialReport,
    getFinancialAbstracts,
    getRisks
  } = useReportStore()
  const { selectedProject } = useProjectStore()
  const { hasPermission } = useAuthStore()

  const canViewReport = hasPermission('report-management', 'view')
  const canViewBasicInfo = hasPermission('report-management', 'view-basic-info')
  const canViewProjectStatus = hasPermission('report-management', 'view-project-status')
  const canViewRisk = hasPermission('report-management', 'view-risk')
  const canViewFinancial = hasPermission('report-management', 'view-financial')

  useEffect(() => {
    if (selectedProject?._id && initialLoad) {
      const {
        fetchAllReports: fetchAllReportsRef,
        getFinancialReport: getFinancialReportRef,
        getFinancialAbstracts: getFinancialAbstractsRef
      } = useReportStore.getState()

      fetchAllReportsRef()

      if (value === 3) {
        getFinancialReportRef().then(() => {
          getFinancialAbstractsRef()
        })
      }

      setInitialLoad(false)
    }
  }, [selectedProject?._id, initialLoad, value])

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'pfc-selected-project' && e.newValue) {
        try {
          const parsedData = JSON.parse(e.newValue)
          if (parsedData?.state?.selectedProject?._id) {
            const { clearAllData: clearAllDataRef, fetchAllReports: fetchAllReportsRef } = useReportStore.getState()
            clearAllDataRef()
            fetchAllReportsRef(true)
          }
        } catch (error) {
          console.error('Error parsing localStorage data:', error)
        }
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  const handleTabClick = (tabIndex: number) => {
    const previousValue = value
    setValue(tabIndex)

    if (selectedProject?._id && previousValue !== tabIndex) {
      const originalKey = allTabs.find(t => t.title === tabs[tabIndex]?.title)?.key
      switch (originalKey) {
        case 1:
          getProjectStatusReport()
          break
        case 2:
          getRisks({ page: 1, limit: 10, search: '' })
          break
        case 3:
          getFinancialReport().then(() => {
            getFinancialAbstracts()
          })
          break
      }
    }
  }

  const allTabs = [
    { key: 0, title: t('Basic Information'), permission: canViewBasicInfo },
    { key: 1, title: t('Project Status Report'), permission: canViewProjectStatus },
    { key: 2, title: t('Risk Report'), permission: canViewRisk },
    { key: 3, title: t('Financial Status Report'), permission: canViewFinancial }
  ]

  const tabs = allTabs.filter(tab => tab.permission).map((tab, index) => ({ ...tab, key: index }))

  // Check if user can access reports at all
  if (!canViewReport) {
    return (
      <Card>
        <CardContent>
          <Typography variant="h4" sx={{ mb: 4 }}>
            {t('Reports')}
          </Typography>
          <Alert severity="warning" sx={{ mb: 3 }}>
            {t('You do not have permission to access reports')}
          </Alert>
        </CardContent>
      </Card>
    )
  }

  if (loading || !ready) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    )
  }

  if (!selectedProject || !selectedProject._id) {
    return (
      <Card>
        <CardContent>
          <Typography variant="h4" sx={{ mb: 4 }}>
            {t('Reports')}
          </Typography>
          <Alert severity="warning" sx={{ mb: 3 }}>
            {t('Please Select Project')}
          </Alert>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent>
          <Typography variant="h4" sx={{ mb: 4 }}>
            {t('Reports')}
          </Typography>
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
          <Button
            variant="contained"
            color="primary"
            onClick={retryReports}
            sx={{ mb: 3 }}
          >
            {t('Retry')}
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardContent>
        <Typography variant="h4" sx={{ mb: 4 }}>
          {t('Reports')}
        </Typography>

        <StyledTabsContainer>
          <div className="widget-datatable-tabs d-flex ng-scope">
            {tabs.map((tabItem) => (
              <div
                key={tabItem.key}
                className={`item ng-scope ${tabItem.key === value ? 'active' : ''}`}
                onClick={() => handleTabClick(tabItem.key)}
              >
                <div className="title ng-binding">{tabItem.title}</div>
              </div>
            ))}
          </div>
        </StyledTabsContainer>

        {tabs.map((tab, index) => {
          if (value === index) {
            const originalKey = allTabs.find(t => t.title === tab.title)?.key
            switch (originalKey) {
              case 0:
                return (
                  <TabPanel key={index} value={value} index={index}>
                    <BasicInformation />
                  </TabPanel>
                )
              case 1:
                return (
                  <TabPanel key={index} value={value} index={index}>
                    <ProjectStatusReport />
                  </TabPanel>
                )
              case 2:
                return (
                  <TabPanel key={index} value={value} index={index}>
                    <RiskReport />
                  </TabPanel>
                )
              case 3:
                return (
                  <TabPanel key={index} value={value} index={index}>
                    <FinancialStatusReport />
                  </TabPanel>
                )
              default:
                return null
            }
          }
          return null
        })}
      </CardContent>
    </Card>
  )
}

export default ReportsView

import React, { useMemo } from 'react'
import { Card, CardContent, Typography, Box, IconButton } from '@mui/material'
import ReactApexcharts from 'src/@core/components/react-apexcharts'
import { useTranslation } from 'react-i18next'
import { Download } from '@mui/icons-material'

interface ProjectFinancialStatusChartProps {
  financialData: {
    contractValue: number
    totalAbstractUnderRequest: number
    totalAbstractApproval: number
    totalAbstractApprovedAndPendingDisbursement: number
    totalAbstractPendingApproval: number
    totalAbstractDisbursed: number
    contractValueLeft: number
  }
}

const ProjectFinancialStatusChart: React.FC<ProjectFinancialStatusChartProps> = ({ financialData }) => {
  const { t, i18n } = useTranslation()
  const isRTL = i18n.dir() === 'rtl'

  const categoriesKeys = ['Total Pending Claims', 'Total Spent', 'Total Pending Claims', 'Total Contract Remaining']

  const categories = categoriesKeys.map(key => t(key))

  const values = useMemo<number[]>(
    () => [
      financialData?.totalAbstractPendingApproval || 120,
      financialData?.totalAbstractDisbursed || 180,
      financialData?.totalAbstractPendingApproval || 140,
      financialData?.contractValueLeft || 320
    ],
    [financialData]
  )

  const maxX = Math.max(100, ...values)

  const CHART_ID = 'project-financial-status'

  const options: any = {
    chart: { id: CHART_ID, type: 'bar', parentHeightOffset: 0, toolbar: { show: false } },
    colors: ['#00778B'],
    plotOptions: {
      bar: {
        horizontal: true,
        barHeight: '60%',
        borderRadius: 14,
        borderRadiusApplication: 'around',
        borderRadiusWhenStacked: 'last',
        dataLabels: { position: 'top' }
      }
    },
    dataLabels: {
      enabled: true,
      formatter: (val: number) => (val > 0 ? `${val}` : ''),
      offsetX: isRTL ? -10 : 10,
      style: { fontSize: '12px', fontWeight: 700 },
      background: {
        enabled: true,
        foreColor: '#2D3A40',
        borderRadius: 12,
        padding: 4,
        borderWidth: 0,
        opacity: 1,
        dropShadow: { enabled: false }
      }
    },
    grid: {
      borderColor: '#DCE3EA',
      strokeDashArray: 6,
      xaxis: { lines: { show: false } },
      yaxis: { lines: { show: true } },
      padding: {
        top: 0,
        right: isRTL ? 0 : 8,
        left: isRTL ? 8 : 0,
        bottom: 0
      }
    },
    xaxis: {
      min: 0,
      max: maxX,
      tickAmount: 5,
      labels: { formatter: (v: number) => `${v}`, style: { fontSize: '11px', colors: '#7C8A98' } },
      axisBorder: { show: false },
      axisTicks: { show: false }
    },
    yaxis: {
      type: 'category',
      labels: {
        style: { fontSize: '12px', colors: '#41515B', fontWeight: 600 },
        align: isRTL ? 'right' : 'left'
      },
      categories
    },
    tooltip: { y: { formatter: (v: number) => `${v}` } },
    legend: { show: false },
    states: { hover: { filter: { type: 'lighten', value: 0.03 } }, active: { filter: { type: 'none' } } }
  }

  const series = [
    {
      name: t('Amount'),
      data: categories.map((cat, i) => ({ x: cat, y: values[i] }))
    }
  ]

  const handleDownload = async () => {
    try {
      const Apex = (window as any).ApexCharts
      if (!Apex) return
      const result = await Apex.exec(CHART_ID, 'dataURI')
      if (result?.imgURI) {
        const a = document.createElement('a')
        a.href = result.imgURI
        a.download = 'project-financial-status.png'
        a.click()
      }
    } catch {}
  }

  return (
    <Card sx={{ height: '100%', boxShadow: 1, bgcolor: '#fff', borderRadius: 3, direction: isRTL ? 'rtl' : 'ltr' }}>
      <CardContent sx={{ p: 2 }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            mb: 1,
            flexDirection: isRTL ? 'row-reverse' : 'row'
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexDirection: isRTL ? 'row-reverse' : 'row' }}>
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#00778B' }} />
            <Typography variant='subtitle2' sx={{ fontSize: 14, fontWeight: 700, color: '#2D3A40' }}>
              {t('Project Financial Status')}
            </Typography>
          </Box>
          <IconButton
            onClick={handleDownload}
            size='small'
            sx={{ width: 32, height: 32, bgcolor: '#00778B', borderRadius: 1, '&:hover': { bgcolor: '#006B7A' } }}
            aria-label={t('Download')}
          >
            <Download sx={{ color: '#fff', fontSize: 18 }} />
          </IconButton>
        </Box>

        <Box sx={{ height: 210, px: 1, position: 'relative' }}>
          <ReactApexcharts type='bar' height={210} options={options} series={series} />
          <Box
            sx={{
              position: 'absolute',
              bottom: 6,
              left: isRTL ? 8 : 8,
              right: isRTL ? 8 : 8,
              display: 'flex',
              justifyContent: 'space-between',
              color: '#7C8A98',
              flexDirection: isRTL ? 'row-reverse' : 'row'
            }}
          ></Box>
        </Box>
      </CardContent>
    </Card>
  )
}

export default ProjectFinancialStatusChart

import React, { useMemo } from 'react'
import { Card, CardContent, Typography, Box, IconButton } from '@mui/material'
import ReactApexcharts from 'src/@core/components/react-apexcharts'
import { useTranslation } from 'react-i18next'
import { Download } from '@mui/icons-material'

interface MonthCost {
  year: number
  month: number
  yearMonth: string
  totalActualCost: number
  totalBaselineCost: number
  totalCost: number
  recoveryCost: number
}

interface ChartData {
  series: Array<{
    name: string
    data: number[]
    type: string
    lineStyle: string
    dashArray: number
    color: string
  }>
  categories: string[]
  styles: {
    stroke: {
      width: number[]
      curve: string
      dashArray: number[]
    }
    colors: string[]
    legend: {
      [key: string]: {
        style: string
        color: string
      }
    }
  }
  metadata?: {
    totalRecovery: number
    totalBaseline: number
    totalActual: number
    dataPoints: number
    dateRange: {
      start: string
      end: string
    }
  }
}

interface PlannedVsActualProgressChartProps {
  costData?: MonthCost[]
  chartData?: ChartData
}

const PlannedVsActualProgressChart: React.FC<PlannedVsActualProgressChartProps> = ({ costData, chartData }) => {
  const { t, i18n } = useTranslation()
  const isRTL = i18n.dir() === 'rtl'

  const { categories, recovery, baseline, actual, yMin, yMax, useBackendData } = useMemo(() => {
    // Prefer backend chartData if available, otherwise fallback to legacy costData processing
    if (chartData && chartData.series && chartData.series.length > 0) {
      const recoveryData = chartData.series.find(s => s.name === 'Recovery')?.data || []
      const baselineData = chartData.series.find(s => s.name === 'Baseline')?.data || []
      const actualData = chartData.series.find(s => s.name === 'Actual')?.data || []

      const allVals = [...recoveryData, ...baselineData, ...actualData]
      const min = allVals.length ? Math.min(...allVals) : 0
      const max = allVals.length ? Math.max(...allVals) : 0
      const pad = Math.max(1, Math.round((max - min) * 0.12))
      const yMin = Math.max(0, Math.floor((min - pad) / 1_000_000) * 1_000_000)
      const yMax = Math.ceil((max + pad) / 1_000_000) * 1_000_000

      return {
        categories: chartData.categories,
        recovery: recoveryData,
        baseline: baselineData,
        actual: actualData,
        yMin,
        yMax,
        useBackendData: true
      }
    }

    // Fallback to legacy data processing
    const sorted = [...(costData || [])].sort((a, b) => (a.year === b.year ? a.month - b.month : a.year - b.year))
    const categories = sorted.map(m => `${m.year}-${String(m.month).padStart(2, '0')}`)

    let accRecovery = 0
    let accBaseline = 0
    let accActual = 0

    const recovery: number[] = []
    const baseline: number[] = []
    const actual: number[] = []

    sorted.forEach(m => {
      accRecovery += (m.recoveryCost || 0) // Recovery cost is cumulative overruns
      accBaseline += m.totalBaselineCost // Baseline cost is cumulative
      accActual += m.totalActualCost // Actual cost is cumulative
      recovery.push(accRecovery)
      baseline.push(accBaseline)
      actual.push(accActual)
    })

    const allVals = [...recovery, ...baseline, ...actual]
    const min = allVals.length ? Math.min(...allVals) : 0
    const max = allVals.length ? Math.max(...allVals) : 0
    const pad = Math.max(1, Math.round((max - min) * 0.12))
    const yMin = Math.max(0, Math.floor((min - pad) / 1_000_000) * 1_000_000)
    const yMax = Math.ceil((max + pad) / 1_000_000) * 1_000_000

    return { categories, recovery, baseline, actual, yMin, yMax, useBackendData: false }
  }, [costData, chartData])

  const chartOptions = {
    chart: {
      id: 'planned-vs-actual-chart',
      type: 'line' as const,
      height: 360,
      toolbar: { show: false },
      zoom: { enabled: false },
      animations: { enabled: true, easing: 'easeinout', speed: 350 }
    },
    stroke: useBackendData && chartData?.styles ? {
      width: chartData.styles.stroke.width,
      curve: chartData.styles.stroke.curve as 'smooth',
      dashArray: chartData.styles.stroke.dashArray // Backend-defined line styles
    } : {
      width: [3, 3, 3],
      curve: 'smooth' as const,
      dashArray: [6, 0, 0] // Recovery: dashed, Baseline: solid, Actual: solid
    },
    colors: useBackendData && chartData?.styles ?
      chartData.styles.colors :
      ['#7B1FA2', '#E64A19', '#2E7D32'], // Recovery, Baseline, Actual colors
    dataLabels: { enabled: false },
    markers: {
      size: 4,
      strokeWidth: 2,
      strokeColors: '#fff',
      hover: { size: 6 }
    },
    xaxis: {
      categories,
      labels: {
        style: { fontSize: '12px', colors: Array(categories.length).fill('#7A869A') }
      },
      axisBorder: { show: false },
      axisTicks: { show: false }
    },
    yaxis: {
      min: yMin,
      max: yMax,
      tickAmount: 8,
      labels: {
        formatter: (value: number) => t('SAR') + ' ' + new Intl.NumberFormat(i18n.language === 'ar' ? 'ar-SA' : 'en-US').format(value),
        style: { fontSize: '12px', colors: ['#7A869A'] }
      }
    },
    grid: {
      show: true,
      borderColor: '#DDE3EA',
      strokeDashArray: 6,
      xaxis: { lines: { show: false } },
      yaxis: { lines: { show: true } },
      padding: { left: 10, right: 10 }
    },
    tooltip: {
      shared: true,
      intersect: false,
      y: { formatter: (v: number) => t('SAR') + ' ' + new Intl.NumberFormat(i18n.language === 'ar' ? 'ar-SA' : 'en-US').format(v) }
    },
    legend: {
      show: true,
      position: 'bottom' as const,
      horizontalAlign: 'center' as const,
      fontSize: '12px',
      markers: { width: 10, height: 10, radius: 2, shape: 'square' },
      itemMargin: { horizontal: 16 }
    }
  }

  const chartSeries = [
    { name: t('Recovery'), data: recovery },
    { name: t('Baseline'), data: baseline },
    { name: t('Actual'), data: actual }
  ]

  const downloadChart = () => {
    // Trigger download using ApexCharts global method
    if (typeof window !== 'undefined' && (window as any).ApexCharts) {
      const chart = (window as any).ApexCharts.getChartByID('planned-vs-actual-chart')
      if (chart) {
        chart.dataURI().then((uri: any) => {
          const link = document.createElement('a')
          link.href = uri.imgURI
          link.download = `${t('Planned and Actual Progress Percentage By Months').replace(/\s+/g, '_').toLowerCase()}_chart.png`
          link.click()
        })
      }
    }
  }

  return (
    <Card sx={{ width: '100%', height: '100%', boxShadow: 1, direction: isRTL ? 'rtl' : 'ltr' }}>
      <CardContent sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1, flexDirection: isRTL ? 'row-reverse' : 'row' }}>
          <Typography variant='subtitle2' sx={{ fontSize: '16px', fontWeight: 600, color: '#2F3A49' }}>
            {t('Planned and Actual Progress Percentage By Months')}
          </Typography>
          <IconButton
            onClick={downloadChart}
            size='small'
            sx={{
              width: 32,
              height: 32,
              bgcolor: '#0A7C86',
              borderRadius: 1,
              '&:hover': { bgcolor: '#096B74' }
            }}
          >
            <Download sx={{ color: '#fff', fontSize: 18 }} />
          </IconButton>
        </Box>

        <Box sx={{ width: '100%', height: 360 }}>
          <ReactApexcharts type='line' width='100%' height={360} options={chartOptions} series={chartSeries} />
        </Box>
      </CardContent>
    </Card>
  )
}

export default PlannedVsActualProgressChart

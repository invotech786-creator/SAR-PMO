import React, { useMemo } from 'react'
import { Card, CardContent, Typography, Box, IconButton } from '@mui/material'
import ReactApexcharts from 'src/@core/components/react-apexcharts'
import { useTranslation } from 'react-i18next'
import { Download } from '@mui/icons-material'

interface CompletionPercentageChartProps {
  actualCompletion: number
  plannedCompletion: number
}

const CompletionPercentageChart: React.FC<CompletionPercentageChartProps> = ({
  actualCompletion,
  plannedCompletion
}) => {
  const { t, i18n } = useTranslation()
  const isRTL = i18n.dir() === 'rtl'

  const values = useMemo(() => {
    const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)))
    return [clamp(plannedCompletion), clamp(actualCompletion)]
  }, [plannedCompletion, actualCompletion])

  const chartOptions = {
    chart: {
      id: 'completion-percentage-chart',
      type: 'bar' as const,
      height: 190,
      toolbar: { show: false }
    },
    plotOptions: {
      bar: {
        columnWidth: '38%',
        distributed: true,
        dataLabels: { position: 'center' },
        borderRadius: 50,
        borderRadiusApplication: 'end',
        borderRadiusWhenStacked: 'last'
      }
    },
    dataLabels: {
      enabled: true,
      formatter: (val: number) => `${Math.round(val)}%`,
      style: { fontSize: '16px', fontWeight: 700, colors: ['#FFFFFF'] },
      offsetY: 0
    },
    colors: ['#006F86', '#3FA694'],
    xaxis: {
      categories: [t('Recovery'), t('Actual')],
      labels: { show: false },
      axisBorder: { show: false },
      axisTicks: { show: false }
    },
    yaxis: {
      min: 10,
      max: 100,
      tickAmount: 9,
      labels: {
        formatter: (v: number) => `${v}%`,
        style: { fontSize: '11px', colors: ['#7C8A98'] }
      }
    },
    grid: {
      borderColor: '#DCE3EA',
      strokeDashArray: 6,
      xaxis: { lines: { show: false } },
      yaxis: { lines: { show: true } }
    },
    tooltip: { y: { formatter: (v: number) => `${Math.round(v)}%` } },
    legend: { show: false }
  }

  const chartSeries = [{ name: t('Percentage'), data: values }]

  const handleDownload = async () => {
    try {
      const Apex = (window as any).ApexCharts
      if (!Apex) return
      const result = await Apex.exec('completion-percentage-chart', 'dataURI')
      if (result?.imgURI) {
        const a = document.createElement('a')
        a.href = result.imgURI
        a.download = 'completion-percentage.png'
        a.click()
      }
    } catch {}
  }

  return (
    <Card sx={{ height: '100%', boxShadow: 1, bgcolor: '#fff', borderRadius: 3, direction: isRTL ? 'rtl' : 'ltr' }}>
      <CardContent sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1, flexDirection: isRTL ? 'row-reverse' : 'row' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexDirection: isRTL ? 'row-reverse' : 'row' }}>
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#0AA' }} />
            <Typography variant='subtitle2' sx={{ fontSize: 14, fontWeight: 700, color: '#2D3A40' }}>
              {t('Completion Percentage')}
            </Typography>
          </Box>
          <IconButton
            onClick={handleDownload}
            size='small'
            sx={{ width: 32, height: 32, bgcolor: '#0A7C86', borderRadius: 1, '&:hover': { bgcolor: '#096B74' } }}
          >
            <Download sx={{ color: '#fff', fontSize: 18 }} />
          </IconButton>
        </Box>

        <Box sx={{ height: 190, px: 1 }}>
          <ReactApexcharts type='bar' height={190} options={chartOptions} series={chartSeries} />
        </Box>

        <Box sx={{ mt: 1.5, display: 'flex', gap: 4, justifyContent: 'center', flexDirection: isRTL ? 'row-reverse' : 'row' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, flexDirection: isRTL ? 'row-reverse' : 'row' }}>
            <Box sx={{ width: 36, height: 10, borderRadius: 2, bgcolor: '#006F86' }} />
            <Typography sx={{ fontSize: 12, color: '#5D6B76' }}>{t('Recovery')}</Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, flexDirection: isRTL ? 'row-reverse' : 'row' }}>
            <Box sx={{ width: 36, height: 10, borderRadius: 2, bgcolor: '#3FA694' }} />
            <Typography sx={{ fontSize: 12, color: '#5D6B76' }}>{t('Actual')}</Typography>
          </Box>
        </Box>
      </CardContent>
    </Card>
  )
}

export default CompletionPercentageChart

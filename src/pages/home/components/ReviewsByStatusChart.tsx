import React, { useMemo } from 'react'
import { Card, CardContent, Typography, Box, IconButton } from '@mui/material'
import ReactApexcharts from 'src/@core/components/react-apexcharts'
import { useTranslation } from 'react-i18next'
import { Download } from '@mui/icons-material'

interface ReviewsByStatusChartProps {
  reviewsData: Record<string, number>
}

const ReviewsByStatusChart: React.FC<ReviewsByStatusChartProps> = ({ reviewsData }) => {
  const { t, i18n } = useTranslation()
  const isRTL = i18n.dir() === 'rtl'

  const categoriesKeys = [
    'For information',
    'Approved',
    'Approved with comments',
    'Pending',
    'Rejected',
    'Revise and resubmit'
  ]
  const categories = categoriesKeys.map(key => t(key))

  const values = useMemo<number[]>(
    () =>
      categoriesKeys.map(key => {
        if (reviewsData?.[key] !== undefined) return reviewsData[key]
        const hit = Object.entries(reviewsData || {}).find(([k]) => k.trim().toLowerCase() === key.trim().toLowerCase())
        return hit ? (hit[1] as number) : 0
      }),
    [reviewsData]
  )

  const rawMax = Math.max(...values, 0)
  const maxBase = Math.max(100, rawMax)
  const niceMax = Math.ceil(maxBase / 20) * 20 || 100

  const CHART_ID = 'reviews-by-status'

  const options: any = {
    chart: { id: CHART_ID, type: 'bar', parentHeightOffset: 0, toolbar: { show: false } },
    colors: ['#3FA694'],
    plotOptions: {
      bar: {
        horizontal: true,
        barHeight: '80%',
        borderRadius: 14,
        borderRadiusApplication: 'around',
        borderRadiusWhenStacked: 'last',
        dataLabels: { position: 'top' }
      }
    },
    dataLabels: {
      enabled: true,
      formatter: (val: number) => (val > 0 ? `${val}` : ''),
      offsetX: 15,
      style: { fontSize: '10px', fontWeight: 700 },
      background: {
        enabled: true,
        foreColor: '#7C8A98',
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
      padding: { top: 0, right: 8, left: 8, bottom: 0 }
    },
    xaxis: {
      min: 0,
      max: niceMax,
      tickAmount: 5,
      labels: { formatter: (v: number) => `${v}`, style: { fontSize: '11px', colors: '#7C8A98' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
      opposite: isRTL,
      reversed: isRTL
    },
    yaxis: {
      type: 'category',
      categories,
      labels: {
        style: { fontSize: '12px', colors: '#41515B', fontWeight: 600 },
        align: isRTL ? 'right' : 'left',
        offsetX: isRTL ? -6 : 0
      }
    },
    tooltip: { y: { formatter: (v: number) => `${v}` } },
    legend: { show: false },
    states: { hover: { filter: { type: 'lighten', value: 0.03 } }, active: { filter: { type: 'none' } } }
  }

  const series = [
    {
      name: t('Count'),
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
        a.download = 'reviews-by-status.png'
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
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#3FA694' }} />
            <Typography variant='subtitle2' sx={{ fontSize: 14, fontWeight: 700, color: '#2D3A40' }}>
              {t('Reviews By Status')}
            </Typography>
          </Box>
          <IconButton
            onClick={handleDownload}
            size='small'
            sx={{ width: 32, height: 32, bgcolor: '#0A7C86', borderRadius: 1, '&:hover': { bgcolor: '#096B74' } }}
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
              left: 8,
              right: 8,
              display: 'flex',
              justifyContent: 'space-between',
              color: '#7C8A98',
              flexDirection: isRTL ? 'row' : 'row'
            }}
          >
          </Box>
        </Box>
      </CardContent>
    </Card>
  )
}

export default ReviewsByStatusChart

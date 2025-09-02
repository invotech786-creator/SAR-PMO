import React, { useMemo, useRef } from 'react'
import { IconButton } from '@mui/material'
import { Download } from '@mui/icons-material'
import GaugeChart from 'react-gauge-chart'
import { useTranslation } from 'react-i18next'

interface SPIProjectStatusChartProps {
  actualCompletion: number
  plannedCompletion: number
}

const SPIProjectStatusChart: React.FC<SPIProjectStatusChartProps> = ({ actualCompletion, plannedCompletion }) => {
  const { t, i18n } = useTranslation()
  const isRTL = i18n.dir() === 'rtl'

  const spiValue = useMemo(() => {
    if (!plannedCompletion || plannedCompletion <= 0) return 0
    return Math.round((actualCompletion / plannedCompletion) * 100)
  }, [actualCompletion, plannedCompletion])

  const gaugePercent = Math.max(0, Math.min(spiValue / 100, 1))

  const containerRef = useRef<HTMLDivElement>(null)

  const handleDownload = async () => {
    const svg = document.querySelector('#spi-gauge svg') as SVGSVGElement | null
    if (!svg) return

    const xml = new XMLSerializer().serializeToString(svg)
    const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(svgBlob)

    const img = new Image()
    img.crossOrigin = 'anonymous'

    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = reject
      img.src = url
    })

    const bbox = svg.getBoundingClientRect()
    const scale = 3
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.floor(bbox.width * scale))
    canvas.height = Math.max(1, Math.floor(bbox.height * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.drawImage(img, 0, 0)
    URL.revokeObjectURL(url)

    const a = document.createElement('a')
    a.download = `SPI-Project-Status-${spiValue}.png`
    a.href = canvas.toDataURL('image/png')
    a.click()
  }

  return (
    <div
      ref={containerRef}
      style={{
        height: '100%',
        padding: 14,
        borderRadius: 12,
        background: '#ffffff',
        position: 'relative',
        boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
        direction: isRTL ? 'rtl' : 'ltr'
      }}
    >
      <div style={{
        display: 'flex',
        alignItems: 'center',
        marginBottom: 4,
        justifyContent: 'space-between',
        flexDirection:  'row'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          flexDirection:  'row'
        }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#0AA' }} />
          <div style={{ fontSize: 14, fontWeight: 700, color: '#2D3A40' }}>{t('SPI Project Status')}</div>
        </div>
        <IconButton
          onClick={handleDownload}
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
      </div>

      <GaugeChart
        id='spi-gauge'
        percent={gaugePercent}
        arcsLength={[0.45, 0.35, 0.2]}
        colors={['#d7675f', '#e4903c', '#c89a1a']}
        nrOfLevels={30}
        arcWidth={0.22}
        needleColor='#4b5563'
        needleBaseColor='#4b5563'
        hideText={false}
        textColor='#2d3a40'
        formatTextValue={() => `${spiValue}%`}
        animate={true}
      />

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 12,
          color: '#7b8b92',
          marginTop: -4,
          padding: '0 6px'
        }}
      >
        <span>0%</span>
        <span>100%</span>
      </div>
    </div>
  )
}

export default SPIProjectStatusChart

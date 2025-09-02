import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  Box,
  Typography,
  Button,
  Divider,
  IconButton,
  Alert,
  Tooltip
} from '@mui/material'
import { Close as CloseIcon, Download as DownloadIcon, Edit as EditIcon } from '@mui/icons-material'
import { ReviewTableRow } from 'src/types/review'
import { fetchEvidenceById } from 'src/services/evidenceService'
import useProjectStore from 'src/store/useProjectStore'
import FallbackSpinner from 'src/@core/components/spinner'
import SarResponseDetailsModal from './SarResponseDetailsModal'
import OtherResponseDetailsModal from './OtherResponseDetailsModal'
import SarEditModal from './SarEditModal'
import { showSuccessMessage, showErrorMessage } from 'src/components'
import { useTranslation } from 'react-i18next'

interface Props {
  open: boolean
  onClose: () => void
  evidence: ReviewTableRow | null
}

interface EvidenceDetailsData {
  evidenceDetails: {
    status: number
    statusUpdatedBy: {
      _id: string
      nameAr: string
      nameEn: string
      email: string
    }
    statusUpdatedAt: string
  }
  reviewApplierDetails: Array<{
    reviewDetails: {
      id: string
      responseEn: string
      responseAr: string
      createdBy: {
        _id: string
        nameAr: string
        nameEn: string
      }
      createdAt: string
      updatedAt: string
    }
    checks: Array<any>
    statusLogs: Array<any>
    attachments: Array<{
      _id: string
      attachment: string
      originalName: string
      createdAt: string
      createdBy: {
        nameAr: string
        nameEn: string
      }
    }>
  }>
  reviewResponderDetails: Array<{
    notes: Array<{
      _id: string
      refNo: string
      pageNo: string
      contentAr: string
      contentEn: string
      responseAr: string
      responseEn: string | null
      responseAt: string
      status: string
      createdAt: string
      updatedAt: string
      revision: number
      createdBy: {
        nameAr: string
        nameEn: string
      }
    }>
  }>
}

const EvidenceDetailsModal: React.FC<Props> = ({ open, onClose, evidence }) => {
  const { t, i18n } = useTranslation()
  const [showSarModal, setShowSarModal] = useState(false)
  const [showOtherModal, setShowOtherModal] = useState(false)
  const [showAttachmentsModal, setShowAttachmentsModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [evidenceData, setEvidenceData] = useState<EvidenceDetailsData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { selectedProject } = useProjectStore()

  // Helper function to get status text and color
  const getStatusInfo = (status: number) => {
    switch (status) {
      case 1:
        return { text: t('Open'), color: 'primary' }
      case 2:
        return { text: t('Approved - A'), color: 'success' }
      case 3:
        return { text: t('Approved With Comments - B'), color: 'info' }
      case 4:
        return { text: t('Revise & Resubmit - C'), color: 'warning' }
      case 5:
        return { text: t('Rejected - D'), color: 'error' }
      case 6:
        return { text: t('For Information - E'), color: 'primary' }
      default:
        return { text: t('Pending'), color: 'warning' }
    }
  }

  // Helper function to translate SAR response status
  const getSarStatusText = (status: string) => {
    switch (status) {
      case 'open':
        return t('Open')
      case 'closed':
        return t('Closed')
      default:
        return status
    }
  }

  // Helper function to format date with locale support
  const formatDate = (dateString: string | null | undefined, locale: string): string => {
    if (!dateString) return '-'
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return '-'
      return date.toLocaleDateString(locale === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    } catch {
      return '-'
    }
  }

  // Helper function to format date with time for locale support
  const formatDateTime = (dateString: string | null | undefined, locale: string): string => {
    if (!dateString) return '-'
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return '-'
      return date.toLocaleString(locale === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      })
    } catch {
      return '-'
    }
  }

  // Fetch evidence details when modal opens
  useEffect(() => {
    if (open && evidence && selectedProject?._id) {
      fetchEvidenceDetails()
    }
  }, [open, evidence?.id, selectedProject?._id])

  const fetchEvidenceDetails = async () => {
    if (!evidence || !selectedProject?._id) return

    setLoading(true)
    setError(null)

    try {
      const data = await fetchEvidenceById(evidence.id, selectedProject._id)
      setEvidenceData(data)
    } catch (err) {
      setError(t('Failed to fetch evidence details'))
      console.error('Error fetching evidence details:', err)
    } finally {
      setLoading(false)
    }
  }

  if (!evidence) return null

  const handleAddResponse = (isSARSection: boolean) => {
    if (isSARSection) {
      // Bottom button (SAR section) - show SAR modal
      setShowSarModal(true)
    } else {
      // Top button (ALYAMAMA section) - show Other modal
      setShowOtherModal(true)
    }
  }

  const handleCloseSarModal = () => {
    setShowSarModal(false)
  }

  const handleCloseOtherModal = () => {
    setShowOtherModal(false)
  }

  const handleShowEditModal = () => {
    setShowEditModal(true)
  }

  const handleCloseEditModal = () => {
    setShowEditModal(false)
  }

  const handleSaveEdit = (updatedNotes: any[]) => {
    // Here you would typically make an API call to save the updated notes
    // For now, we'll just update the local state and show a success message
    if (evidenceData) {
      const updatedEvidenceData = {
        ...evidenceData,
        reviewResponderDetails: [
          {
            ...evidenceData.reviewResponderDetails[0],
            notes: updatedNotes
          }
        ]
      }
      setEvidenceData(updatedEvidenceData)
      //showSuccessMessage('Review details updated successfully')

      // Refresh the evidence details to get the latest data from the server
      fetchEvidenceDetails()
    }
  }

  const handleShowAttachments = () => {
    setShowAttachmentsModal(true)
  }

  const handleCloseAttachments = () => {
    setShowAttachmentsModal(false)
  }

  const handleDownloadLatestAttachment = () => {
    if (evidenceData?.reviewApplierDetails?.[0]?.attachments?.length > 0) {
      // Sort attachments by date to get the most recent one
      const sortedAttachments = [...evidenceData.reviewApplierDetails[0].attachments].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      const latestAttachment = sortedAttachments[0]

      if (latestAttachment?.attachment) {
        try {
          // Create a temporary link to download the file
          const link = document.createElement('a')
          link.href = latestAttachment.attachment
          link.download = latestAttachment.originalName || `attachment_${latestAttachment._id}`
          link.target = '_blank'
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)

          // Show success message
          showSuccessMessage(`${t('Downloading:')} ${latestAttachment.originalName || 'Latest attachment'}`)
        } catch (error) {
          console.error('Download failed:', error)
          showErrorMessage(t('Download failed. Please try again.'))
        }
      } else {
        showErrorMessage(t('No attachment URL found'))
      }
    } else {
      showErrorMessage(t('No attachments available'))
    }
  }

  const handleDownloadAttachment = (attachment: any) => {
    if (attachment?.attachment) {
      try {
        // Create a temporary link to download the file
        const link = document.createElement('a')
        link.href = attachment.attachment
        link.download = attachment.originalName || `attachment_${attachment._id}`
        link.target = '_blank'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)

        // Show success message
        showSuccessMessage(`${t('Downloading:')} ${attachment.originalName || 'Attachment'}`)
      } catch (error) {
        console.error('Download failed:', error)
        showErrorMessage(t('Download failed. Please try again.'))
      }
    } else {
      showErrorMessage(t('No attachment URL found'))
    }
  }

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        maxWidth='lg'
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2,
            maxHeight: '100vh',
            minHeight: '100vh',
            overflow: 'hidden',
            width: '100vw',
            maxWidth: '100vw'
          }
        }}
      >
        <DialogTitle
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid',
            borderColor: 'divider',
            pb: 4,
            pt: 6,
            px: 4,
            flexDirection: { xs: 'column', sm: 'row' },
            gap: 2
          }}
        >
          {/* Left side - Print button and title */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Button
              variant='contained'
              onClick={() => {
                if (evidence?.id) {
                  const printUrl = new URL(`/evidence/print/${evidence.id}`, window.location.origin)
                  printUrl.searchParams.set('refNo', evidence.refNo || '1.2.4')
                  printUrl.searchParams.set(
                    'name',
                    i18n.language === 'ar'
                      ? evidence.titleAr || evidence.titleEn || evidence.name || t('Evidence Details')
                      : evidence.titleEn || evidence.titleAr || evidence.name || t('Evidence Details')
                  )
                  window.open(printUrl.toString(), '_blank')
                }
              }}
              sx={{
                backgroundColor: '#00778B',
                color: 'white',
                borderRadius: 2,
                textTransform: 'none',
                px: 3,
                py: 1.5,
                fontSize: '1rem',
                fontWeight: 'medium',
                '&:hover': {
                  backgroundColor: '#005a6b'
                }
              }}
            >
              {t('Print')}
            </Button>
          </Box>

          {/* Center - Title */}
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
            <Typography variant='h5' sx={{ fontWeight: 'bold', color: 'text.primary', textAlign: 'center' }}>
              {t('Evidence Details')}
            </Typography>
          </Box>

          {/* Right side - Close button */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography variant='body1' color='text.secondary' sx={{ fontWeight: 'medium' }}>
              {evidence.refNo} (
              {i18n.language === 'ar'
                ? evidence.titleAr || evidence.titleEn || evidence.name
                : evidence.titleEn || evidence.titleAr || evidence.name}
              )
            </Typography>
            <IconButton onClick={onClose} size='medium' sx={{ color: 'text.secondary' }}>
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ p: 0, overflow: 'auto', height: 'calc(80vh - 120px)' }}>
          <Box sx={{ p: 2 }}>
            {loading && (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                <FallbackSpinner />
              </Box>
            )}

            {error && (
              <Alert severity='error' sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            {!loading && !error && (
              <>
                {/* Debug info - remove in production */}

                {/* ALYAMAMA Response Section */}
                {evidenceData?.reviewApplierDetails && evidenceData.reviewApplierDetails.length > 0 ? (
                  <Box
                    sx={{
                      backgroundColor: 'white',
                      color: '#000',
                      borderRadius: 1,
                      mb: 4,
                      border: '1px solid #e0e0e0'
                    }}
                  >
                    {/* Header Section */}
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        p: 3,
                        borderBottom: '1px solid #e0e0e0',
                        backgroundColor: '#f8f9fa',
                        borderRadius: '8px 8px 0 0'
                      }}
                    >
                      {/* Left group: Download + Review + Status */}
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Box
                          sx={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 0.5,
                            cursor: 'pointer',
                            '&:hover': { opacity: 0.7 }
                          }}
                          onClick={handleShowAttachments}
                        >
                          <DownloadIcon sx={{ fontSize: 24, color: '#333' }} />
                          <Typography variant='caption' sx={{ fontSize: '0.75rem', color: '#333', fontWeight: '500' }}>
                            {t('Download the attachment')}
                          </Typography>
                        </Box>

                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
                          <Typography variant='h5' sx={{ fontWeight: 'bold', color: '#333', fontSize: '1.5rem' }}>
                            {evidenceData.reviewApplierDetails[0].attachments?.length || 0}
                          </Typography>
                          <Typography
                            variant='caption'
                            sx={{ fontSize: '0.75rem', color: '#333', fontWeight: '500', ml: '20px' }}
                          >
                            {t('review')}
                          </Typography>
                        </Box>

                        {evidenceData.evidenceDetails && (
                          <Tooltip
                            title={
                              <Box sx={{ p: 1 }}>
                                <Typography variant='body2' sx={{ color: 'white', fontWeight: '600', mb: 0.5 }}>
                                  {formatDateTime(evidenceData.evidenceDetails.statusUpdatedAt, i18n.language)}{' '}
                                  {t('Update')}
                                </Typography>
                                <Typography variant='body2' sx={{ color: 'white', fontWeight: '500' }}>
                                  {i18n.language === 'ar'
                                    ? evidenceData.evidenceDetails.statusUpdatedBy?.nameAr ||
                                      evidenceData.evidenceDetails.statusUpdatedBy?.nameEn ||
                                      t('Super Administrator')
                                    : evidenceData.evidenceDetails.statusUpdatedBy?.nameEn ||
                                      evidenceData.evidenceDetails.statusUpdatedBy?.nameAr ||
                                      t('Super Administrator')}{' '}
                                  {t('by')}
                                </Typography>
                              </Box>
                            }
                            arrow
                            placement='top'
                            sx={{
                              '& .MuiTooltip-tooltip': {
                                backgroundColor: '#000',
                                color: 'white',
                                fontSize: '0.75rem',
                                padding: '8px',
                                borderRadius: '4px'
                              }
                            }}
                          >
                            <Button
                              variant='contained'
                              size='small'
                              color={getStatusInfo(evidenceData.evidenceDetails.status || 0).color as any}
                              sx={{
                                ml: 20,
                                borderRadius: '20px',
                                textTransform: 'none',
                                minWidth: '120px',
                                fontWeight: '600',
                                fontSize: '0.8rem',
                                py: 1,
                                px: 2,
                                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                              }}
                            >
                              {getStatusInfo(evidenceData.evidenceDetails.status || 0).text}
                            </Button>
                          </Tooltip>
                        )}
                      </Box>

                      {/* Right side - User info and ALYAMAMA Logo */}
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, ml: 'auto' }}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.25 }}>
                          <Typography variant='body2' sx={{ fontWeight: '600', fontSize: '0.9rem', color: '#333' }}>
                            {i18n.language === 'ar'
                              ? evidenceData.evidenceDetails?.statusUpdatedBy?.nameAr ||
                                evidenceData.evidenceDetails?.statusUpdatedBy?.nameEn ||
                                t('Super Administrator')
                              : evidenceData.evidenceDetails?.statusUpdatedBy?.nameEn ||
                                evidenceData.evidenceDetails?.statusUpdatedBy?.nameAr ||
                                t('Super Administrator')}
                          </Typography>
                          <Typography variant='caption' sx={{ fontSize: '0.75rem', color: '#666', fontWeight: '500' }}>
                            {formatDate(evidenceData.evidenceDetails?.statusUpdatedAt, i18n.language)}
                          </Typography>
                        </Box>
                        <Box sx={{ ml: 2 }}>
                          <img
                            src='/images/auth/alyamama_logo.svg'
                            alt='Alyamama Logo'
                            style={{ width: '60px', height: 'auto', maxHeight: '40px' }}
                            onError={e => {
                              e.currentTarget.style.display = 'none'
                            }}
                          />
                        </Box>
                      </Box>
                    </Box>

                    {/* Response content */}
                    <Box sx={{ p: 3, backgroundColor: '#f8f9fa' }}>
                      {/* Display response based on current locale */}
                      {i18n.language === 'ar'
                        ? evidenceData.reviewApplierDetails[0].reviewDetails.responseAr && (
                            <Typography
                              variant='body1'
                              sx={{ lineHeight: 1.6, mb: 2, fontSize: '0.9rem', color: '#333' }}
                            >
                              {evidenceData.reviewApplierDetails[0].reviewDetails.responseAr}
                            </Typography>
                          )
                        : evidenceData.reviewApplierDetails[0].reviewDetails.responseEn && (
                            <Typography
                              variant='body1'
                              sx={{ lineHeight: 1.6, mb: 2, fontSize: '0.9rem', color: '#333' }}
                            >
                              {evidenceData.reviewApplierDetails[0].reviewDetails.responseEn}
                            </Typography>
                          )}

                      {/* Created info */}
                      {/* <Typography
                        variant='caption'
                        sx={{ mt: 2, display: 'block', fontSize: '0.75rem', color: '#666', fontWeight: '500' }}
                      >
                        Created by:{' '}
                        {i18n.language === 'ar' 
                          ? (evidenceData.reviewApplierDetails[0].reviewDetails.createdBy?.nameAr || evidenceData.reviewApplierDetails[0].reviewDetails.createdBy?.nameEn || t('Super Administrator'))
                          : (evidenceData.reviewApplierDetails[0].reviewDetails.createdBy?.nameEn || evidenceData.reviewApplierDetails[0].reviewDetails.createdBy?.nameAr || t('Super Administrator'))
                        }{' '}
                        on{' '}
                        {evidenceData.reviewApplierDetails[0].reviewDetails.createdAt
                          ? new Date(evidenceData.reviewApplierDetails[0].reviewDetails.createdAt).toLocaleDateString(
                              'en-GB'
                            )
                          : '11/08/2025'}
                      </Typography> */}
                    </Box>
                  </Box>
                ) : (
                  <Box
                    sx={{
                      backgroundColor: 'white',
                      color: '#000',
                      borderRadius: 3,
                      p: 6,
                      mb: 4,
                      border: '1px solid',
                      borderColor: 'divider',
                      textAlign: 'center',
                      minHeight: '200px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center',
                      alignItems: 'center',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                    }}
                  >
                    <Typography variant='h5' sx={{ mb: 2, fontWeight: 'normal', color: '#666' }}>
                      {t('No response yet')}
                    </Typography>
                    <Button
                      variant='outlined'
                      onClick={() => handleAddResponse(false)}
                      sx={{
                        borderRadius: 2,
                        textTransform: 'none',
                        borderColor: '#ddd',
                        color: '#666',
                        px: 4,
                        py: 1.5,
                        fontSize: '1rem',
                        fontWeight: 'medium',
                        '&:hover': {
                          borderColor: '#00778B',
                          color: '#00778B'
                        }
                      }}
                    >
                      {t('Add a response')}
                    </Button>
                  </Box>
                )}

                {/* ALYAMAMA Logo - Show in footer when no data */}
                {(!evidenceData?.reviewApplierDetails || evidenceData.reviewApplierDetails.length === 0) && (
                  <Box sx={{ textAlign: 'center', mb: 1, py: 1 }}>
                    <Box
                      sx={{
                        display: 'inline-flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 2,
                        p: 3
                      }}
                    >
                      <img
                        src='/images/auth/alyamama_logo.svg'
                        alt='Alyamama Logo'
                        style={{
                          width: '120px',
                          height: 'auto',
                          maxHeight: '120px',
                          filter: 'grayscale(100%)',
                          transition: 'filter 0.3s ease'
                        }}
                        onError={e => {
                          e.currentTarget.style.display = 'none'
                        }}
                        onMouseEnter={e => ((e.target as HTMLImageElement).style.filter = 'grayscale(0%)')}
                        onMouseLeave={e => ((e.target as HTMLImageElement).style.filter = 'grayscale(100%)')}
                      />
                    </Box>
                  </Box>
                )}

                <Divider sx={{ my: 6 }} />

                {/* SAR Response Section */}
                {evidenceData?.reviewResponderDetails &&
                evidenceData.reviewResponderDetails.length > 0 &&
                evidenceData.reviewResponderDetails[0].notes.length > 0 ? (
                  <Box
                    sx={{
                      backgroundColor: 'white',
                      color: '#000',
                      borderRadius: 2,
                      border: '1px solid #e0e0e0'
                    }}
                  >
                    {/* SAR Header */}
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        p: 2,
                        borderBottom: '1px solid #e0e0e0'
                      }}
                    >
                      {/* Left side - Edit button */}
                      <Box>
                        <Button
                          variant='outlined'
                          startIcon={<EditIcon />}
                          onClick={handleShowEditModal}
                          sx={{
                            borderRadius: 2,
                            textTransform: 'none',
                            borderColor: '#00778B',
                            color: '#00778B',
                            px: 3,
                            py: 1,
                            fontSize: '0.9rem',
                            fontWeight: 'medium',
                            '&:hover': {
                              borderColor: '#005a6b',
                              backgroundColor: '#f0f8f9'
                            }
                          }}
                        >
                          {t('Edit Review')}
                        </Button>
                      </Box>

                      {/* Right side - User info and SAR Logo */}
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.5 }}>
                          <Typography variant='body2' sx={{ fontWeight: 'medium' }}>
                            {i18n.language === 'ar'
                              ? evidenceData.reviewResponderDetails[0].notes[0]?.createdBy?.nameAr ||
                                evidenceData.reviewResponderDetails[0].notes[0]?.createdBy?.nameEn ||
                                t('Unknown User')
                              : evidenceData.reviewResponderDetails[0].notes[0]?.createdBy?.nameEn ||
                                evidenceData.reviewResponderDetails[0].notes[0]?.createdBy?.nameAr ||
                                t('Unknown User')}
                          </Typography>
                          <Typography variant='caption' color='text.secondary'>
                            {formatDateTime(evidenceData.reviewResponderDetails[0].notes[0]?.createdAt, i18n.language)}
                          </Typography>
                        </Box>
                        <Box sx={{ ml: 2 }}>
                          <img
                            src='/images/auth/sar-logo.svg'
                            alt='SAR Logo'
                            style={{
                              width: '60px',
                              height: 'auto',
                              maxHeight: '40px'
                            }}
                            onError={e => {
                              e.currentTarget.style.display = 'none'
                            }}
                          />
                        </Box>
                      </Box>
                    </Box>

                    {/* Table Header */}
                    <Box
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr',
                        gap: 2,
                        p: 2,
                        backgroundColor: '#f8f9fa',
                        borderBottom: '1px solid #e0e0e0'
                      }}
                    >
                      <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Status')}
                      </Typography>
                      <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Response Date')}
                      </Typography>
                      <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Response from Al-Yamamah')}
                      </Typography>
                      <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Version number')}
                      </Typography>
                      <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Review Date')}
                      </Typography>
                      <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Comment')}
                      </Typography>
                      <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Page number')}
                      </Typography>
                      <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Reference')}
                      </Typography>
                      <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center' }}>
                        {t('Revision')}
                      </Typography>
                    </Box>

                    {/* Table Rows */}
                    {evidenceData.reviewResponderDetails[0].notes.map((note, index) => (
                      <Box
                        key={note._id}
                        sx={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr 1fr',
                          gap: 2,
                          p: 2,
                          borderBottom:
                            index < evidenceData.reviewResponderDetails[0].notes.length - 1
                              ? '1px solid #e0e0e0'
                              : 'none',
                          alignItems: 'center'
                        }}
                      >
                        {/* the condition */}
                        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                          <Button
                            size='small'
                            variant='contained'
                            sx={{
                              backgroundColor: '#00778B',
                              color: 'white',
                              borderRadius: '4px',
                              textTransform: 'capitalize',
                              minWidth: '60px',
                              fontSize: '0.7rem'
                            }}
                          >
                            {getSarStatusText(note.status)}
                          </Button>
                        </Box>

                        {/* the date */}
                        <Typography variant='body2' sx={{ textAlign: 'center', fontSize: '0.8rem' }}>
                          {formatDate(note.responseAt, i18n.language)}
                        </Typography>

                        {/* Response from Al-Yamamah */}
                        <Typography variant='body2' sx={{ textAlign: 'center', fontSize: '0.8rem' }}>
                          {i18n.language === 'ar'
                            ? note.responseAr || note.responseEn || ''
                            : note.responseEn || note.responseAr || ''}
                        </Typography>

                        {/* Version number */}
                        <Typography variant='body2' sx={{ textAlign: 'center', fontSize: '0.8rem' }}>
                          {note.revision || index + 1}
                        </Typography>

                        {/* the date (second date column) */}
                        <Typography variant='body2' sx={{ textAlign: 'center', fontSize: '0.8rem' }}>
                          {formatDate(note.updatedAt, i18n.language)}
                        </Typography>

                        {/* Comment */}
                        <Typography variant='body2' sx={{ textAlign: 'center', fontSize: '0.8rem' }}>
                          {i18n.language === 'ar'
                            ? note.contentAr || note.contentEn || ''
                            : note.contentEn || note.contentAr || ''}
                        </Typography>

                        {/* Page number */}
                        <Typography variant='body2' sx={{ textAlign: 'center', fontSize: '0.8rem' }}>
                          {note.pageNo || ''}
                        </Typography>

                        {/* Reference */}
                        <Typography variant='body2' sx={{ textAlign: 'center', fontSize: '0.8rem' }}>
                          {note.refNo || index + 1}
                        </Typography>

                        {/* Revision */}
                        <Typography variant='body2' sx={{ textAlign: 'center', fontSize: '0.8rem' }}>
                          {note.revision || index + 1}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                ) : (
                  <Box
                    sx={{
                      backgroundColor: 'white',
                      color: '#000',
                      borderRadius: 3,
                      p: 6,
                      mb: 4,
                      border: '1px solid',
                      borderColor: 'divider',
                      textAlign: 'center',
                      minHeight: '200px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center',
                      alignItems: 'center',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                    }}
                  >
                    <Typography variant='h5' sx={{ mb: 2, fontWeight: 'normal', color: '#666' }}>
                      {t('No response yet')}
                    </Typography>
                    <Tooltip
                      title={
                        !evidenceData?.reviewApplierDetails || evidenceData.reviewApplierDetails.length === 0
                          ? t('Before Adding a Review the Response must be submitted!')
                          : ''
                      }
                      arrow
                    >
                      <span>
                        <Button
                          variant='outlined'
                          onClick={() => handleAddResponse(true)}
                          disabled={
                            !evidenceData?.reviewApplierDetails || evidenceData.reviewApplierDetails.length === 0
                          }
                          sx={{
                            borderRadius: 2,
                            textTransform: 'none',
                            borderColor: '#ddd',
                            color: '#666',
                            px: 4,
                            py: 1.5,
                            fontSize: '1rem',
                            fontWeight: 'medium',
                            '&:hover': {
                              borderColor: '#00778B',
                              color: '#00778B'
                            },
                            '&:disabled': {
                              borderColor: '#e0e0e0',
                              color: '#bdbdbd',
                              cursor: 'not-allowed'
                            }
                          }}
                        >
                          {t('Add a response')}
                        </Button>
                      </span>
                    </Tooltip>
                  </Box>
                )}

                {/* SAR Logo - Show in footer when no data */}
                {(!evidenceData?.reviewResponderDetails ||
                  evidenceData.reviewResponderDetails.length === 0 ||
                  evidenceData.reviewResponderDetails[0].notes.length === 0) && (
                  <Box sx={{ textAlign: 'center', mb: 1, py: 1 }}>
                    <Box
                      sx={{
                        display: 'inline-flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 1
                      }}
                    >
                      <img
                        src='/images/auth/sar-logo.svg'
                        alt='SAR Logo'
                        style={{
                          width: '100px',
                          height: 'auto',
                          maxHeight: '100px',
                          filter: 'grayscale(100%)',
                          transition: 'filter 0.3s ease'
                        }}
                        onError={e => {
                          e.currentTarget.style.display = 'none'
                        }}
                        onMouseEnter={e => ((e.target as HTMLImageElement).style.filter = 'grayscale(0%)')}
                        onMouseLeave={e => ((e.target as HTMLImageElement).style.filter = 'grayscale(100%)')}
                      />
                    </Box>
                  </Box>
                )}
              </>
            )}
          </Box>
        </DialogContent>
      </Dialog>

      <SarResponseDetailsModal
        open={showSarModal}
        onClose={handleCloseSarModal}
        evidence={evidence}
        evidenceReviewId={evidenceData?.reviewApplierDetails?.[0]?.reviewDetails?.id}
        onSaveSuccess={fetchEvidenceDetails}
      />
      <OtherResponseDetailsModal
        open={showOtherModal}
        onClose={handleCloseOtherModal}
        evidence={evidence}
        onEvidenceRefresh={fetchEvidenceDetails}
      />

      {/* SAR Edit Modal */}
      <SarEditModal
        open={showEditModal}
        onClose={handleCloseEditModal}
        evidence={evidence}
        notes={evidenceData?.reviewResponderDetails?.[0]?.notes || []}
        evidenceReviewId={evidenceData?.reviewApplierDetails?.[0]?.reviewDetails?.id}
        onSave={handleSaveEdit}
        onRefresh={fetchEvidenceDetails}
      />

      {/* Witness Attachments Modal */}
      <Dialog
        open={showAttachmentsModal}
        onClose={handleCloseAttachments}
        maxWidth='md'
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2,
            maxHeight: '80vh'
          }
        }}
      >
        <DialogTitle
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid',
            borderColor: 'divider',
            pb: 2
          }}
        >
          <Typography variant='h6' sx={{ fontWeight: 'bold' }}>
            {t('Witness attachments')}
          </Typography>
          <IconButton onClick={handleCloseAttachments} size='small'>
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ p: 3 }}>
          <Box sx={{ textAlign: 'center', mb: 3 }}>
            <Button
              variant='contained'
              onClick={handleDownloadLatestAttachment}
              disabled={!evidenceData?.reviewApplierDetails?.[0]?.attachments?.length}
              sx={{
                backgroundColor: '#00778B',
                color: 'white',
                borderRadius: 2,
                textTransform: 'none',
                px: 4,
                py: 1.5,
                '&:hover': {
                  backgroundColor: '#005a6b'
                },
                '&:disabled': {
                  backgroundColor: '#cccccc',
                  color: '#666666'
                }
              }}
            >
              {t('Download Latest Attachment')}
            </Button>
            {evidenceData?.reviewApplierDetails?.[0]?.attachments?.length > 0 && (
              <Typography variant='body2' color='text.secondary' sx={{ mt: 1 }}>
                {t('Latest:')}{' '}
                {(() => {
                  const sortedAttachments = [...evidenceData.reviewApplierDetails[0].attachments].sort(
                    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                  )
                  const latest = sortedAttachments[0]
                  return latest?.originalName || `${t('Uploaded on')} ${formatDate(latest?.createdAt, i18n.language)}`
                })()}
              </Typography>
            )}
          </Box>

          {/* Attachments Table */}
          {evidenceData?.reviewApplierDetails?.[0]?.attachments &&
            evidenceData.reviewApplierDetails[0].attachments.length > 0 && (
              <Box sx={{ border: '1px solid #e0e0e0', borderRadius: 1, backgroundColor: 'white', color: '#000' }}>
                {/* Table Header */}
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: '60px 1fr 1fr 80px',
                    gap: 2,
                    p: 2,
                    backgroundColor: '#f8f9fa',
                    borderBottom: '1px solid #e0e0e0'
                  }}
                >
                  <Typography
                    variant='caption'
                    sx={{ fontWeight: 'bold', textAlign: 'center', color: '#000' }}
                  ></Typography>
                  <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center', color: '#000' }}>
                    {t('the date')}
                  </Typography>
                  <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center', color: '#000' }}>
                    {t('Upload by')}
                  </Typography>
                  <Typography variant='caption' sx={{ fontWeight: 'bold', textAlign: 'center', color: '#000' }}>
                    {t('Version number')}
                  </Typography>
                </Box>

                {/* Table Rows */}
                {evidenceData.reviewApplierDetails[0].attachments.map((attachment, index) => (
                  <Box
                    key={attachment._id}
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: '60px 1fr 1fr 80px',
                      gap: 2,
                      p: 2,
                      borderBottom:
                        index < evidenceData.reviewApplierDetails[0].attachments.length - 1
                          ? '1px solid #e0e0e0'
                          : 'none',
                      alignItems: 'center'
                    }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                      <Tooltip title={`Download ${attachment.originalName || 'attachment'}`}>
                        <IconButton
                          size='small'
                          onClick={() => handleDownloadAttachment(attachment)}
                          sx={{
                            color: 'primary.main',
                            '&:hover': {
                              backgroundColor: 'primary.light',
                              color: 'white'
                            }
                          }}
                        >
                          <DownloadIcon sx={{ fontSize: 20 }} />
                        </IconButton>
                      </Tooltip>
                    </Box>

                    <Typography variant='body2' sx={{ textAlign: 'center', color: '#000' }}>
                      {formatDate(attachment.createdAt, i18n.language)}
                    </Typography>

                    <Typography variant='body2' sx={{ textAlign: 'center', color: '#000' }}>
                      {i18n.language === 'ar'
                        ? attachment.createdBy?.nameAr || attachment.createdBy?.nameEn || t('Unknown')
                        : attachment.createdBy?.nameEn || attachment.createdBy?.nameAr || t('Unknown')}
                    </Typography>

                    <Typography variant='body2' sx={{ textAlign: 'center', color: '#000' }}>
                      {index + 1}
                    </Typography>
                  </Box>
                ))}
              </Box>
            )}
        </DialogContent>
      </Dialog>
    </>
  )
}

export default EvidenceDetailsModal

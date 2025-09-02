import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { Box, Typography, Table, TableBody, TableCell, TableHead, TableRow, Divider } from '@mui/material'
import { fetchEvidenceById } from 'src/services/evidenceService'
import useProjectStore from 'src/store/useProjectStore'
import FallbackSpinner from 'src/@core/components/spinner'
import BlankLayout from 'src/@core/layouts/BlankLayout'

// ** Types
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

interface EvidenceBasicData {
  id: string
  refNo: string
  name: string
}

const EvidencePrintPage: React.FC = () => {
  const router = useRouter()
  const { id } = router.query
  const [evidenceData, setEvidenceData] = useState<EvidenceDetailsData | null>(null)
  const [evidenceBasic, setEvidenceBasic] = useState<EvidenceBasicData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const { selectedProject } = useProjectStore()

  // Helper function to get status text
  const getStatusText = (status: number) => {
    switch (status) {
      case 1:
        return 'Open'
      case 2:
        return 'Approved - A'
      case 3:
        return 'Approved With Comments - B'
      case 4:
        return 'Revise & Resubmit - C'
      case 5:
        return 'Rejected - D'
      case 6:
        return 'For Information - E'
      default:
        return 'Pending'
    }
  }

  // Generate QR code URL using external service
  const generateQRCode = (text: string) => {
    return `https://api.qrserver.com/v1/create-qr-code/?size=150x150&format=png&data=${encodeURIComponent(text)}`
  }

  useEffect(() => {
    if (id && selectedProject?._id) {
      fetchEvidenceDetails()
    }
  }, [id, selectedProject?._id])

  useEffect(() => {
    // Trigger print dialog after content loads
    if (evidenceData && !loading) {
      const timer = setTimeout(() => {
        window.print()
      }, 1000)

      // Listen for print dialog events
      const beforePrint = () => {
        console.log('Print dialog opened')
      }

      const afterPrint = () => {
        console.log('Print dialog closed')
        // Close the tab when print dialog is closed
        window.close()
      }

      window.addEventListener('beforeprint', beforePrint)
      window.addEventListener('afterprint', afterPrint)

      return () => {
        clearTimeout(timer)
        window.removeEventListener('beforeprint', beforePrint)
        window.removeEventListener('afterprint', afterPrint)
      }
    }
  }, [evidenceData, loading])

  const fetchEvidenceDetails = async () => {
    if (!id || !selectedProject?._id) return

    setLoading(true)
    setError(null)

    try {
      const data = await fetchEvidenceById(id as string, selectedProject._id)
      setEvidenceData(data)

      // Set basic evidence data - you may need to get refNo and name from URL params or API
      const refNo = (router.query.refNo as string) || '1.2.4'
      const name =
        (router.query.name as string) ||
        'Fill some of barriers required amount of water within the stations and around it according to the approved crowd management plans, layouts and passenger flows'

      setEvidenceBasic({
        id: id as string,
        refNo: refNo,
        name: name
      })
    } catch (err) {
      setError('Failed to fetch evidence details')
      console.error('Error fetching evidence details:', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <FallbackSpinner />
      </Box>
    )
  }

  if (error || !evidenceData || !evidenceBasic) {
    return (
      <Box sx={{ p: 5, textAlign: 'center' }}>
        <Typography variant='h6' color='error'>
          {error || 'Evidence not found'}
        </Typography>
      </Box>
    )
  }

  return (
    <Box sx={{ p: 4, backgroundColor: 'white', minHeight: '100vh' }}>
      {/* Print Styles */}
      <style>{`
        @media print {
          body {
            margin: 0;
            padding: 0;
            background: white !important;
            font-family: 'Arial', sans-serif;
          }
          .print-page {
            page-break-after: always;
            min-height: 90vh;
          }
          .no-break {
            page-break-inside: avoid;
          }
          @page {
            margin: 1.5cm;
            size: A4;
          }
          .no-print {
            display: none !important;
          }
          table {
            border-collapse: collapse;
            width: 100%;
          }
          td, th {
            border: 1px solid #333;
            padding: 8px;
            text-align: center;
            font-size: 12px;
          }
          .arabic-text {
            direction: rtl;
            text-align: right;
          }
        }
        @media screen {
          .print-preview {
            max-width: 210mm;
            margin: 0 auto;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
          }
        }
      `}</style>

      {/* Page 1 - Main Evidence Details */}
      <Box className='print-page'>
        {/* Header with SAR logo and title */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
          <Box sx={{ textAlign: 'right', direction: 'rtl' }}>
            <Typography variant='body1' sx={{ fontWeight: 'bold', fontSize: '16px', mb: 0.5 }}>
              الخطوط الحديدية السعودية
            </Typography>
            <Typography variant='body2' sx={{ fontSize: '14px' }}>
              Crowd Management Department
            </Typography>
          </Box>
          <Box>
            <img
              src='/images/auth/sar-logo.svg'
              alt='SAR Logo'
              style={{ width: '100px', height: 'auto', maxHeight: '50px' }}
            />
          </Box>
        </Box>

        {/* Center Title */}
        <Box sx={{ textAlign: 'center', mb: 3 }}>
          <Typography variant='h5' sx={{ fontWeight: 'bold', fontSize: '20px' }}>
            تفاصيل الشواهد
          </Typography>
        </Box>

        {/* Evidence details row with date, QR code, and reference */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
          {/* Left - Date */}
          <Box>
            <Typography variant='body2' sx={{ fontSize: '14px' }}>
              <strong>
                {evidenceData.evidenceDetails?.statusUpdatedAt
                  ? new Date(evidenceData.evidenceDetails.statusUpdatedAt)
                      .toLocaleDateString('en-GB')
                      .split('/')
                      .join('-')
                  : new Date().toLocaleDateString('en-GB').split('/').join('-')}
              </strong>{' '}
              Date
            </Typography>
          </Box>

          {/* Center - QR Code */}
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <img src={generateQRCode(evidenceBasic.refNo)} alt='QR Code' style={{ width: '100px', height: '100px' }} />
          </Box>

          {/* Right - Reference details */}
          <Box sx={{ textAlign: 'right', direction: 'rtl' }}>
            <Box sx={{ mb: 1 }}>
              <Typography variant='body2' sx={{ fontSize: '14px' }}>
                رقم البند
              </Typography>
              <Typography variant='body1' sx={{ fontWeight: 'bold', fontSize: '16px' }}>
                {evidenceBasic.refNo}
              </Typography>
            </Box>
            <Box sx={{ mb: 1 }}>
              <Typography variant='body2' sx={{ fontSize: '14px' }}>
                الحالة
              </Typography>
              <Box
                sx={{
                  backgroundColor: '#00778B',
                  color: 'white',
                  px: 2,
                  py: 0.5,
                  borderRadius: 1,
                  fontSize: '12px',
                  display: 'inline-block'
                }}
              >
                {getStatusText(evidenceData.evidenceDetails?.status || 0)}
              </Box>
            </Box>
            <Box>
              <Typography variant='body2' sx={{ fontSize: '14px' }}>
                رمز الاعتماد
              </Typography>
              <Typography variant='body1' sx={{ fontWeight: 'bold', fontSize: '16px' }}>
                {getStatusText(evidenceData.evidenceDetails?.status || 0).charAt(0)}
              </Typography>
            </Box>
          </Box>
        </Box>

        {/* Response Text Box - Only show if there's a response */}
        {evidenceData.reviewApplierDetails &&
          evidenceData.reviewApplierDetails.length > 0 &&
          evidenceData.reviewApplierDetails[0].reviewDetails.responseEn && (
            <Box
              sx={{
                backgroundColor: '#00778B',
                color: 'white',
                p: 3,
                borderRadius: 1,
                mb: 4,
                textAlign: 'center'
              }}
            >
              <Typography variant='body1' sx={{ fontWeight: 'bold', lineHeight: 1.6, fontSize: '14px' }}>
                {evidenceData.reviewApplierDetails[0].reviewDetails.responseEn}
              </Typography>
            </Box>
          )}

        {/* Main Table with SAR Review Data */}
        <Table sx={{ border: '2px solid #333', mt: 4 }}>
          <TableHead>
            <TableRow sx={{ backgroundColor: '#00778B' }}>
              <TableCell sx={{ color: 'white', fontWeight: 'bold', textAlign: 'center', fontSize: '12px' }}>
                الرقم التسلسلي
              </TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold', textAlign: 'center', fontSize: '12px' }}>
                المرجع
              </TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold', textAlign: 'center', fontSize: '12px' }}>
                المقدمة
              </TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold', textAlign: 'center', fontSize: '12px' }}>
                التعليق
              </TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold', textAlign: 'center', fontSize: '12px' }}>
                رقم النسخة
              </TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold', textAlign: 'center', fontSize: '12px' }}>
                الملعمة
              </TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold', textAlign: 'center', fontSize: '12px' }}>
                التاريخ
              </TableCell>
              <TableCell sx={{ color: 'white', fontWeight: 'bold', textAlign: 'center', fontSize: '12px' }}>
                الاستلام من
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {evidenceData.reviewResponderDetails?.[0]?.notes &&
            evidenceData.reviewResponderDetails[0].notes.length > 0 ? (
              evidenceData.reviewResponderDetails[0].notes.map((note, index) => (
                <TableRow key={note._id}>
                  <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}>{index + 1}</TableCell>
                  <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}>{note.refNo || '-'}</TableCell>
                  <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}>{note.responseAr || '-'}</TableCell>
                  <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}>{note.contentAr || '-'}</TableCell>
                  <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}>{note.revision || index + 1}</TableCell>
                  <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}>
                    {getStatusText(evidenceData.evidenceDetails?.status || 0)}
                  </TableCell>
                  <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}>
                    {note.updatedAt
                      ? new Date(note.updatedAt).toLocaleDateString('en-GB')
                      : new Date(note.createdAt).toLocaleDateString('en-GB')}
                  </TableCell>
                  <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}>
                    {note.createdBy?.nameAr || note.createdBy?.nameEn || '-'}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={8} sx={{ textAlign: 'center', padding: 3, fontSize: '14px', color: '#666' }}>
                  لا توجد تعليقات
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Box>

      {/* Page 2 - Additional Tables */}
      <Box>
        {/* Header for page 2 */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
          <Box sx={{ textAlign: 'right', direction: 'rtl' }}>
            <Typography variant='body1' sx={{ fontWeight: 'bold', fontSize: '16px', mb: 0.5 }}>
              الخطوط الحديدية السعودية
            </Typography>
            <Typography variant='body2' sx={{ fontSize: '14px' }}>
              Crowd Management Department
            </Typography>
          </Box>
          <Box>
            <img
              src='/images/auth/sar-logo.svg'
              alt='SAR Logo'
              style={{ width: '100px', height: 'auto', maxHeight: '50px' }}
            />
          </Box>
        </Box>

        {/* Student Sequence Table */}
        <Box sx={{ mb: 4 }}>
          <Box
            sx={{
              backgroundColor: '#00778B',
              color: 'white',
              p: 2,
              textAlign: 'center',
              fontWeight: 'bold',
              fontSize: '14px'
            }}
          >
            تسلسل الطالب
          </Box>
          <Table sx={{ border: '2px solid #333' }}>
            <TableHead sx={{ backgroundColor: '#f0f0f0' }}>
              <TableRow>
                <TableCell sx={{ textAlign: 'center', fontWeight: 'bold', fontSize: '12px' }}>تسلسل الطالب</TableCell>
                <TableCell sx={{ textAlign: 'center', fontWeight: 'bold', fontSize: '12px' }}>النسخة</TableCell>
                <TableCell sx={{ textAlign: 'center', fontWeight: 'bold', fontSize: '12px' }}>الحالة</TableCell>
                <TableCell sx={{ textAlign: 'center', fontWeight: 'bold', fontSize: '12px' }}>التاريخ</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {evidenceData.reviewApplierDetails && evidenceData.reviewApplierDetails.length > 0 ? (
                evidenceData.reviewApplierDetails.map((applier, index) => (
                  <TableRow key={applier.reviewDetails.id}>
                    <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}>{index + 1}</TableCell>
                    <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}>
                      {getStatusText(evidenceData.evidenceDetails?.status || 0).charAt(0)}
                    </TableCell>
                    <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}>
                      {applier.reviewDetails.createdAt
                        ? new Date(applier.reviewDetails.createdAt).toLocaleDateString('en-GB')
                        : '-'}
                    </TableCell>
                    <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}></TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} sx={{ textAlign: 'center', padding: 3, fontSize: '14px', color: '#666' }}>
                    لا توجد بيانات
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Box>

        {/* Reviewers Table */}
        <Box sx={{ mb: 4 }}>
          <Box
            sx={{
              backgroundColor: '#00778B',
              color: 'white',
              p: 2,
              textAlign: 'center',
              fontWeight: 'bold',
              fontSize: '14px'
            }}
          >
            Reviewers
          </Box>
          <Table sx={{ border: '2px solid #333' }}>
            <TableHead sx={{ backgroundColor: '#f0f0f0' }}>
              <TableRow>
                <TableCell sx={{ textAlign: 'center', fontWeight: 'bold', fontSize: '12px' }}>Reviewers</TableCell>
                <TableCell sx={{ textAlign: 'center', fontWeight: 'bold', fontSize: '12px' }}>النسخة</TableCell>
                <TableCell sx={{ textAlign: 'center', fontWeight: 'bold', fontSize: '12px' }}>الاسم</TableCell>
                <TableCell sx={{ textAlign: 'center', fontWeight: 'bold', fontSize: '12px' }}>التوقيعة</TableCell>
                <TableCell sx={{ textAlign: 'center', fontWeight: 'bold', fontSize: '12px' }}>التاريخ</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {evidenceData.reviewApplierDetails && evidenceData.reviewApplierDetails.length > 0 ? (
                evidenceData.reviewApplierDetails.map((applier, index) => (
                  <TableRow key={applier.reviewDetails.id}>
                    <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}>{index + 1}</TableCell>
                    <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}>
                      {getStatusText(evidenceData.evidenceDetails?.status || 0).charAt(0)}
                    </TableCell>
                    <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}>
                      {applier.reviewDetails.createdBy?.nameAr || applier.reviewDetails.createdBy?.nameEn || 'Unknown'}
                    </TableCell>
                    <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}>
                      {getStatusText(evidenceData.evidenceDetails?.status || 0).charAt(0)}
                    </TableCell>
                    <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}>
                      {applier.reviewDetails.createdAt
                        ? new Date(applier.reviewDetails.createdAt).toLocaleDateString('en-GB')
                        : '-'}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} sx={{ textAlign: 'center', padding: 3, fontSize: '14px', color: '#666' }}>
                    لا توجد مراجعين
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Box>

        {/* Approvals Table */}
        <Box>
          <Box
            sx={{
              backgroundColor: '#00778B',
              color: 'white',
              p: 2,
              textAlign: 'center',
              fontWeight: 'bold',
              fontSize: '14px'
            }}
          >
            الاعتمادات
          </Box>
          <Table sx={{ border: '2px solid #333' }}>
            <TableHead sx={{ backgroundColor: '#f0f0f0' }}>
              <TableRow>
                <TableCell sx={{ textAlign: 'center', fontWeight: 'bold', fontSize: '12px' }}>
                  الاعتماد من قبل
                </TableCell>
                <TableCell sx={{ textAlign: 'center', fontWeight: 'bold', fontSize: '12px' }}>النسخة</TableCell>
                <TableCell sx={{ textAlign: 'center', fontWeight: 'bold', fontSize: '12px' }}>الاسم</TableCell>
                <TableCell sx={{ textAlign: 'center', fontWeight: 'bold', fontSize: '12px' }}>الحالة</TableCell>
                <TableCell sx={{ textAlign: 'center', fontWeight: 'bold', fontSize: '12px' }}>التاريخ</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {evidenceData.evidenceDetails?.statusUpdatedBy ? (
                <TableRow>
                  <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}>1</TableCell>
                  <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}>
                    {getStatusText(evidenceData.evidenceDetails?.status || 0).charAt(0)}
                  </TableCell>
                  <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}>
                    {evidenceData.evidenceDetails.statusUpdatedBy.nameAr ||
                      evidenceData.evidenceDetails.statusUpdatedBy.nameEn}
                  </TableCell>
                  <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}>
                    {getStatusText(evidenceData.evidenceDetails?.status || 0).charAt(0)}
                  </TableCell>
                  <TableCell sx={{ textAlign: 'center', fontSize: '12px' }}>
                    {evidenceData.evidenceDetails.statusUpdatedAt
                      ? new Date(evidenceData.evidenceDetails.statusUpdatedAt).toLocaleDateString('en-GB')
                      : '-'}
                  </TableCell>
                </TableRow>
              ) : (
                <TableRow>
                  <TableCell colSpan={5} sx={{ textAlign: 'center', padding: 3, fontSize: '14px', color: '#666' }}>
                    لا توجد اعتمادات
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Box>
      </Box>
    </Box>
  )
}

// @ts-ignore - Next.js page component with getLayout
EvidencePrintPage.getLayout = (page: React.ReactElement) => <BlankLayout>{page}</BlankLayout>

EvidencePrintPage.acl = {
  subject: 'review-management',
  action: 'view-evidence'
}

export default EvidencePrintPage

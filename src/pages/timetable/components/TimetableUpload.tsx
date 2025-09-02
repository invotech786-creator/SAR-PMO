import { useState, useCallback, useEffect, useRef } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Paper,
  LinearProgress,
  Alert,
  IconButton,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Avatar,
  Chip,
  Divider
} from '@mui/material'
import { useDropzone } from 'react-dropzone'
import Icon from 'src/@core/components/icon'
import { useTranslation } from 'react-i18next'
import { useTimetableStore, useProjectStore } from 'src/store'
import { getInitials } from 'src/@core/utils/get-initials'

interface TimetableUploadProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
}

const TimetableUpload = ({ open, onClose, onSuccess }: TimetableUploadProps) => {
  const { t } = useTranslation()
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const { uploadTimetable, uploadLoading, timetableHistory, getTimetableHistory, historyLoading } = useTimetableStore()
  const { selectedProject } = useProjectStore()

  useEffect(() => {
    if (open && selectedProject?._id && !historyLoading) {
      const headers = { 'x-project-id': selectedProject._id }
      getTimetableHistory(headers)
    }
  }, [open, selectedProject?._id])

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (file) {
      setSelectedFile(file)
      setUploadError(null)
    }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.ms-project': ['.mpp'],
      'application/x-msproject': ['.mpp'],
      'application/mpp': ['.mpp'],
      'application/octet-stream': ['.mpp'],
      'application/dash-patch+xml': ['.mpp'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
      'text/csv': ['.csv'],
      'application/xml': ['.xml'],
      'text/xml': ['.xml'],
      'application/vnd.ms-project.mpx': ['.mpx'],
      'application/x-primavera': ['.xer']
    },
    maxFiles: 1,
    maxSize: 50 * 1024 * 1024, // 50MB
    onDropRejected: fileRejections => {
      const rejection = fileRejections[0]
      if (rejection.errors[0]?.code === 'file-too-large') {
        setUploadError('File size must be less than 50MB')
      } else if (rejection.errors[0]?.code === 'file-invalid-type') {
        setUploadError('Only MPP, MPX, XER, XML, CSV, XLSX, and XLS files are allowed')
      } else {
        setUploadError('Invalid file')
      }
    }
  })

  const handleUpload = async () => {
    if (!selectedFile) {
      setUploadError('Please select a file to upload')
      return
    }

    if (!selectedProject?._id) {
      setUploadError('No project selected. Please select a project first.')
      return
    }

    const headers = { 'x-project-id': selectedProject._id }

    try {
      // Simulate progress for user feedback
      setUploadProgress(10)

      const success = await uploadTimetable(selectedFile, headers)

      if (success) {
        setUploadProgress(100)
        // Refresh history after successful upload
        await getTimetableHistory(headers)
        setTimeout(() => {
          onSuccess()
          handleClose()
        }, 1000)
      } else {
        setUploadError('Upload failed. Please try again.')
        setUploadProgress(0)
      }
    } catch (error) {
      setUploadError('Upload failed. Please try again.')
      setUploadProgress(0)
    }
  }

  const handleClose = () => {
    if (!uploadLoading) {
      setSelectedFile(null)
      setUploadProgress(0)
      setUploadError(null)
      onClose()
    }
  }

  const handleRemoveFile = () => {
    setSelectedFile(null)
    setUploadError(null)
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      })
    } catch {
      return 'Invalid date'
    }
  }

  const getFileName = (url: string) => {
    try {
      const parts = url.split('/')
      return parts[parts.length - 1] || 'Unknown file'
    } catch {
      return 'Unknown file'
    }
  }

  const handleDownload = (url: string, filename: string) => {
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <Dialog open={open} onClose={handleClose} maxWidth='md' fullWidth disableEscapeKeyDown={uploadLoading}>
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Icon icon='tabler:upload' />
            {t('Import Timetable')}
          </Box>
          <IconButton onClick={handleClose} disabled={uploadLoading} sx={{ color: 'text.secondary' }}>
            <Icon icon='tabler:x' />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent>
        <Box>
          {/* Project Selection Info */}
          <Box sx={{ mb: 3, p: 2, borderRadius: 1 }}>
            <Typography variant='subtitle2' sx={{ mb: 1, fontWeight: 600 }}>
              {t('Importing for Project:')}
            </Typography>
            {selectedProject ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Icon icon='tabler:folder' color='primary' />
                <Typography variant='body2' sx={{ fontWeight: 500 }}>
                  {selectedProject.nameEn || selectedProject.nameAr || 'Unknown Project'}
                </Typography>
              </Box>
            ) : (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Icon icon='tabler:alert-triangle' color='warning' />
                <Typography variant='body2' color='warning.main' sx={{ fontWeight: 500 }}>
                  {t('No project selected - Please select a project first')}
                </Typography>
              </Box>
            )}
          </Box>

          <Box sx={{ mb: 2 }}>
            <Typography variant='body2' color='text.secondary'>
              {t(
                'Upload a project file to import your project timeline and tasks. Supported formats: MPP, MPX, XER, XML, CSV, XLSX, XLS.'
              )}
            </Typography>
          </Box>

          {!selectedFile && !uploadLoading && selectedProject && (
            <Paper
              {...getRootProps()}
              sx={{
                p: 4,
                textAlign: 'center',
                border: '2px dashed',
                borderColor: isDragActive ? 'primary.main' : 'grey.300',
                backgroundColor: isDragActive ? 'action.hover' : 'transparent',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                '&:hover': {
                  borderColor: 'primary.main',
                  backgroundColor: 'action.hover'
                }
              }}
            >
              <input {...getInputProps()} />
              <Box sx={{ mb: 2 }}>
                <Icon icon='tabler:cloud-upload' fontSize={48} color={isDragActive ? 'primary' : 'action'} />
              </Box>
              <Typography variant='h6' sx={{ mb: 1 }}>
                {isDragActive ? 'Drop your project file here' : 'Drop project file here or click to browse'}
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                Maximum file size: 50MB
              </Typography>
            </Paper>
          )}

          {!selectedProject && (
            <Paper
              sx={{
                p: 4,
                textAlign: 'center',
                backgroundColor: 'warning.50',
                border: '2px dashed',
                borderColor: 'warning.main'
              }}
            >
              <Icon icon='tabler:alert-triangle' fontSize={48} color='warning' />
              <Typography variant='h6' sx={{ mt: 2, mb: 1, color: 'warning.main' }}>
                No Project Selected
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                Please select a project from the project selector before importing a timetable
              </Typography>
            </Paper>
          )}

          {selectedFile && !uploadLoading && selectedProject && (
            <Paper sx={{ p: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Icon icon='tabler:file-type-excel' fontSize={32} color='success' />
                  <Box>
                    <Typography variant='subtitle2'>{selectedFile.name}</Typography>
                    <Typography variant='body2' color='text.secondary'>
                      {formatFileSize(selectedFile.size)}
                    </Typography>
                  </Box>
                </Box>
                <IconButton onClick={handleRemoveFile} size='small'>
                  <Icon icon='tabler:x' />
                </IconButton>
              </Box>
            </Paper>
          )}

          {uploadLoading && (
            <Box sx={{ mt: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Icon icon='tabler:upload' fontSize={20} style={{ marginRight: 8 }} />
                <Typography variant='body2'>{t('Uploading and processing file...')}</Typography>
              </Box>
              <LinearProgress variant='determinate' value={uploadProgress} sx={{ height: 8, borderRadius: 4 }} />
              <Typography variant='caption' color='text.secondary' sx={{ mt: 1 }}>
                {uploadProgress}% {t('complete')}
              </Typography>
            </Box>
          )}

          {uploadError && (
            <Alert severity='error' sx={{ mt: 2 }}>
              {uploadError}
            </Alert>
          )}

          <Box sx={{ mt: 3 }}>
            <Alert severity='info' icon={<Icon icon='tabler:info-circle' />}>
              <Typography variant='body2'>
                <strong>{t('Supported formats:')}</strong> MPP, MPX, XER, XML, CSV, XLSX, XLS {t('files')}
                <br />
                <strong>{t('Note:')}</strong> {t('Large files may take a few minutes to process')}
              </Typography>
            </Alert>
          </Box>
        </Box>

        {/* Import History Section */}
        <Divider sx={{ my: 3 }}>
          <Typography variant='body2' color='text.secondary' sx={{ px: 2 }}>
            {t('Import History')}
          </Typography>
        </Divider>

        <Box>
          {timetableHistory.length === 0 ? (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 200,
                textAlign: 'center'
              }}
            >
              <Icon icon='tabler:history' fontSize={48} color='action' />
              <Typography variant='body1' sx={{ mt: 2, mb: 1 }}>
                {t('No Import History')}
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                {t('No timetable files have been imported yet')}
              </Typography>
            </Box>
          ) : (
            <Box>
              <Typography variant='body2' color='text.secondary' sx={{ mb: 2 }}>
                {t('Previous timetable imports for this project')} ({timetableHistory.length} {t('files')})
              </Typography>

              <Paper sx={{ overflow: 'hidden' }}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>{t('File')}</TableCell>
                      <TableCell>{t('Time')}</TableCell>
                      <TableCell>{t('Added By')}</TableCell>
                      <TableCell align='center'>{t('Action')}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {timetableHistory.map(item => (
                      <TableRow key={item._id} hover>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                            <Icon icon='tabler:file-type-excel' fontSize={24} color='success' />
                            <Box>
                              <Typography variant='body2' sx={{ fontWeight: 500 }}>
                                {getFileName(item.importedFrom)}
                              </Typography>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Chip label='MPP' size='small' color='primary' variant='outlined' />
                              </Box>
                            </Box>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography variant='body2'>{formatDate(item.importedAt)}</Typography>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                            <Avatar
                              sx={{
                                width: 32,
                                height: 32,
                                backgroundColor: 'primary.main',
                                fontSize: '0.75rem'
                              }}
                            >
                              {getInitials(item.importedBy?.nameEn || item.importedBy?.nameAr || 'U')}
                            </Avatar>
                            <Typography variant='body2'>
                              {item.importedBy?.nameEn || item.importedBy?.nameAr || 'Unknown'}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell align='center'>
                          <Button
                            size='small'
                            startIcon={<Icon icon='tabler:download' />}
                            onClick={() => handleDownload(item.importedFrom, getFileName(item.importedFrom))}
                            variant='outlined'
                          >
                            {t('Download')}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Paper>
            </Box>
          )}
        </Box>
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose} disabled={uploadLoading}>
          {t('Cancel')}
        </Button>
        <Button
          variant='contained'
          onClick={handleUpload}
          disabled={!selectedFile || uploadLoading || !selectedProject}
          startIcon={
            uploadLoading ? <Icon icon='tabler:loader' className='animate-spin' /> : <Icon icon='tabler:upload' />
          }
        >
          {uploadLoading ? t('Uploading...') : t('Upload & Import')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default TimetableUpload

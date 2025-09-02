import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Paper,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Chip,
  Avatar,
  IconButton
} from '@mui/material'
import Icon from 'src/@core/components/icon'
import { useTranslation } from 'react-i18next'
import { useTimetableStore } from 'src/store'
import { getInitials } from 'src/@core/utils/get-initials'

interface TimetableHistoryProps {
  open: boolean
  onClose: () => void
}

const TimetableHistory = ({ open, onClose }: TimetableHistoryProps) => {
  const { t } = useTranslation()
  const { timetableHistory } = useTimetableStore()

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      const day = String(date.getDate()).padStart(2, '0')
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const year = date.getFullYear()
      let hours = date.getHours()
      const minutes = String(date.getMinutes()).padStart(2, '0')
      const ampm = hours >= 12 ? 'PM' : 'AM'
      hours = hours % 12
      hours = hours ? hours : 12
      const formattedHours = String(hours).padStart(2, '0')
      return `${day}-${month}-${year}, ${formattedHours}:${minutes} ${ampm}`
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
    <Dialog open={open} onClose={onClose} maxWidth='md' fullWidth>
      <DialogTitle sx={{ position: 'relative' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Icon icon='tabler:history' />
          {t('Timetable Import History')}
        </Box>
        <IconButton
          onClick={onClose}
          sx={{
            position: 'absolute',
            right: 8,
            top: 8,
            color: 'text.secondary'
          }}
        >
          <Icon icon='tabler:x' />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        {timetableHistory.length === 0 ? (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: 300,
              textAlign: 'center'
            }}
          >
            <Icon icon='tabler:history' fontSize={64} color='action' />
            <Typography variant='h6' sx={{ mt: 2, mb: 1 }}>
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
                              <Chip
                                label={item.fileType || 'MPP'}
                                size='small'
                                color='primary'
                                variant='outlined'
                              />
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
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>{t('Close')}</Button>
      </DialogActions>
    </Dialog>
  )
}

export default TimetableHistory

import React, { useState } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Typography,
  Box,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Tooltip,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Grid,
  LinearProgress
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { usePermission } from 'src/utils/permissions'
import {
  Folder as FolderIcon,
  InsertDriveFile as FileIcon,
  Download as DownloadIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  MoreVert as MoreIcon,
  Visibility as ViewIcon,
  ContentCopy as CopyIcon,
  History as HistoryIcon,
  Preview as PreviewIcon,
  Close as CloseIcon,
  CloudUpload as UploadIcon
} from '@mui/icons-material'
import { useFileSystemStore } from '../../../store/useFileSystemStore'
import { FileSystemItem, fileSystemService } from '../../../services/fileSystemService'
import ConfirmationModal from '../../../components/ConfirmationModal'
import DocumentHistoryModal from './DocumentHistoryModal'

interface FolderContentsTableProps {
  items: FileSystemItem[]
  onViewFolder: (folderId: string) => void
}

const FolderContentsTable: React.FC<FolderContentsTableProps> = ({ items, onViewFolder }) => {
  const { t, i18n } = useTranslation()
  const isRTL = i18n.dir() === 'rtl'
  const { canAccess, canCreate, canUpdate, canDelete, canViewHistory, hasPermission } = usePermission()
  const [editItem, setEditItem] = useState<FileSystemItem | null>(null)
  const [newName, setNewName] = useState('')
  const [newNameAr, setNewNameAr] = useState('')
  const [newNameEn, setNewNameEn] = useState('')
  const [newDocumentNumber, setNewDocumentNumber] = useState('')
  const [newNotes, setNewNotes] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)
  const [selectedItem, setSelectedItem] = useState<FileSystemItem | null>(null)
  const [previewModalOpen, setPreviewModalOpen] = useState(false)
  const [previewItem, setPreviewItem] = useState<FileSystemItem | null>(null)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [itemToDelete, setItemToDelete] = useState<FileSystemItem | null>(null)
  const [showHistoryModal, setShowHistoryModal] = useState(false)
  const [selectedItemForHistory, setSelectedItemForHistory] = useState<FileSystemItem | null>(null)

  const { deleteItem, renameItem, downloadFile, updateItem, replaceFile, loading, uploadProgress } = useFileSystemStore()

  // Permission checks for documents using exact backend permission names
  const canViewDocuments = canAccess('documents-management')
  const canCreateFolder = hasPermission('documents-management', 'create-folder')
  const canUploadFiles = hasPermission('documents-management', 'upload')
  const canUpdateDocuments = canUpdate('documents-management')
  const canDeleteDocuments = canDelete('documents-management')
  const canDownloadFiles = hasPermission('documents-management', 'download')
  const canViewDocumentsHistory = canViewHistory('documents-management')

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, item: FileSystemItem) => {
    setAnchorEl(event.currentTarget)
    setSelectedItem(item)
  }

  const handleMenuClose = () => {
    setAnchorEl(null)
    setSelectedItem(null)
  }

  const handleEdit = (item: FileSystemItem) => {
    setEditItem(item)
    setNewName(item.name)
    setNewNameAr(item.nameAr || '')
    setNewNameEn(item.nameEn || '')
    setNewDocumentNumber(item.documentNumber || '')
    setNewNotes(item.notes || '')
    setSelectedFile(null)
    handleMenuClose()
  }

  const handleSaveEdit = async () => {
    if (editItem && (newNameEn.trim() || newNameAr.trim())) {
      try {
        // If a new file is selected, replace the file content (which includes metadata update)
        if (selectedFile && editItem.type === 'file') {
          const formData = new FormData()
          formData.append('file', selectedFile)
          formData.append('nameEn', newNameEn.trim() || '')
          formData.append('nameAr', newNameAr.trim() || '')
          formData.append('documentNumber', newDocumentNumber.trim() || '')
          formData.append('notes', newNotes.trim() || '')
          
          await replaceFile(editItem._id, formData)
        } else {
          // If no new file, just update the metadata
          await updateItem(editItem._id, {
            name: newNameEn.trim() || newNameAr.trim() || editItem.name,
            nameAr: newNameAr.trim() || '',
            nameEn: newNameEn.trim() || '',
            documentNumber: newDocumentNumber.trim() || '',
            notes: newNotes.trim() || ''
          })
        }

        // Close modal and reset form
        setEditItem(null)
        setNewName('')
        setNewNameAr('')
        setNewNameEn('')
        setNewDocumentNumber('')
        setNewNotes('')
        setSelectedFile(null)
      } catch (error) {
        // Error is handled by the store
        console.error('Error saving edit:', error)
      }
    }
  }

  const handleDelete = async (item: FileSystemItem) => {
    setItemToDelete(item)
    setShowDeleteModal(true)
    handleMenuClose()
  }

  const handleDeleteConfirm = async () => {
    if (itemToDelete) {
      await deleteItem(itemToDelete._id)
      setShowDeleteModal(false)
      setItemToDelete(null)
    }
  }

  const handleDeleteCancel = () => {
    setShowDeleteModal(false)
    setItemToDelete(null)
  }

  const handleDownload = async (item: FileSystemItem) => {
    if (item.type === 'file') {
      await downloadFile(item._id)
    }
    handleMenuClose()
  }

  const handleCopyLink = async (item: FileSystemItem) => {
    if (item.type === 'file' && item.fileUrl) {
      try {
        await navigator.clipboard.writeText(item.fileUrl)
      } catch (error) {
        console.error('Failed to copy link:', error)
      }
    }
    handleMenuClose()
  }

  const handleViewHistory = (item: FileSystemItem) => {
    setSelectedItemForHistory(item)
    setShowHistoryModal(true)
    handleMenuClose()
  }

  const handlePreview = (item: FileSystemItem) => {

    if (item.type === 'file') {
      setPreviewItem(item)
      setPreviewModalOpen(true)
    } else {
    }
    handleMenuClose()
  }

  const handleClosePreview = () => {
    setPreviewModalOpen(false)
    setPreviewItem(null)
  }

  // Input validation handlers to prevent wrong language characters
  const handleEnglishInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    // Only allow English characters, spaces, and common punctuation
    const englishRegex = /^[a-zA-Z\s\-'()&.]*$/

    if (englishRegex.test(value) || value === '') {
      setNewNameEn(value)
    }
  }

  const handleArabicInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    // Only allow Arabic characters and spaces
    const arabicRegex = /^[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\s]*$/

    if (arabicRegex.test(value) || value === '') {
      setNewNameAr(value)
    }
  }

  // File drag and drop handlers
  const handleFileSelect = (files: FileList | null) => {
    if (files && files[0]) {
      setSelectedFile(files[0])
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    const files = e.dataTransfer.files
    handleFileSelect(files)
  }

  const removeFile = () => {
    setSelectedFile(null)
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return `0 ${t('Bytes')}`
    const k = 1024
    const sizes = [t('Bytes'), t('KB'), t('MB'), t('GB')]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const getUploadFileIcon = (file: File) => {
    const extension = file.name.split('.').pop()?.toLowerCase()

    switch (extension) {
      case 'pdf':
        return '📄'
      case 'doc':
      case 'docx':
        return '📝'
      case 'xls':
      case 'xlsx':
        return '📊'
      case 'ppt':
      case 'pptx':
        return '📈'
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
        return '🖼️'
      case 'mp4':
      case 'avi':
      case 'mov':
        return '🎥'
      case 'mp3':
      case 'wav':
        return '🎵'
      default:
        return '📁'
    }
  }

  const formatDate = (dateString: string) => {
    const locale = i18n.language === 'ar' ? 'ar-SA' : 'en-US'
    return new Date(dateString).toLocaleDateString(locale, {
      calendar: 'gregory',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getFileFormat = (item: FileSystemItem) => {
    if (item.type === 'folder') return t('Folder')

    const extension = item.name.split('.').pop()?.toLowerCase()
    switch (extension) {
      case 'pdf':
        return 'PDF'
      case 'doc':
      case 'docx':
        return t('Word')
      case 'xls':
      case 'xlsx':
        return t('Excel')
      case 'ppt':
      case 'pptx':
        return t('PowerPoint')
      case 'jpg':
      case 'jpeg':
        return 'JPG'
      case 'png':
        return 'PNG'
      case 'gif':
        return 'GIF'
      case 'mp4':
        return 'MP4'
      case 'mp3':
        return 'MP3'
      default:
        return extension?.toUpperCase() || t('File')
    }
  }

  const getFileIcon = (item: FileSystemItem) => {
    if (item.type === 'folder') return <FolderIcon color='primary' />

    const extension = item.name.split('.').pop()?.toLowerCase()
    switch (extension) {
      case 'pdf':
        return <FileIcon color='error' />
      case 'doc':
      case 'docx':
        return <FileIcon color='info' />
      case 'xls':
      case 'xlsx':
        return <FileIcon color='success' />
      case 'ppt':
      case 'pptx':
        return <FileIcon color='warning' />
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
        return <FileIcon color='secondary' />
      default:
        return <FileIcon />
    }
  }

  return (
    <>
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>{t('Document')}</TableCell>
              <TableCell>{t('Document Number')}</TableCell>
              <TableCell>{t('Notes')}</TableCell>
              <TableCell>{t('Created At')}</TableCell>
              <TableCell>{t('Created By')}</TableCell>
              <TableCell align='center'>{t('Actions')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items
              .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
              .map(item => (
                <TableRow key={`${item._id}-${i18n.language}`} hover>
                  <TableCell>
                    <Box display='flex' alignItems='flex-start'>
                      {getFileIcon(item)}
                      <Box sx={{ ml: 1, flex: 1 }}>
                        <Typography
                          key={`${item._id}-${i18n.language}`}
                          variant='body2'
                          fontWeight='medium'
                          sx={{
                            unicodeBidi: 'embed'
                          }}
                        >
                          {i18n.language === 'ar'
                            ? (item.nameAr || item.nameEn || item.name)
                            : (item.nameEn || item.nameAr || item.name)
                          }
                        </Typography>
                        {item.type === 'file' && (
                          <Typography variant='caption' color='text.secondary' display='block'>
                            {t('Format')}: {getFileFormat(item)} • {t('Size')}: {formatFileSize(item.size || 0)}
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant='body2'>{item.documentNumber || '-'}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant='body2' sx={{ maxWidth: 200 }}>
                      {item.notes || '-'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant='body2'>{formatDate(item.createdAt)}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant='body2'>
                      {i18n.language === 'ar'
                        ? (item.createdBy.nameAr || item.createdBy.nameEn || item.createdBy.name)
                        : (item.createdBy.nameEn || item.createdBy.nameAr || item.createdBy.name)
                      }
                    </Typography>
                  </TableCell>
                  <TableCell align='center'>
                    <Box display='flex' alignItems='center' justifyContent='center' gap={1}>
                      {/* View Folder Icon - Only for folders */}
                      {item.type === 'folder' && (
                        <Tooltip title={t('View Folder')}>
                          <IconButton size='small' color='primary' onClick={() => onViewFolder(item._id)}>
                            <ViewIcon fontSize='small' />
                          </IconButton>
                        </Tooltip>
                      )}

                      {/* Preview Icon - Only for files */}
                      {item.type === 'file' && (
                        <Tooltip title={t('Preview file')}>
                          <IconButton size='small' color='primary' onClick={() => handlePreview(item)}>
                            <PreviewIcon fontSize='small' />
                          </IconButton>
                        </Tooltip>
                      )}

                      {/* Copy Link Icon - Only for files */}
                      {item.type === 'file' && (
                        <Tooltip title={t('Copy file link')}>
                          <IconButton size='small' color='primary' onClick={() => handleCopyLink(item)}>
                            <CopyIcon fontSize='small' />
                          </IconButton>
                        </Tooltip>
                      )}

                      {/* Download Icon - Only for files */}
                      {item.type === 'file' && canDownloadFiles && (
                        <Tooltip title={t('Download file')}>
                          <IconButton size='small' color='primary' onClick={() => handleDownload(item)}>
                            <DownloadIcon fontSize='small' />
                          </IconButton>
                        </Tooltip>
                      )}

                      {/* Edit Icon */}
                      {canUpdateDocuments && (
                        <Tooltip title={t('Edit')}>
                          <IconButton size='small' color='primary' onClick={() => handleEdit(item)}>
                            <EditIcon fontSize='small' />
                          </IconButton>
                        </Tooltip>
                      )}

                      {/* More Actions Menu */}
                      {(canViewDocumentsHistory || canDeleteDocuments) && (
                        <Tooltip title={t('More actions')}>
                          <IconButton size='small' onClick={e => handleMenuOpen(e, item)}>
                            <MoreIcon />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Action Menu */}
      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
        {canViewDocumentsHistory && (
          <MenuItem onClick={() => handleViewHistory(selectedItem!)}>
            <ListItemIcon>
              <HistoryIcon fontSize='small' />
            </ListItemIcon>
            <ListItemText>{t('History')}</ListItemText>
          </MenuItem>
        )}

        {canDeleteDocuments && (
          <MenuItem onClick={() => handleDelete(selectedItem!)} sx={{ color: 'error.main' }}>
            <ListItemIcon>
              <DeleteIcon fontSize='small' color='error' />
            </ListItemIcon>
            <ListItemText>{t('Delete')}</ListItemText>
          </MenuItem>
        )}
      </Menu>

      {/* Edit Dialog */}
      <Dialog open={Boolean(editItem)} onClose={() => setEditItem(null)} maxWidth='md' fullWidth dir={isRTL ? 'rtl' : 'ltr'}>
        <DialogTitle>
          <Box display='flex' justifyContent='space-between' alignItems='center'>
            <Typography variant='h6'>{t('Edit Item')}</Typography>
            <IconButton onClick={() => {
              setEditItem(null)
              setSelectedFile(null)
              setNewNameAr('')
              setNewNameEn('')
              setNewDocumentNumber('')
              setNewNotes('')
            }} size='small'>
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            {/* Document Information */}
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label={t('Document Name (English)')}
                value={newNameEn}
                onChange={handleEnglishInput}
                placeholder={t('Enter document name in English...')}
                inputProps={{ dir: 'ltr' }}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label={t('Document Name (Arabic)')}
                value={newNameAr}
                onChange={handleArabicInput}
                placeholder={t('Enter document name in Arabic...')}
                dir='rtl'
                inputProps={{ dir: 'rtl' }}
              />
            </Grid>

            {editItem?.type === 'file' && (
              <>
                {/* Document Number and Notes */}
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label={t('Document Number')}
                    value={newDocumentNumber}
                    onChange={e => setNewDocumentNumber(e.target.value)}
                    placeholder={t('Enter document number for ordering...')}
                    helperText={t('Used for ordering documents')}
                    multiline
                    rows={2}
                    sx={{
                      '& .MuiInputBase-root': {
                        height: 'auto'
                      }
                    }}
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label={t('Notes')}
                    value={newNotes}
                    onChange={e => setNewNotes(e.target.value)}
                    placeholder={t('Enter any additional notes...')}
                    multiline
                    rows={2}
                    sx={{
                      '& .MuiInputBase-root': {
                        height: 'auto'
                      }
                    }}
                  />
                </Grid>

                {/* File Upload Area */}
                <Grid item xs={12}>
                  <Typography variant='body2' color='text.secondary' sx={{ mb: 2 }}>
                    {t('Replace File (Optional)')}
                  </Typography>
                  <Box
                    sx={{
                      border: '2px dashed',
                      borderColor: isDragOver ? 'primary.main' : 'grey.300',
                      borderRadius: 2,
                      p: 3,
                      textAlign: 'center',
                      cursor: 'pointer',
                      backgroundColor: isDragOver ? 'action.hover' : 'background.paper',
                      transition: 'all 0.2s ease',
                      mb: 2
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                  >
                    <input
                      ref={fileInputRef}
                      type='file'
                      style={{ display: 'none' }}
                      onChange={e => handleFileSelect(e.target.files)}
                    />

                    <UploadIcon sx={{ fontSize: 48, color: 'grey.400', mb: 2 }} />
                    <Typography variant='h6' gutterBottom>
                      {t('Drop files here or click to select')}
                    </Typography>
                    <Typography variant='body2' color='text.secondary'>
                      {t('Select a file to replace the current one')}
                    </Typography>
                  </Box>
                </Grid>

                {/* Selected File */}
                {selectedFile && (
                  <Grid item xs={12}>
                    <Typography variant='h6' gutterBottom>
                      {t('Selected File')}
                    </Typography>
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        p: 1,
                        mb: 1,
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 1,
                        backgroundColor: 'background.paper'
                      }}
                    >
                      <Box display='flex' alignItems='center'>
                        <Typography sx={{ mr: 1 }}>{getUploadFileIcon(selectedFile)}</Typography>
                        <Box>
                          <Typography variant='body2' noWrap sx={{ maxWidth: 200 }}>
                            {selectedFile.name}
                          </Typography>
                          <Typography variant='caption' color='text.secondary'>
                            {formatFileSize(selectedFile.size)}
                          </Typography>
                        </Box>
                      </Box>
                      <IconButton size='small' onClick={removeFile} color='error'>
                        <DeleteIcon />
                      </IconButton>
                    </Box>
                  </Grid>
                )}

                {/* Upload Progress */}
                {loading && uploadProgress > 0 && (
                  <Grid item xs={12}>
                    <Typography variant='body2' gutterBottom>
                      {t('Updating... {{progress}}%', { progress: uploadProgress })}
                    </Typography>
                    <LinearProgress variant='determinate' value={uploadProgress} sx={{ height: 8, borderRadius: 4 }} />
                  </Grid>
                )}
              </>
            )}
          </Grid>
        </DialogContent>
        <DialogActions sx={{ direction: isRTL ? 'rtl' : 'ltr' }}>
          <Button 
            onClick={() => {
              setEditItem(null)
              setSelectedFile(null)
              setNewNameAr('')
              setNewNameEn('')
              setNewDocumentNumber('')
              setNewNotes('')
            }}
            disabled={loading}
          >
            {t('Cancel')}
          </Button>
          <Button
            onClick={handleSaveEdit}
            variant='contained'
            disabled={(!newNameEn.trim() && !newNameAr.trim()) || loading}
            startIcon={loading ? undefined : <EditIcon />}
          >
            {loading ? t('Updating...') : t('Update')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Preview Modal */}
      <Dialog
        open={previewModalOpen}
        onClose={handleClosePreview}
        maxWidth='lg'
        fullWidth
        PaperProps={{
          sx: { height: '90vh', maxHeight: '90vh' }
        }}
      >
        <DialogTitle>
          <Box display='flex' alignItems='center' justifyContent='space-between'>
            <Typography variant='h6'>
              {previewItem 
                ? (i18n.language === 'ar'
                    ? (previewItem.nameAr || previewItem.nameEn || previewItem.name)
                    : (previewItem.nameEn || previewItem.nameAr || previewItem.name)
                  )
                : t('File Preview')
              }
            </Typography>
            <IconButton onClick={handleClosePreview} size='small'>
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ p: 0, display: 'flex', flexDirection: 'column', height: '100%' }}>
          {previewItem && (
            <Box
              sx={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                bgcolor: 'grey.50',
                p: 2,
                position: 'relative'
              }}
            >

              <iframe
                src={fileSystemService.getPreviewUrl(previewItem._id)}
                width='100%'
                height='100%'
                style={{ border: 'none', borderRadius: '4px' }}
                title={`Preview of ${previewItem.name}`}
                sandbox='allow-same-origin allow-scripts'
                onError={(e) => {
                  console.error('Error loading preview iframe:', e)
                }}
                onLoad={() => {
                }}
              />
              <Box
                sx={{
                  position: 'absolute',
                  bottom: 16,
                  right: 16,
                  bgcolor: 'background.paper',
                  borderRadius: 1,
                  p: 1,
                  boxShadow: 1,
                  opacity: 0.8
                }}
              >
                <Typography variant='caption' color='text.secondary'>
                  {getFileFormat(previewItem)} • {formatFileSize(previewItem.size || 0)}
                </Typography>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClosePreview}>{t('Close')}</Button>
          <Button
            variant='contained'
            onClick={() => window.open(previewItem?.fileUrl, '_blank')}
            disabled={!previewItem?.fileUrl}
          >
            {t('Open in New Tab')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Modal */}
      {itemToDelete && (
        <ConfirmationModal
          open={showDeleteModal}
          toggle={handleDeleteCancel}
          mode={t('Delete Document')}
          description={t('Are you sure you want to delete "{{itemName}}"? This action cannot be undone.', {
            itemName: i18n.language === 'ar'
              ? (itemToDelete.nameAr || itemToDelete.nameEn || itemToDelete.name)
              : (itemToDelete.nameEn || itemToDelete.nameAr || itemToDelete.name)
          })}
          onClick={handleDeleteConfirm}
          btnName={t('Delete')}
        />
      )}

      {/* Document History Modal */}
      {selectedItemForHistory && (
        <DocumentHistoryModal
          open={showHistoryModal}
          toggle={() => {
            setShowHistoryModal(false)
            setSelectedItemForHistory(null)
          }}
          documentId={selectedItemForHistory._id}
          documentName={i18n.language === 'ar'
            ? (selectedItemForHistory.nameAr || selectedItemForHistory.nameEn || selectedItemForHistory.name)
            : (selectedItemForHistory.nameEn || selectedItemForHistory.nameAr || selectedItemForHistory.name)
          }
        />
      )}
    </>
  )
}

export default FolderContentsTable

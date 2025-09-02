import React, { useState, useEffect } from 'react'
import {
  Grid,
  Card,
  CardContent,
  Button,
  Box,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton
} from '@mui/material'
import { Add as AddIcon, Close as CloseIcon } from '@mui/icons-material'
import { useTranslation } from 'react-i18next'
import { usePermission } from 'src/utils/permissions'
import FallbackSpinner from 'src/@core/components/spinner'
import FileSystemTree from './components/FileSystemTree'
import { useFileSystemStore } from '../../store/useFileSystemStore'
import useProjectStore from '../../store/useProjectStore'

const Documents = () => {
  const { t, i18n } = useTranslation()
  const isRTL = i18n.dir() === 'rtl'
  const { canAccess, canCreate, canUpdate, canDelete, canViewHistory, hasPermission } = usePermission()
  const [showCreateFolderModal, setShowCreateFolderModal] = useState(false)
  const [folderNameEn, setFolderNameEn] = useState('')
  const [folderNameAr, setFolderNameAr] = useState('')

  const { createFolder, loading } = useFileSystemStore()
  const { selectedProject } = useProjectStore()

  // Check permissions for documents using exact backend permission names
  const canViewDocuments = canAccess('documents-management')
  const canCreateFolder = hasPermission('documents-management', 'create-folder')
  const canUploadFiles = hasPermission('documents-management', 'upload')
  const canUpdateDocuments = canUpdate('documents-management')
  const canDeleteDocuments = canDelete('documents-management')
  const canDownloadFiles = hasPermission('documents-management', 'download')
  const canViewDocumentsHistory = canViewHistory('documents-management')

  const handleCreateFolder = async () => {
    if (!canCreateFolder || !folderNameEn.trim() || !folderNameAr.trim()) return

    try {
      await createFolder('', folderNameAr.trim(), folderNameEn.trim())
      setFolderNameEn('')
      setFolderNameAr('')
      setShowCreateFolderModal(false)
    } catch (error) {
      // Error is handled by the store
    }
  }

  // Input validation handlers to prevent wrong language characters
  const handleEnglishInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    // Only allow English characters, spaces, and common punctuation
    const englishRegex = /^[a-zA-Z\s\-'()&.]*$/

    if (englishRegex.test(value) || value === '') {
      setFolderNameEn(value)
    }
  }

  const handleArabicInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    // Only allow Arabic characters and spaces
    const arabicRegex = /^[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\s]*$/

    if (arabicRegex.test(value) || value === '') {
      setFolderNameAr(value)
    }
  }

  const handleCloseModal = () => {
    setShowCreateFolderModal(false)
    setFolderNameEn('')
    setFolderNameAr('')
  }

  // Check if user has permission to view documents
  if (!canViewDocuments) {
    return (
      <Box sx={{ p: 5, textAlign: 'center' }}>
        <Typography variant='h6' color='text.secondary'>
          {t('Access denied - Insufficient permissions')}
        </Typography>
      </Box>
    )
  }

  if (loading) {
    return <FallbackSpinner />
  }

  return (
    <Grid container spacing={6}>
      {/* Header with Create Folder Button */}
      <Grid item xs={12}>
        <Box display='flex' justifyContent='space-between' alignItems='center' sx={{ mb: 2 }}>
          <Typography variant='h5' component='h1'>
            {t('Documents')}
          </Typography>
          {canCreateFolder && (
            <Button variant='contained' startIcon={<AddIcon />} onClick={() => setShowCreateFolderModal(true)}>
              {t('Create Folder')}
            </Button>
          )}
        </Box>
      </Grid>

      {/* File System Tree */}
      <Grid item xs={12}>
        <Card>
          <CardContent>
            <FileSystemTree />
          </CardContent>
        </Card>
      </Grid>

      {/* Create Folder Modal */}
      <Dialog
        open={showCreateFolderModal}
        onClose={handleCloseModal}
        maxWidth='sm'
        fullWidth
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant='h6' component='span'>
              {t('Create New Folder')}
            </Typography>
            <IconButton onClick={handleCloseModal} sx={{ color: 'text.secondary' }}>
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <TextField
              autoFocus
              margin='dense'
              label={t('Folder Name (English)')}
              fullWidth
              value={folderNameEn}
              onChange={handleEnglishInput}
              placeholder={t('Enter folder name in English...')}
              sx={{ mb: 2 }}
              inputProps={{ dir: 'ltr' }}
            />
            <TextField
              margin='dense'
              label={t('Folder Name (Arabic)')}
              fullWidth
              value={folderNameAr}
              onChange={handleArabicInput}
              placeholder={t('Enter folder name in Arabic...')}
              inputProps={{ dir: 'rtl' }}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ direction: isRTL ? 'rtl' : 'ltr' }}>
          <Button onClick={handleCloseModal}>{t('Cancel')}</Button>
          <Button
            onClick={handleCreateFolder}
            variant='contained'
            disabled={!folderNameEn.trim() || !folderNameAr.trim() || loading}
          >
            {loading ? t('Creating...') : t('Create Folder')}
          </Button>
        </DialogActions>
      </Dialog>
    </Grid>
  )
}

Documents.acl = {
  subject: 'documents-management',
  action: 'view'
}

export default Documents

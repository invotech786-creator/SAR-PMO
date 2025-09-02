import React, { useEffect, useState, useCallback, useRef } from 'react'
import { styled } from '@mui/material/styles'
import {
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  TextField,
  Tooltip,
  Typography
} from '@mui/material'
import { useTranslation } from 'react-i18next'
import { usePermission } from 'src/utils/permissions'
import FallbackSpinner from '../../../@core/components/spinner'
import {
  AddBox as AddBoxIcon,
  ArrowBack as BackIcon,
  ArrowForward as ForwardIcon,
  Article as ArticleIcon,
  Close as CloseIcon,
  CloudUpload as UploadIcon,
  CreateNewFolder as CreateFolderIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  Image as ImageIcon,
  IndeterminateCheckBox as IndeterminateCheckBoxIcon,
  InsertDriveFile as FileIcon,
  PictureAsPdf as PictureAsPdfIcon,
  VideoCameraBack as VideoCameraBackIcon,
  Visibility as ViewIcon
} from '@mui/icons-material'
import { TreeItem, TreeView } from '@mui/x-tree-view'
import Icon from '../../../@core/components/icon'
import DefaultPalette from '../../../@core/theme/palette'
import { useFileSystemStore } from '../../../store/useFileSystemStore'
import useProjectStore from '../../../store/useProjectStore'
import { fileSystemService } from '../../../services/fileSystemService'
import FileUploadModal from '../../../components/FileUploadModal'
import FolderContentsTable from './FolderContentsTable'
import ConfirmationModal from '../../../components/ConfirmationModal'

interface FileSystemItem {
  _id: string
  name: string
  nameAr?: string
  nameEn?: string
  documentNumber?: string
  notes?: string
  type: 'file' | 'folder'
  parentId?: string
  path: string
  mimeType?: string
  size?: number
  originalName?: string
  fileUrl?: string
  children?: FileSystemItem[]
  createdBy: {
    _id: string
    nameEn: string
    username: string
  }
  projectId: string
  isPublic: boolean
  createdAt: string
  updatedAt: string
}

interface FileSystemTreeProps {
  onViewFolder?: (folderId: string) => void
}

const StyledTreeItem = styled(TreeItem)(({ theme }) => ({
  position: 'relative',

  // Root level items styling
  '& .MuiTreeItem-content': {
    position: 'relative',
    padding: theme.spacing(0.5),
    borderRadius: theme.spacing(0.7),
    marginBottom: theme.spacing(0.5),
    marginTop: theme.spacing(0.5),

    '&:hover': {
      backgroundColor: 'transparent !important'
    },

    '&.Mui-selected': {
      backgroundColor: 'transparent !important'
    },

    '&.Mui-selected:hover': {
      backgroundColor: 'transparent !important'
    },

    '&.Mui-focused': {
      backgroundColor: 'transparent !important'
    },

    '&.Mui-focused:hover': {
      backgroundColor: 'transparent !important'
    },

    '&.Mui-selected.Mui-focused': {
      backgroundColor: 'transparent !important'
    },

    '&.Mui-selected.Mui-focused:hover': {
      backgroundColor: 'transparent !important'
    }

    // Horizontal line for non-last items
    // '&:not(:last-child)::after': {
    //   content: '""',
    //   position: 'absolute',
    //   left: 12,
    //   top: '50%',
    //   transform: 'translateY(-50%)',
    //   width: 14,
    //   height: 2,
    //   backgroundColor: theme.palette.grey[400],
    //   zIndex: 0
    // }
  },

  // Nested groups with vertical lines
  '& .MuiTreeItem-group': {
    marginLeft: 0,
    paddingLeft: 24,
    position: 'relative',

    // Vertical line for the group
    '&::before': {
      content: '""',
      position: 'absolute',
      left: 34,
      top: 0,
      bottom: 0,
      width: 2,
      backgroundColor: theme.palette.grey[400]
    }
  },

  // Horizontal lines for each child item (except the last one) - always visible
  '& .MuiTreeItem-group .MuiTreeItem-content:not(:last-child)::after': {
    content: '""',
    position: 'absolute',
    left: 12,
    top: '50%',
    transform: 'translateY(-50%)',
    width: 14,
    height: 2,
    backgroundColor: theme.palette.grey[400],
    zIndex: 0
  },

  // Alternative selector to ensure horizontal lines always appear
  '& .MuiTreeItem-group .MuiTreeItem-root:not(:last-child) .MuiTreeItem-content::after': {
    content: '""',
    position: 'absolute',
    left: 12,
    top: '50%',
    transform: 'translateY(-50%)',
    width: 14,
    height: 2,
    backgroundColor: theme.palette.grey[400],
    zIndex: 0
  },

  // Terminate vertical line at the last child - Level 1
  '& .MuiTreeItem-group > .MuiTreeItem-root:last-child::after': {
    content: '""',
    position: 'absolute',
    left: 12,
    top: '50%',
    bottom: -1,
    width: 2,
    backgroundColor: theme.palette.background.paper,
    zIndex: 1
  },

  // Ensure nested groups also have proper spacing and lines
  '& .MuiTreeItem-group .MuiTreeItem-group': {
    marginLeft: 0,
    paddingLeft: 24,

    '&::before': {
      left: 35,
      top: 0,
      bottom: 0,
      width: 2,
      backgroundColor: theme.palette.grey[400]
    }
  },

  // Horizontal lines for deeply nested items (except the last one)
  '& .MuiTreeItem-group .MuiTreeItem-group .MuiTreeItem-content:not(:last-child)::after': {
    left: 12,
    height: 2,
    backgroundColor: theme.palette.grey[400],
    zIndex: 0
  },

  // Alternative selector for deeply nested horizontal lines
  '& .MuiTreeItem-group .MuiTreeItem-group .MuiTreeItem-root:not(:last-child) .MuiTreeItem-content::after': {
    left: 12,
    height: 2,
    backgroundColor: theme.palette.grey[400],
    zIndex: 0
  },

  // Terminate vertical line at the last child - Level 2
  '& .MuiTreeItem-group .MuiTreeItem-group > .MuiTreeItem-root:last-child::after': {
    content: '""',
    position: 'absolute',
    left: 35,
    top: '50%',
    bottom: -1,
    width: 2,
    backgroundColor: theme.palette.background.paper,
    zIndex: 1
  },

  // Terminate vertical line at the last child - Level 3
  '& .MuiTreeItem-group .MuiTreeItem-group .MuiTreeItem-group > .MuiTreeItem-root:last-child::after': {
    content: '""',
    position: 'absolute',
    left: 59,
    top: '50%',
    bottom: -1,
    width: 2,
    backgroundColor: theme.palette.background.paper,
    zIndex: 1
  },

  '& .MuiTreeItem-label': {
    fontWeight: 500
  }
}))

interface CustomTreeItemProps {
  item: FileSystemItem
  expanded: string[]
  folderChildren: Record<string, FileSystemItem[]>
  onToggle: (event: React.SyntheticEvent, nodeIds: string[]) => void
  onViewFolder: (folderId: string) => void
  onCreateChildFolder: (parentFolder: FileSystemItem) => void
  onUploadClick: (folder: FileSystemItem) => void
  onEditFolder: (folder: FileSystemItem) => void
  onDeleteFolder: (folder: FileSystemItem) => void
  isRootLevel?: boolean
  canCreateFolder?: boolean
  canUploadFiles?: boolean
  canUpdateDocuments?: boolean
  canDeleteDocuments?: boolean
}

const CustomTreeItem: React.FC<CustomTreeItemProps> = ({
  item,
  expanded,
  folderChildren,
  onToggle,
  onViewFolder,
  onCreateChildFolder,
  onUploadClick,
  onEditFolder,
  onDeleteFolder,
  isRootLevel = false,
  canCreateFolder = true,
  canUploadFiles = true,
  canUpdateDocuments = true,
  canDeleteDocuments = true
}) => {
  const { t, i18n } = useTranslation()
  const isRTL = i18n.dir() === 'rtl'
  const isExpanded = expanded.includes(item._id)
  const children = item.children || []

  // Check if this folder has files (not just subfolders)
  const hasFiles = children.some(child => child.type === 'file')

  const getFileIcon = (item: FileSystemItem) => {
    if (item.type === 'folder') {
      return isExpanded ? <Icon icon='tabler:folder-open' color='white' /> : <Icon icon='tabler:folder' color='white' />
    }

    const extension = item.name.split('.').pop()?.toLowerCase()
    switch (extension) {
      case 'pdf':
        return <PictureAsPdfIcon />
      case 'doc':
      case 'docx':
        return <ArticleIcon />
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
        return <ImageIcon />
      case 'mp4':
      case 'avi':
      case 'mov':
        return <VideoCameraBackIcon />
      default:
        return <FileIcon />
    }
  }

  return (
    <StyledTreeItem
      key={item._id}
      nodeId={item._id}
      label={
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            // justifyContent: 'space-between',
            p: 0.5,
            cursor: item.type === 'folder' ? 'pointer' : 'default',
            '&:hover .action-buttons': {
              opacity: 1
            }
          }}
          onClick={e => {
            if (item.type === 'folder') {
              e.stopPropagation()
              const newExpanded = isExpanded ? expanded.filter(id => id !== item._id) : [...expanded, item._id]
              onToggle(e, newExpanded)
            }
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Box
              sx={{
                backgroundColor: item.type === 'folder' ? 'primary.main' : 'grey.100',
                borderRadius: '6px',
                padding: '4px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: '24px',
                minHeight: '24px',
                boxShadow: item.type === 'folder' ? '0 2px 4px rgba(0,0,0,0.1)' : 'none',
                border: item.type === 'folder' ? '1px solid rgba(255,255,255,0.2)' : '1px solid rgba(0,0,0,0.1)',
                transition: 'all 0.2s ease',
                '&:hover': {
                  transform: item.type === 'folder' ? 'scale(1.05)' : 'none',
                  boxShadow: item.type === 'folder' ? '0 4px 8px rgba(0,0,0,0.15)' : 'none'
                }
              }}
            >
              {getFileIcon(item)}
            </Box>
            <Typography
              variant='body2'
              sx={{
                ml: 1,
                direction: i18n.language === 'ar' ? 'rtl' : 'ltr',
                textAlign: i18n.language === 'ar' ? 'right' : 'left',
                unicodeBidi: 'embed'
              }}
            >
              {i18n.language === 'ar'
                ? item.nameAr || item.nameEn || item.name
                : item.nameEn || item.nameAr || item.name}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            {/* Action Icons - Only visible on hover */}
            <Box
              className='action-buttons'
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
                opacity: 0,
                transition: 'opacity 0.2s ease'
              }}
            >
              {/* View Files icon for all folders that have files */}
              {hasFiles && (
                <Tooltip title={t('View Files')}>
                  <IconButton
                    size='small'
                    color='primary'
                    onClick={e => {
                      e.stopPropagation()
                      onViewFolder(item._id)
                    }}
                  >
                    <ViewIcon fontSize='small' />
                  </IconButton>
                </Tooltip>
              )}
              {item.type === 'folder' && (
                <>
                  {canUpdateDocuments && (
                    <Tooltip title={t('Edit Folder')}>
                      <IconButton
                        size='small'
                        color='primary'
                        onClick={e => {
                          e.stopPropagation()
                          onEditFolder(item)
                        }}
                      >
                        <EditIcon fontSize='small' />
                      </IconButton>
                    </Tooltip>
                  )}

                  {canCreateFolder && (
                    <Tooltip title={t('Add Folder')}>
                      <IconButton
                        size='small'
                        color='success'
                        onClick={e => {
                          e.stopPropagation()
                          onCreateChildFolder(item)
                        }}
                      >
                        <CreateFolderIcon fontSize='small' />
                      </IconButton>
                    </Tooltip>
                  )}

                  {canUploadFiles && (
                    <Tooltip title={t('Upload Files')}>
                      <IconButton
                        size='small'
                        color='secondary'
                        onClick={e => {
                          e.stopPropagation()
                          onUploadClick(item)
                        }}
                      >
                        <UploadIcon fontSize='small' />
                      </IconButton>
                    </Tooltip>
                  )}
                </>
              )}
              {item.type === 'folder' && canDeleteDocuments && (
                <Tooltip title={t('Delete Folder')}>
                  <IconButton
                    size='small'
                    color='error'
                    onClick={e => {
                      e.stopPropagation()
                      onDeleteFolder(item)
                    }}
                  >
                    <DeleteIcon fontSize='small' />
                  </IconButton>
                </Tooltip>
              )}
            </Box>
          </Box>
        </Box>
      }
    >
      {children
        .filter(child => child.type === 'folder') // Only show folders in tree view
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .map(child => (
          <CustomTreeItem
            key={child._id}
            item={child}
            expanded={expanded}
            folderChildren={folderChildren}
            onToggle={onToggle}
            onViewFolder={onViewFolder}
            onCreateChildFolder={onCreateChildFolder}
            onUploadClick={onUploadClick}
            onEditFolder={onEditFolder}
            onDeleteFolder={onDeleteFolder}
            isRootLevel={false}
            canCreateFolder={canCreateFolder}
            canUploadFiles={canUploadFiles}
            canUpdateDocuments={canUpdateDocuments}
            canDeleteDocuments={canDeleteDocuments}
          />
        ))}
    </StyledTreeItem>
  )
}

const FileSystemTree: React.FC<FileSystemTreeProps> = ({ onViewFolder }) => {
  // Add a ref to prevent re-initialization
  const [isInitialized, setIsInitialized] = useState(false)
  const { t, i18n } = useTranslation()
  const isRTL = i18n.dir() === 'rtl'
  const { canAccess, canCreate, canUpdate, canDelete, canViewHistory, hasPermission } = usePermission()
  const [expanded, setExpanded] = useState<string[]>([])
  const [savedExpandedState, setSavedExpandedState] = useState<string[]>([])
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [showCreateFolderModal, setShowCreateFolderModal] = useState(false)
  const [showEditFolderModal, setShowEditFolderModal] = useState(false)
  const [selectedFolder, setSelectedFolder] = useState<FileSystemItem | null>(null)
  const [viewMode, setViewMode] = useState<'tree' | 'folder'>('tree')
  const [forceRender, setForceRender] = useState(0)
  const viewModeRef = useRef<'tree' | 'folder'>('tree')
  const [folderNameEn, setFolderNameEn] = useState('')
  const [folderNameAr, setFolderNameAr] = useState('')
  const [folderChildren, setFolderChildren] = useState<Record<string, FileSystemItem[]>>({})
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false)
  const [folderToDelete, setFolderToDelete] = useState<FileSystemItem | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const {
    rootItems,
    currentFolderItems,
    currentFolder,
    loading,
    fetchRootItems,
    fetchFolderContents,
    createFolder,
    clearCurrentFolder
  } = useFileSystemStore()

  const { selectedProject } = useProjectStore()

  // Permission checks for documents using exact backend permission names
  const canViewDocuments = canAccess('documents-management')
  const canCreateFolder = hasPermission('documents-management', 'create-folder')
  const canUploadFiles = hasPermission('documents-management', 'upload')
  const canUpdateDocuments = canUpdate('documents-management')
  const canDeleteDocuments = canDelete('documents-management')
  const canDownloadFiles = hasPermission('documents-management', 'download')
  const canViewDocumentsHistory = canViewHistory('documents-management')

  useEffect(() => {
    if (selectedProject?._id) {
      const lastFetchedProjectId = localStorage.getItem('lastFetchedProjectId')

      if (selectedProject._id !== lastFetchedProjectId) {
        localStorage.setItem('lastFetchedProjectId', selectedProject._id)

        // Reset to tree view when project changes
        setViewMode('tree')
        setSelectedFolder(null)
        clearCurrentFolder()
        setExpanded([])
        setSavedExpandedState([])

        fetchRootItems()
      }
    }
  }, [selectedProject?._id])

  const handleToggle = (_event: React.SyntheticEvent, nodeIds: string[]) => {
    setExpanded(nodeIds)
  }

  const handleViewFolder = async (folderId: string) => {
    // Save current expanded state before switching to folder view
    setSavedExpandedState([...expanded])

    await fetchFolderContents(folderId)
    viewModeRef.current = 'folder'
    setViewMode('folder')
    setForceRender(prev => prev + 1) // Force re-render
    if (onViewFolder) {
      onViewFolder(folderId)
    }
  }

  const handleBackToTree = () => {
    setViewMode('tree')
    setSelectedFolder(null)
    clearCurrentFolder()

    // Restore the saved expanded state
    setExpanded([...savedExpandedState])
  }

  const handleUploadClick = (folder: FileSystemItem) => {
    setSelectedFolder(folder)
    setShowUploadModal(true)
  }

  const handleUploadClose = () => {
    setShowUploadModal(false)
    setSelectedFolder(null)
  }

  const handleCreateChildFolder = (parentFolder: FileSystemItem) => {
    setSelectedFolder(parentFolder)
    setShowCreateFolderModal(true)
  }

  const handleEditFolder = (folder: FileSystemItem) => {
    setSelectedFolder(folder)
    setFolderNameEn(folder.nameEn || '')
    setFolderNameAr(folder.nameAr || '')
    setShowEditFolderModal(true)
  }

  const handleCreateFolderClose = () => {
    setShowCreateFolderModal(false)
    setSelectedFolder(null)
    setFolderNameEn('')
    setFolderNameAr('')
  }

  const handleEditFolderClose = () => {
    setShowEditFolderModal(false)
    setSelectedFolder(null)
    setFolderNameEn('')
    setFolderNameAr('')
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

  const handleCreateFolderSubmit = async () => {
    if (!folderNameEn.trim() || !folderNameAr.trim()) return

    // Close modal immediately when user clicks create
    setShowCreateFolderModal(false)
    setSelectedFolder(null)

    try {
      await createFolder('', folderNameAr.trim(), folderNameEn.trim(), selectedFolder?._id)
      setFolderNameEn('')
      setFolderNameAr('')
      // Note: Store handles refreshing automatically
    } catch (error) {
      // Error is handled by the store
    }
  }

  const handleEditFolderSubmit = async () => {
    if (!folderNameEn.trim() || !folderNameAr.trim()) return

    // Close modal immediately when user clicks save
    setShowEditFolderModal(false)
    setSelectedFolder(null)

    try {
      if (selectedFolder) {
        await useFileSystemStore
          .getState()
          .renameItem(
            selectedFolder._id,
            folderNameEn.trim() || folderNameAr.trim(),
            folderNameAr.trim(),
            folderNameEn.trim()
          )
        setFolderNameEn('')
        setFolderNameAr('')
        // Note: Store handles refreshing automatically
      }
    } catch (error) {
      // Error is handled by the store
    }
  }

  const handleDeleteFolder = (folder: FileSystemItem) => {
    setFolderToDelete(folder)
    setShowDeleteConfirmModal(true)
  }

  const handleDeleteConfirm = async () => {
    if (!folderToDelete) return

    // Close modal immediately when user clicks confirm
    setShowDeleteConfirmModal(false)
    setDeleteLoading(true)

    try {
      await useFileSystemStore.getState().deleteItem(folderToDelete._id)
      setFolderToDelete(null)
      setDeleteLoading(false)
    } catch (error) {
      console.error('Error deleting folder:', error)
      setDeleteLoading(false)
    }
  }

  const handleDeleteCancel = () => {
    setShowDeleteConfirmModal(false)
    setFolderToDelete(null)
    setDeleteLoading(false)
  }

  // Helper function to count all files recursively in a folder
  const countAllFilesRecursively = (folder: FileSystemItem): number => {
    if (!folder.children) return 0

    let fileCount = 0
    for (const child of folder.children) {
      if (child.type === 'file') {
        fileCount++
      } else if (child.type === 'folder') {
        fileCount += countAllFilesRecursively(child)
      }
    }
    return fileCount
  }

  // Helper function to count all subfolders recursively
  const countAllSubfoldersRecursively = (folder: FileSystemItem): number => {
    if (!folder.children) return 0

    let folderCount = 0
    for (const child of folder.children) {
      if (child.type === 'folder') {
        folderCount++ // Count this subfolder
        folderCount += countAllSubfoldersRecursively(child) // Count its subfolders
      }
    }
    return folderCount
  }

  const renderFolderView = () => (
    <Box>
      {/* Header */}
      <Box
        display='flex'
        alignItems='center'
        justifyContent='space-between'
        sx={{ mb: 3, p: 2, backgroundColor: 'background.paper', borderRadius: 1 }}
      >
        <Box display='flex' alignItems='center'>
          <IconButton onClick={handleBackToTree} sx={{ mr: 1 }}>
            {i18n.language === 'ar' ? <ForwardIcon /> : <BackIcon />}
          </IconButton>
          <Typography variant='h6'>
            {currentFolder
              ? i18n.language === 'ar'
                ? currentFolder.nameAr || currentFolder.nameEn || currentFolder.name
                : currentFolder.nameEn || currentFolder.nameAr || currentFolder.name
              : t('Folder Contents')}
          </Typography>
        </Box>

        {currentFolder && canUploadFiles && (
          <Tooltip title={t('Upload Files')}>
            <IconButton color='primary' onClick={() => handleUploadClick(currentFolder)}>
              <UploadIcon />
            </IconButton>
          </Tooltip>
        )}
      </Box>

      {/* Folder Contents */}
      {loading ? (
        <FallbackSpinner />
      ) : (
        <FolderContentsTable items={currentFolderItems} onViewFolder={handleViewFolder} />
      )}
    </Box>
  )

  const renderTreeView = () => (
    <Box>
      {/* Root Folders */}
      {loading ? (
        <FallbackSpinner />
      ) : rootItems.length === 0 ? (
        <Card>
          <CardContent>
            <Typography variant='body1' textAlign='center' color='text.secondary'>
              {t('No folders found. Create your first folder to get started.')}
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <TreeView
          expanded={expanded}
          onNodeToggle={handleToggle}
          sx={{
            height: 'fit-content',
            flexGrow: 1,
            maxWidth: '100%',
            overflowY: 'auto',
            padding: '10px'
          }}
          defaultCollapseIcon={
            <Box
              sx={{
                backgroundColor: 'primary.main',
                borderRadius: '4px',
                padding: '2px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 999
              }}
            >
              <IndeterminateCheckBoxIcon sx={{ color: 'white' }} />
            </Box>
          }
          defaultExpandIcon={
            <Box
              sx={{
                backgroundColor: 'primary.main',
                borderRadius: '4px',
                padding: '2px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 999
              }}
            >
              <AddBoxIcon sx={{ color: 'white' }} />
            </Box>
          }
        >
          {rootItems
            .filter(item => item.type === 'folder') // Only show folders in tree view
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .map(item => (
              <CustomTreeItem
                key={item._id}
                item={item}
                expanded={expanded}
                folderChildren={folderChildren}
                onToggle={handleToggle}
                onViewFolder={handleViewFolder}
                onCreateChildFolder={handleCreateChildFolder}
                onUploadClick={handleUploadClick}
                onEditFolder={handleEditFolder}
                onDeleteFolder={handleDeleteFolder}
                isRootLevel={true}
                canCreateFolder={canCreateFolder}
                canUploadFiles={canUploadFiles}
                canUpdateDocuments={canUpdateDocuments}
                canDeleteDocuments={canDeleteDocuments}
              />
            ))}
        </TreeView>
      )}
    </Box>
  )

  return (
    <Box key={`${viewMode}-${currentFolderItems.length}-${forceRender}`}>
      {currentFolderItems.length > 0 ? renderFolderView() : renderTreeView()}

      {/* Upload Modal */}
      {selectedFolder && (
        <FileUploadModal
          open={showUploadModal}
          onClose={handleUploadClose}
          parentId={selectedFolder._id}
          parentName={selectedFolder.name}
        />
      )}

      {/* Create Folder Modal */}
      <Dialog
        open={showCreateFolderModal}
        onClose={handleCreateFolderClose}
        maxWidth='sm'
        fullWidth
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant='h6' component='span'>
              {t('Create New Folder')}
            </Typography>
            <IconButton onClick={handleCreateFolderClose} sx={{ color: 'text.secondary' }}>
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <TextField
              fullWidth
              label={t('Folder Name (English)')}
              value={folderNameEn}
              onChange={handleEnglishInput}
              sx={{ mb: 2 }}
              inputProps={{ dir: 'ltr' }}
            />
            <TextField
              fullWidth
              label={t('Folder Name (Arabic)')}
              value={folderNameAr}
              onChange={handleArabicInput}
              sx={{ 
                mb: 2,
                '& .MuiInputBase-input': {
                  direction: 'rtl',
                  textAlign: 'right'
                }
              }}
              inputProps={{ dir: 'rtl' }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCreateFolderClose}>{t('Cancel')}</Button>
          <Button
            onClick={handleCreateFolderSubmit}
            variant='contained'
            disabled={!folderNameEn.trim() || !folderNameAr.trim()}
          >
            {t('Create Folder')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Folder Modal */}
      <Dialog
        open={showEditFolderModal}
        onClose={handleEditFolderClose}
        maxWidth='sm'
        fullWidth
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        <DialogTitle>{t('Edit Folder')}</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <TextField
              fullWidth
              label={t('Folder Name (English)')}
              value={folderNameEn}
              onChange={handleEnglishInput}
              sx={{ mb: 2 }}
              inputProps={{ dir: 'ltr' }}
            />
            <TextField
              fullWidth
              label={t('Folder Name (Arabic)')}
              value={folderNameAr}
              onChange={handleArabicInput}
              sx={{ 
                mb: 2,
                '& .MuiInputBase-input': {
                  direction: 'rtl',
                  textAlign: 'right'
                }
              }}
              inputProps={{ dir: 'rtl' }}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ direction: isRTL ? 'rtl' : 'ltr' }}>
          <Button onClick={handleEditFolderClose}>{t('Cancel')}</Button>
          <Button
            onClick={handleEditFolderSubmit}
            variant='contained'
            disabled={!folderNameEn.trim() || !folderNameAr.trim()}
          >
            {t('Update Folder')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Modal */}
      {folderToDelete && (
        <ConfirmationModal
          open={showDeleteConfirmModal}
          toggle={handleDeleteCancel}
          mode={t('Delete Folder')}
          description={t(
            'Are you sure you want to delete "{{folderName}}"? This action will permanently remove the folder and ALL its contents including files and subfolders ({{fileCount}} files, {{folderCount}} subfolders). All files will be permanently deleted from storage. This action cannot be undone.',
            {
              folderName:
                i18n.language === 'ar'
                  ? folderToDelete.nameAr || folderToDelete.nameEn || folderToDelete.name
                  : folderToDelete.nameEn || folderToDelete.nameAr || folderToDelete.name,
              fileCount: countAllFilesRecursively(folderToDelete),
              folderCount: countAllSubfoldersRecursively(folderToDelete)
            }
          )}
          onClick={handleDeleteConfirm}
          btnName={deleteLoading ? t('Deleting...') : t('Confirm')}
        />
      )}
    </Box>
  )
}

export default FileSystemTree

import { FC, useEffect, useState } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Chip,
  Box,
  IconButton,
  Stack
} from '@mui/material'
import Icon from 'src/@core/components/icon'
import CloseIcon from '@mui/icons-material/Close'
import FallbackSpinner from 'src/@core/components/spinner'
import useRevisionStore from 'src/store/useRevisionStore'
import { IRevision } from 'src/types'
import { useTranslation } from 'react-i18next'

interface Props {
  open: boolean
  toggle: () => void
  roleId: string
  roleName: string
}

const RoleHistoryModal: FC<Props> = ({ open, toggle, roleId, roleName }) => {
  const { t, i18n } = useTranslation()
  const isRTL = i18n.dir() === 'rtl'
  const { getEntityHistory, loading } = useRevisionStore()
  const [revisions, setRevisions] = useState<IRevision[]>([])

  useEffect(() => {
    if (open && roleId) {
      fetchHistory()
    }
  }, [open, roleId])

  const fetchHistory = async () => {
    const history = await getEntityHistory('Role', roleId)
    setRevisions(history)
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return t('N/A')
    try {
      return new Date(dateString).toLocaleDateString(isRTL ? 'ar-SA-u-ca-gregory' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      })
    } catch (error) {
      return t('N/A')
    }
  }

  const getOperationColor = (operation: string) => {
    switch (operation) {
      case 'create':
        return 'success'
      case 'edit':
        return 'warning'
      case 'delete':
        return 'error'
      default:
        return 'default'
    }
  }

  const getOperationIcon = (operation: string) => {
    switch (operation) {
      case 'create':
        return 'tabler:plus'
      case 'edit':
        return 'tabler:edit'
      case 'delete':
        return 'tabler:trash'
      default:
        return 'tabler:history'
    }
  }

  // Backend permission mapping from constants
  const PERMISSION_DISPLAY_NAMES = {
    // User Management
    'user-management:view': { en: 'View Users', ar: 'عرض المستخدمين' },
    'user-management:create': { en: 'Create Users', ar: 'إنشاء المستخدمين' },
    'user-management:update': { en: 'Update Users', ar: 'تحديث المستخدمين' },
    'user-management:delete': { en: 'Delete Users', ar: 'حذف المستخدمين' },
    'user-management:bulk-delete': { en: 'Bulk Delete Users', ar: 'حذف المستخدمين بالجملة' },
    'user-management:toggle-activity': { en: 'Toggle User Status', ar: 'تغيير حالة المستخدم' },
    'user-management:history': { en: 'View User History', ar: 'عرض تاريخ المستخدم' },
    
    // Company Management
    'company-management:view': { en: 'View Companies', ar: 'عرض الشركات' },
    'company-management:create': { en: 'Create Companies', ar: 'إنشاء الشركات' },
    'company-management:update': { en: 'Update Companies', ar: 'تحديث الشركات' },
    'company-management:delete': { en: 'Delete Companies', ar: 'حذف الشركات' },
    'company-management:bulk-delete': { en: 'Bulk Delete Companies', ar: 'حذف الشركات بالجملة' },
    'company-management:toggle-activity': { en: 'Toggle Company Status', ar: 'تغيير حالة الشركة' },
    'company-management:history': { en: 'View Company History', ar: 'عرض تاريخ الشركة' },
    
    // Job Title Management
    'job-title-management:view': { en: 'View Job Titles', ar: 'عرض المسميات الوظيفية' },
    'job-title-management:create': { en: 'Create Job Titles', ar: 'إنشاء المسميات الوظيفية' },
    'job-title-management:update': { en: 'Update Job Titles', ar: 'تحديث المسميات الوظيفية' },
    'job-title-management:delete': { en: 'Delete Job Titles', ar: 'حذف المسميات الوظيفية' },
    'job-title-management:bulk-delete': { en: 'Bulk Delete Job Titles', ar: 'حذف المسميات الوظيفية بالجملة' },
    'job-title-management:toggle-activity': { en: 'Toggle Job Title Status', ar: 'تغيير حالة المسمى الوظيفي' },
    'job-title-management:history': { en: 'View Job Title History', ar: 'عرض تاريخ المسمى الوظيفي' },
    
    // Role Management
    'role-management:view': { en: 'View Roles', ar: 'عرض الأدوار' },
    'role-management:create': { en: 'Create Roles', ar: 'إنشاء الأدوار' },
    'role-management:update': { en: 'Update Roles', ar: 'تحديث الأدوار' },
    'role-management:delete': { en: 'Delete Roles', ar: 'حذف الأدوار' },
    'role-management:bulk-delete': { en: 'Bulk Delete Roles', ar: 'حذف الأدوار بالجملة' },
    'role-management:toggle-activity': { en: 'Toggle Role Status', ar: 'تغيير حالة الدور' },
    'role-management:get-permissions': { en: 'Get Permissions', ar: 'الحصول على الصلاحيات' },
    'role-management:get-users': { en: 'Get Role Users', ar: 'الحصول على مستخدمي الدور' },
    'role-management:history': { en: 'View Role History', ar: 'عرض تاريخ الدور' },
    
    // Meeting Management
    'meeting-management:view': { en: 'View Meetings', ar: 'عرض الاجتماعات' },
    'meeting-management:create': { en: 'Create Meetings', ar: 'إنشاء الاجتماعات' },
    'meeting-management:update': { en: 'Update Meetings', ar: 'تحديث الاجتماعات' },
    'meeting-management:delete': { en: 'Delete Meetings', ar: 'حذف الاجتماعات' },
    'meeting-management:update-participant': { en: 'Update Meeting Participants', ar: 'تحديث المشاركين في الاجتماع' },
    'meeting-management:history': { en: 'View Meeting History', ar: 'عرض تاريخ الاجتماع' },
    
    // Project Management
    'project-management:view': { en: 'View Projects', ar: 'عرض المشاريع' },
    'project-management:create': { en: 'Create Projects', ar: 'إنشاء المشاريع' },
    'project-management:update': { en: 'Update Projects', ar: 'تحديث المشاريع' },
    'project-management:delete': { en: 'Delete Projects', ar: 'حذف المشاريع' },
    'project-management:bulk-delete': { en: 'Bulk Delete Projects', ar: 'حذف المشاريع بالجملة' },
    'project-management:history': { en: 'View Project History', ar: 'عرض تاريخ المشروع' },
    
    // Dashboard Management
    'dashboard-management:view': { en: 'View Dashboard', ar: 'عرض لوحة التحكم' },
    
    // Report Management
    'report-management:view': { en: 'View Reports', ar: 'عرض التقارير' },
    'report-management:update': { en: 'Update Basic Information', ar: 'تحديث المعلومات الأساسية' },
    'report-management:export': { en: 'Export Reports', ar: 'تصدير التقارير' },
    'report-management:view-basic-info': { en: 'View Basic Information', ar: 'عرض المعلومات الأساسية' },
    'report-management:view-project-status': { en: 'View Project Status Report', ar: 'عرض تقرير حالة المشروع' },
    'report-management:view-risk': { en: 'View Risk Report', ar: 'عرض تقرير المخاطر' },
    'report-management:view-financial': { en: 'View Financial Report', ar: 'عرض التقرير المالي' },
    'report-management:manage-risks': { en: 'Manage Risks', ar: 'إدارة المخاطر' },
    'report-management:history': { en: 'View Report History', ar: 'عرض تاريخ التقرير' },
    
    // Review Management
    'review-management:view': { en: 'View Reviews', ar: 'عرض المراجعات' },
    'review-management:create': { en: 'Create Reviews', ar: 'إنشاء المراجعات' },
    'review-management:update': { en: 'Update Reviews', ar: 'تحديث المراجعات' },
    'review-management:delete': { en: 'Delete Reviews', ar: 'حذف المراجعات' },
    'review-management:update-status': { en: 'Update Review Status', ar: 'تحديث حالة المراجعة' },
    'review-management:history': { en: 'View Review History', ar: 'عرض تاريخ المراجعة' },
    
    // Evidence Management (under review-management module)
    'review-management:view-evidence': { en: 'View Evidence', ar: 'عرض الأدلة' },
    'review-management:create-evidence': { en: 'Create Evidence', ar: 'إنشاء الأدلة' },
    'review-management:update-evidence': { en: 'Update Evidence', ar: 'تحديث الأدلة' },
    'review-management:delete-evidence': { en: 'Delete Evidence', ar: 'حذف الأدلة' },
    'review-management:update-evidence-status': { en: 'Update Evidence Status', ar: 'تحديث حالة الدليل' },
    'review-management:view-evidence-history': { en: 'View Evidence History', ar: 'عرض تاريخ الدليل' },
    
    // Evidence Review Management (under review-management module)
    'review-management:view-evidence-reviews': { en: 'View Evidence Reviews', ar: 'عرض مراجعات الأدلة' },
    'review-management:create-evidence-reviews': { en: 'Create Evidence Reviews', ar: 'إنشاء مراجعات الأدلة' },
    'review-management:update-evidence-reviews': { en: 'Update Evidence Reviews', ar: 'تحديث مراجعات الأدلة' },
    'review-management:delete-evidence-reviews': { en: 'Delete Evidence Reviews', ar: 'حذف مراجعات الأدلة' },
    'review-management:view-evidence-review-history': { en: 'View Evidence Review History', ar: 'عرض تاريخ مراجعة الأدلة' },
    
    // Documents Management
    'documents-management:view': { en: 'View Documents', ar: 'عرض المستندات' },
    'documents-management:create-folder': { en: 'Create Folders', ar: 'إنشاء المجلدات' },
    'documents-management:upload': { en: 'Upload Files', ar: 'رفع الملفات' },
    'documents-management:update': { en: 'Update Files', ar: 'تحديث الملفات' },
    'documents-management:delete': { en: 'Delete Files', ar: 'حذف الملفات' },
    'documents-management:download': { en: 'Download Files', ar: 'تحميل الملفات' },
    'documents-management:history': { en: 'View Document History', ar: 'عرض تاريخ المستند' },
    
    // Timetable Management
    'timetable-management:view': { en: 'View Timetables', ar: 'عرض الجداول الزمنية' },
    'timetable-management:import': { en: 'Import Timetables', ar: 'استيراد الجداول الزمنية' },
    'timetable-management:export': { en: 'Export Timetables', ar: 'تصدير الجداول الزمنية' },
    'timetable-management:history': { en: 'View Timetable History', ar: 'عرض تاريخ الجدول الزمني' },
    
    // Settings Management
    'settings-management:view': { en: 'View Settings', ar: 'عرض الإعدادات' },
    'settings-management:update': { en: 'Update Settings', ar: 'تحديث الإعدادات' },
    
    // Export Management
    'export-management:timetable': { en: 'Export Timetable', ar: 'تصدير الجدول الزمني' },
    'export-management:data': { en: 'Export Data', ar: 'تصدير البيانات' }
  }

  const extractPermissions = (permissionsObject: any) => {
    if (typeof permissionsObject === 'object' && permissionsObject) {
      const allPermissions = []
      try {
        Object.keys(permissionsObject).forEach(categoryKey => {
          const categoryValue = permissionsObject[categoryKey]
          if (typeof categoryValue === 'object' && categoryValue) {
            // Handle nested permission objects - extract enabled permissions
            Object.keys(categoryValue).forEach(permissionKey => {
              const permissionValue = categoryValue[permissionKey]
              if (permissionValue === true || permissionValue === 'true' || permissionValue === 1) {
                // Create permission name like 'user-management:view'
                const permissionName = `${categoryKey}:${permissionKey}`
                allPermissions.push(permissionName)
              }
            })
          } else if (categoryValue === true || categoryValue === 'true' || categoryValue === 1) {
            // Handle direct boolean permissions
            allPermissions.push(categoryKey)
          }
        })
        return allPermissions.sort()
      } catch (error) {
        console.warn('Error extracting permissions:', error)
        return []
      }
    }
    return []
  }

  const getPermissionDisplayName = (permissionName: string) => {
    const language = i18n.language === 'ar' ? 'ar' : 'en'
    const permissionData = PERMISSION_DISPLAY_NAMES[permissionName]
    
    if (permissionData) {
      return permissionData[language] || permissionName
    }
    
    // If no mapping found, return the original permission name
    return permissionName
  }

  const renderPermissionList = (permissions: string[]) => {
    if (permissions.length === 0) {
      return t('No permissions')
    }
    
    return (
      <Stack direction="row" spacing={0.5} flexWrap="wrap" sx={{ gap: 0.5 }}>
        {permissions.map((permission, index) => (
          <Chip
            key={`${permission}-${index}`}
            label={getPermissionDisplayName(permission)}
            size="small"
            color="default"
            variant="outlined"
            sx={{
              fontSize: '0.7rem',
              height: '20px',
              '& .MuiChip-label': {
                padding: '0 6px'
              }
            }}
          />
        ))}
      </Stack>
    )
  }

  const formatFieldValue = (fieldName: string, value: any, compareValue?: any) => {
    if (value === null || value === undefined) return t('N/A')

    switch (fieldName) {
      case 'isActive':
        return value ? t('Active') : t('Inactive')
      case 'isDeleted':
        return value ? t('Deleted') : t('Not Deleted')
      case 'has_full_permission':
      case 'add':
      case 'edit':
      case 'delete':
      case 'import':
      case 'export':
      case 'is_supervisor':
      case 'is_system_owner':
        return value ? t('Yes') : t('No')
      case 'createdAt':
      case 'updatedAt':
        return value ? new Date(value).toLocaleDateString(isRTL ? 'ar-SA-u-ca-gregory' : 'en-US') : t('N/A')
      case 'nameAr':
      case 'nameEn':
      case 'description':
      case 'view_type':
        return value || t('N/A')
      case 'permissions':
        try {
          if (typeof value === 'object' && value) {
            const permissions = extractPermissions(value)
            return renderPermissionList(permissions)
          }
          
          return String(value) || t('No permissions')
        } catch (error) {
          console.warn('Error formatting permissions:', error, { value })
          return t('Error displaying permissions')
        }
      case 'users':
        if (Array.isArray(value)) {
          return `${value.length} ${t('users assigned')}`
        }
        return value || t('No users assigned')
      default:
        return typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)
    }
  }

  const getUserName = (modifiedBy: any) => {
    if (typeof modifiedBy === 'object' && modifiedBy) {
      if (i18n.language === 'ar') {
        return modifiedBy.nameAr || modifiedBy.nameEn || modifiedBy.username
      }
      return modifiedBy.nameEn || modifiedBy.nameAr || modifiedBy.username
    }
    return t('System')
  }

  const getFieldDisplayName = (fieldName: string) => {
    switch (fieldName) {
      case 'nameAr':
        return t('Name (Arabic)')
      case 'nameEn':
        return t('Name (English)')
      case 'isActive':
        return t('Status')
      case 'isDeleted':
        return t('Deleted Status')
      case 'has_full_permission':
        return t('Full Permission')
      case 'is_supervisor':
        return t('Supervisor Role')
      case 'is_system_owner':
        return t('System Owner')
      case 'view_type':
        return t('View Type')
      case 'createdAt':
        return t('Created Date')
      case 'updatedAt':
        return t('Updated Date')
      case 'createdBy':
        return t('Created By')
      case 'modifiedBy':
        return t('Modified By')
      case 'permissions':
        return t('Permissions')
      case 'users':
        return t('Assigned Users')
      default:
        return fieldName?.charAt(0).toUpperCase() + fieldName?.slice(1) || t('Field')
    }
  }

  return (
    <Dialog fullWidth maxWidth='lg' open={open} onClose={toggle} dir={isRTL ? 'rtl' : 'ltr'}>
      <DialogTitle sx={{ textAlign: 'center', fontSize: '1.5rem !important' }}>
        <Icon icon='tabler:history' style={{ marginRight: isRTL ? 0 : 8, marginLeft: isRTL ? 8 : 0 }} />
        {t('Role History')}: {roleName}
        <IconButton
          onClick={toggle}
          sx={{
            position: 'absolute',
            right: theme => isRTL ? 'auto' : theme.spacing(2),
            left: theme => isRTL ? theme.spacing(2) : 'auto',
            top: theme => theme.spacing(2),
            color: theme => theme.palette.grey[500]
          }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ minHeight: '500px' }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '300px' }}>
            <FallbackSpinner />
          </Box>
        ) : revisions.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant='h6' color='text.secondary'>
              {t('No revision history found')}
            </Typography>
          </Box>
        ) : (
          <TableContainer component={Paper}>
            <Table dir={isRTL ? 'rtl' : 'ltr'}>
              <TableHead>
                <TableRow>
                  <TableCell>{t('Operation')}</TableCell>
                  <TableCell>{t('Field')}</TableCell>
                  <TableCell>{t('Previous Value')}</TableCell>
                  <TableCell>{t('New Value')}</TableCell>
                  <TableCell>{t('Modified By')}</TableCell>
                  <TableCell>{t('Date')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {revisions.map(revision => (
                  <TableRow key={revision._id}>
                    <TableCell>
                      <Chip
                        label={revision.operation.toUpperCase()}
                        color={getOperationColor(revision.operation) as any}
                        size='small'
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant='body2'>{getFieldDisplayName(revision.fieldName || t('All Fields'))}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography
                        variant='body2'
                        sx={{
                          backgroundColor:
                            revision.operation === 'edit'
                              ? theme => (theme.palette.mode === 'dark' ? 'rgba(244, 67, 54, 0.15)' : '#ffebee')
                              : 'transparent',
                          p: 0.5,
                          borderRadius: 1,
                          fontSize: '0.8125rem',
                          maxWidth: '300px',
                          overflow: 'auto',
                          whiteSpace: 'pre-wrap',
                          maxHeight: '120px',
                          color:
                            revision.operation === 'edit'
                              ? theme => (theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.9)' : 'inherit')
                              : 'inherit'
                        }}
                      >
                        {revision.operation === 'create'
                          ? '-'
                          : revision.operation === 'delete'
                          ? t('Existed')
                          : formatFieldValue(revision.fieldName || '', revision.previousValue, revision.currentValue)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography
                        variant='body2'
                        sx={{
                          backgroundColor: theme => {
                            if (revision.operation === 'edit' || revision.operation === 'create') {
                              return theme.palette.mode === 'dark' ? 'rgba(76, 175, 80, 0.15)' : '#e8f5e8'
                            } else if (revision.operation === 'delete') {
                              return theme.palette.mode === 'dark' ? 'rgba(244, 67, 54, 0.15)' : '#ffebee'
                            }
                            return 'transparent'
                          },
                          p: 0.5,
                          borderRadius: 1,
                          fontSize: '0.8125rem',
                          maxWidth: '300px',
                          overflow: 'auto',
                          whiteSpace: 'pre-wrap',
                          maxHeight: '120px',
                          color: theme => {
                            if (
                              revision.operation === 'edit' ||
                              revision.operation === 'create' ||
                              revision.operation === 'delete'
                            ) {
                              return theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.9)' : 'inherit'
                            }
                            return 'inherit'
                          }
                        }}
                      >
                        {revision.operation === 'create'
                          ? t('Initial Data')
                          : revision.operation === 'delete'
                          ? t('Deleted Status')
                          : formatFieldValue(revision.fieldName || '', revision.currentValue, revision.previousValue)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant='body2'>{getUserName(revision.modifiedBy)}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant='body2'>{formatDate(revision.modificationDate)}</Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DialogContent>

      <DialogActions sx={{ justifyContent: 'center', p: 3 }}>
        <Button
          onClick={toggle}
          variant='outlined'
          color='inherit'
          sx={{
            color: theme => (theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.7)' : '#888'),
            borderColor: theme => (theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.3)' : '#888'),
            '&:hover': {
              backgroundColor: theme => (theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.08)' : '#f5f5f5'),
              borderColor: theme => (theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.5)' : '#888')
            }
          }}
        >
          {t('Close')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default RoleHistoryModal

// Permission actions available for each resource category
export const PERMISSION_ACTIONS: { [category: string]: string[] } = {
  'user-management': ['view', 'create', 'update', 'delete', 'bulk-delete', 'toggle-activity', 'history'],
  'company-management': ['view', 'create', 'update', 'delete', 'bulk-delete', 'toggle-activity', 'history'],
  'job-title-management': ['view', 'create', 'update', 'delete', 'bulk-delete', 'toggle-activity', 'history'],
  'role-management': ['view', 'create', 'update', 'delete', 'bulk-delete', 'toggle-activity', 'get-permissions', 'get-users', 'history'],
  'meeting-management': ['view', 'create', 'update', 'delete', 'update-participant', 'history'],
  'timetable-management': ['view', 'import', 'export', 'history'],
  'file-system-management': ['view', 'create-folder', 'upload', 'update', 'delete', 'download', 'history'],
  'evidence-management': ['view', 'create', 'update', 'delete', 'update-status', 'history'],
  'evidence-review-management': ['view', 'create', 'update', 'history'],
  'project-management': ['view', 'create', 'update', 'delete', 'history'],
  'review-management': ['view', 'create', 'update', 'delete', 'update-status', 'history'],
  'settings-management': ['view', 'update'],
  'export-management': ['timetable', 'data']
}

// Common actions that most resources have
export const COMMON_ACTIONS = ['view', 'create', 'update', 'delete']

// Action display names for UI
export const ACTION_LABELS: { [action: string]: string } = {
  'view': 'View',
  'create': 'Create', 
  'update': 'Update',
  'delete': 'Delete',
  'bulk-delete': 'Bulk Delete',
  'toggle-activity': 'Toggle Status',
  'get-permissions': 'Get Permissions',
  'get-users': 'Get Users',
  'update-participant': 'Update Participant',
  'import': 'Import',
  'export': 'Export', 
  'history': 'History',
  'create-folder': 'Create Folder',
  'upload': 'Upload',
  'download': 'Download',
  'update-status': 'Update Status',
  'timetable': 'Timetable',
  'data': 'Data'
}

// Get actions for a specific resource
export const getActionsForResource = (resource: string): string[] => {
  return PERMISSION_ACTIONS[resource] || COMMON_ACTIONS
}

// Check if an action is available for a resource
export const isActionAvailable = (resource: string, action: string): boolean => {
  return getActionsForResource(resource).includes(action)
}
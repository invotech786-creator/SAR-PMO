export interface IProject {
  _id: string
  nameAr: string
  nameEn: string
  projectNo: number
  owningEntity?: string
  consultantNameAr: string
  consultantNameEn: string
  projectManager?: string
  startDate: string
  endDate: string
  plannedCompletionRate: number | null
  actualCompletionRate: number | null
  projectStatus: number
  expenseRate: number
  contractValue?: number
  isActive: boolean
  createdBy: string
  modifiedBy?: string
  isDeleted: boolean
  createdAt: string
  updatedAt: string
  __v: number
}

export interface IProjectFormData {
  nameAr: string
  nameEn: string
  projectNo: number
  owningEntity?: string
  consultantNameAr: string
  consultantNameEn: string
  projectManager?: string
  startDate: string
  endDate: string
  plannedCompletionRate: number | null
  actualCompletionRate: number | null
  projectStatus: number
  expenseRate: number
  contractValue?: number
  isActive: boolean
  description?: string
}

export const ProjectStatusOptions = [
  { value: 0, label: 'On Time', labelAr: 'في الوقت المحدد' },
  { value: 1, label: 'Late', labelAr: 'متأخر' },
  { value: 2, label: 'Ahead', labelAr: 'متقدم' }
]

export interface IRevision {
  _id: string
  entityId:
    | string
    | {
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
        createdBy: string
        projectId: string
        isPublic: boolean
        createdAt: string
        updatedAt: string
        __v: number
      }
  operation: 'create' | 'edit' | 'delete'
  fieldName: string | null
  previousValue: any
  currentValue: any
  modifiedBy?:
    | {
        _id: string
        nameEn: string
        nameAr: string
        username: string
      }
    | string
  modificationDate: string
}

export interface IRevisionResponse {
  revisions: IRevision[]
  current: number
  pages: number
  total: number
}

export interface Review {
  id: string
  name: string
  description: string
  percentage: number
  status:
    | 'Approved'
    | 'Rejected'
    | 'Revise & Resubmit'
    | 'Approved With Comments'
    | 'For Information'
    | 'Pending'
    | 'Open'
  statusCode: string
  reviewer: string
  lastUpdate: string
}

// New types for the hierarchical evidence structure
export interface Evidence {
  _id: string
  titleAr: string
  categoryId: string
  refNo: string
  percentage: number
  status: number // 0: Open, 1: Pending, 2: Approved, etc.
  statusUpdatedBy: string | null
  statusUpdatedAt: string | null
  createdBy: {
    _id: string
    email: string
  }
  isDeleted: boolean
  projectId: string
  createdAt: string
  updatedAt: string
  __v: number
  modifiedBy?: {
    _id: string
    email: string
  }
}

export interface EvidenceSubcategory {
  _id: string
  title?: string
  titleAr?: string
  refNo: string
  percentage: number
  isDeleted: boolean
  createdAt: string
  updatedAt: string
  __v: number
  projectId: string
  parentId: string
  evidences: Evidence[]
  id: string
}

export interface EvidenceCategory {
  _id: string
  titleAr: string
  refNo: string
  percentage: number
  parentId: string | null
  createdBy: {
    _id: string
    email: string
  }
  isDeleted: boolean
  projectId: string
  createdAt: string
  updatedAt: string
  __v: number
  children: EvidenceSubcategory[]
  evidences: Evidence[]
  id: string
}

export interface EvidenceCategoryResponse {
  success: boolean
  data: {
    evidenceCategory: EvidenceCategory[]
    current: number
    Pages: number
    total: number
  }
}

// Helper type for flattened table rows
export interface ReviewTableRow {
  id: string
  refNo: string
  name: string
  titleAr: string
  titleEn: string
  percentage: number
  status: string
  statusCode: string
  reviewer: string
  lastUpdate: string
  level: number // 0: category, 1: subcategory, 2: evidence
  type: 'category' | 'subcategory' | 'evidence'
  parentId?: string
}

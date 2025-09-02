export interface IEvidenceSubcategory {
  id: string
  titleAr: string
  titleEn?: string
  refNo?: string
}

export interface IEvidenceCategory {
  id: string
  titleAr: string
  refNo: string
  subCategories: IEvidenceSubcategory[]
}

export interface IEvidenceCategoriesResponse {
  success: boolean
  data: {
    categories: IEvidenceCategory[]
    current: number
    Pages: number
    total: number
  }
}

export interface IEvidenceOption {
  id: string
  titleAr: string
  titleEn: string
  type: 'category' | 'subcategory'
  refNo?: string
  parentId?: string
}

export interface IAddEvidenceCategoryRequest {
  titleAr: string
  titleEn?: string
  refNo?: string
  projectId: string
  parentId?: string
  isCategory: boolean
}

export interface IAddEvidenceCategoryResponse {
  success: boolean
  data: {
    category: IEvidenceCategory
  }
  message: string
}

// Evidence Review Notes interfaces
export interface IEvidenceReviewNoteRequest {
  evidenceId: string
  evidenceReviewId: string
  refNo: string
  pageNo: string
  contentAr: string
  status: string
  revision: number
}

export interface IEvidenceReviewNoteResponse {
  success: boolean
  data: any
  message: string
}

// Evidence Review interfaces
export interface IEvidenceReviewRequest {
  evidenceId: string
  responseAr: string
  responseEn: string
  responseAttachment?: File
  evidenceReviewAttachmentTypeId: string
}

export interface IEvidenceReviewResponse {
  success: boolean
  data: any
  message: string
}

// Bulk Evidence Review Notes interfaces
export interface IBulkEvidenceReviewNote {
  id?: string // Optional for new notes
  evidenceId: string
  evidenceReviewId: string
  refNo: string
  pageNo: string
  contentAr: string
  contentEn: string
  responseAr: string
  responseEn: string
  status: string
  revision: number
}

export interface IBulkEvidenceReviewNotesRequest {
  notes: IBulkEvidenceReviewNote[]
  commentAr?: string
  commentEn?: string
}

export interface IBulkEvidenceReviewNotesResponse {
  success: boolean
  data: any
  message: string
}

// Update Evidence interfaces
export interface IUpdateEvidenceRequest {
  titleAr?: string
  titleEn?: string
  projectId: string
  percentage?: number
  status?: number
}

export interface IUpdateEvidenceResponse {
  success: boolean
  data: any
  message: string
}

// Delete Evidence interfaces
export interface IDeleteEvidenceResponse {
  success: boolean
  data: any
  message: string
}

// Update Evidence Category interfaces
export interface IUpdateEvidenceCategoryRequest {
  titleAr?: string
  titleEn?: string
  projectId: string
  parentId?: string
  percentage?: number
}

export interface IUpdateEvidenceCategoryResponse {
  success: boolean
  data: any
  message: string
}

// Delete Evidence Category interfaces
export interface IDeleteEvidenceCategoryResponse {
  success: boolean
  data: any
  message: string
}

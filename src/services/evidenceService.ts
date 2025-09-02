import { Network, Urls } from '../api-config'
import {
  IEvidenceCategoriesResponse,
  IEvidenceOption,
  IAddEvidenceCategoryRequest,
  IAddEvidenceCategoryResponse,
  IEvidenceReviewNoteRequest,
  IEvidenceReviewNoteResponse,
  IEvidenceReviewRequest,
  IEvidenceReviewResponse,
  IBulkEvidenceReviewNotesRequest,
  IBulkEvidenceReviewNotesResponse,
  IUpdateEvidenceRequest,
  IUpdateEvidenceResponse,
  IDeleteEvidenceResponse,
  IUpdateEvidenceCategoryRequest,
  IUpdateEvidenceCategoryResponse,
  IDeleteEvidenceCategoryResponse
} from '../types/evidence'

// Helper function to parse reference numbers for sorting
const parseRefNo = (refNo: string | undefined): number[] => {
  if (!refNo) return [0]
  return refNo.split('.').map(num => parseInt(num) || 0)
}

// Helper function to compare reference numbers
const compareRefNo = (a: string | undefined, b: string | undefined): number => {
  const aNumbers = parseRefNo(a)
  const bNumbers = parseRefNo(b)

  const maxLength = Math.max(aNumbers.length, bNumbers.length)

  for (let i = 0; i < maxLength; i++) {
    const aNum = aNumbers[i] || 0
    const bNum = bNumbers[i] || 0

    if (aNum !== bNum) {
      return aNum - bNum
    }
  }

  return 0
}

// Transform API response to flat options array for dropdown
const transformToOptions = (categories: any[]): IEvidenceOption[] => {
  const options: IEvidenceOption[] = []

  categories.forEach(category => {
    // Add category option
    options.push({
      id: category.id,
      titleAr: category.titleAr,
      titleEn: category.titleEn,
      type: 'category',
      refNo: category.refNo
    })

    // Add subcategory options
    category.subCategories?.forEach((subcategory: any) => {
      options.push({
        id: subcategory.id,
        titleAr: subcategory.titleAr,
        titleEn: subcategory.titleEn,
        type: 'subcategory',
        refNo: subcategory.refNo,
        parentId: category.id
      })
    })
  })

  // Sort options by reference number
  return options.sort((a, b) => compareRefNo(a.refNo, b.refNo))
}

// Fetch evidence review attachment types from API
export const fetchEvidenceReviewAttachmentTypes = async (): Promise<any[]> => {
  try {
    const response: any = await Network.get(Urls.evidenceReviewAttachmentTypes)

    if (!response.ok) {
      console.error('Error fetching attachment types:', response.data?.message || 'Unknown error')
      return []
    }

    const data = response.data

    if (data.success && data.data) {
      return data.data
    }

    return []
  } catch (error) {
    console.error('Error fetching attachment types:', error)
    return []
  }
}

// Fetch evidence categories and subcategories from API
export const fetchEvidenceCategoriesSubcategories = async (): Promise<IEvidenceOption[]> => {
  try {
    const response: any = await Network.get(Urls.evidenceCategoriesSubcategories)

    if (!response.ok) {
      console.error('Error fetching evidence categories:', response.data?.message || 'Unknown error')
      return []
    }

    const data = response.data as IEvidenceCategoriesResponse

    if (data.success && data.data.categories) {
      return transformToOptions(data.data.categories)
    }

    return []
  } catch (error) {
    console.error('Error fetching evidence categories:', error)
    return []
  }
}

// Add new evidence category
export const addEvidenceCategory = async (
  requestData: IAddEvidenceCategoryRequest
): Promise<{ success: boolean; errorMessage?: string }> => {
  try {
    // Prepare the request body - only include fields that have actual values
    const requestBody: any = {
      titleAr: requestData.titleAr,
      projectId: requestData.projectId,
      isCategory: requestData.isCategory
    }

    // Add titleEn if it has a value and is not empty
    if (requestData.titleEn && requestData.titleEn.trim() !== '') {
      requestBody.titleEn = requestData.titleEn
    }

    // Add refNo only if it has a value and is not empty
    if (requestData.refNo && requestData.refNo.trim() !== '') {
      requestBody.refNo = requestData.refNo
    }

    // Add parentId only if it has a value and is not empty
    if (requestData.parentId && requestData.parentId.trim() !== '') {
      requestBody.parentId = requestData.parentId
    }

    const response: any = await Network.post(Urls.evidenceCategoriesAddCategory, requestBody)

    if (!response.ok) {
      const errorMessage = response.data?.message || 'Unknown error'
      console.error('Error adding evidence category:', errorMessage)
      return { success: false, errorMessage }
    }

    const data = response.data as IAddEvidenceCategoryResponse

    if (data.success) {
      return { success: true }
    }

    return { success: false, errorMessage: data.message || 'Failed to add evidence category' }
  } catch (error) {
    console.error('Error adding evidence category:', error)
    return { success: false, errorMessage: 'Network error occurred' }
  }
}

// Fetch specific evidence by ID with project context
export const fetchEvidenceById = async (evidenceId: string, projectId: string): Promise<any> => {
  try {
    const url = `${Urls.evidences}/${evidenceId}?projectId=${projectId}`
    const response: any = await Network.get(url)

    if (!response.ok) {
      console.error('Error fetching evidence:', response.data?.message || 'Unknown error')
      return null
    }

    const data = response.data

    if (data.success && data.data) {
      return data.data
    }

    return null
  } catch (error) {
    console.error('Error fetching evidence:', error)
    return null
  }
}

// Create evidence review notes in bulk
export const createBulkEvidenceReviewNotes = async (requestData: IBulkEvidenceReviewNotesRequest): Promise<boolean> => {
  try {
    const response: any = await Network.post(Urls.evidenceReviewNotesBulk, requestData)

    if (!response.ok) {
      console.error('Error creating bulk evidence review notes:', response.data?.message || 'Unknown error')
      return false
    }

    const data = response.data as IBulkEvidenceReviewNotesResponse

    if (data.success) {
      return true
    }

    return false
  } catch (error) {
    console.error('Error creating bulk evidence review notes:', error)
    return false
  }
}

// Create evidence review
export const createEvidenceReview = async (requestData: IEvidenceReviewRequest): Promise<boolean> => {
  try {
    // Create FormData for multipart/form-data request
    const formData = new FormData()
    formData.append('evidenceId', requestData.evidenceId)
    formData.append('responseAr', requestData.responseAr)
    formData.append('responseEn', requestData.responseEn)
    formData.append('evidenceReviewAttachmentTypeId', requestData.evidenceReviewAttachmentTypeId)

    // Add attachment if provided
    if (requestData.responseAttachment) {
      formData.append('responseAttachment', requestData.responseAttachment)
    }

    const response: any = await Network.post(Urls.evidenceReviews, formData)

    if (!response.ok) {
      console.error('Error creating evidence review:', response.data?.message || 'Unknown error')
      return false
    }

    const data = response.data as IEvidenceReviewResponse

    if (data.success) {
      return true
    }

    return false
  } catch (error) {
    console.error('Error creating evidence review:', error)
    return false
  }
}

// Delete evidence review note
export const deleteEvidenceReviewNote = async (noteId: string): Promise<boolean> => {
  try {
    const url = `${Urls.evidenceReviewNotesDelete}/${noteId}`
    const response: any = await Network.delete(url)

    if (!response.ok) {
      console.error('Error deleting evidence review note:', response.data?.message || 'Unknown error')
      return false
    }

    const data = response.data

    if (data.success) {
      return true
    }

    return false
  } catch (error) {
    console.error('Error deleting evidence review note:', error)
    return false
  }
}

// Update evidence
export const updateEvidence = async (evidenceId: string, requestData: IUpdateEvidenceRequest): Promise<boolean> => {
  try {
    const url = `${Urls.evidencesUpdate}/${evidenceId}`
    const response: any = await Network.put(url, requestData)

    if (!response.ok) {
      console.error('Error updating evidence:', response.data?.message || 'Unknown error')
      return false
    }

    const data = response.data as IUpdateEvidenceResponse

    if (data.success) {
      return true
    }

    return false
  } catch (error) {
    console.error('Error updating evidence:', error)
    return false
  }
}

// Delete evidence
export const deleteEvidence = async (evidenceId: string, projectId: string): Promise<boolean> => {
  try {
    const url = `${Urls.evidencesDelete}/${evidenceId}`
    const headers = {
      'x-project-id': projectId
    }
    const response: any = await Network.delete(url, {}, headers)

    if (!response.ok) {
      console.error('Error deleting evidence:', response.data?.message || 'Unknown error')
      return false
    }

    const data = response.data as IDeleteEvidenceResponse

    if (data.success) {
      return true
    }

    return false
  } catch (error) {
    console.error('Error deleting evidence:', error)
    return false
  }
}

// Update evidence category
export const updateEvidenceCategory = async (
  categoryId: string,
  requestData: IUpdateEvidenceCategoryRequest,
  projectId: string
): Promise<boolean> => {
  try {
    const url = `${Urls.evidenceCategoriesUpdateCategory}/${categoryId}`
    const headers = {
      'x-project-id': projectId
    }
    const response: any = await Network.put(url, requestData, headers)

    if (!response.ok) {
      console.error('Error updating evidence category:', response.data?.message || 'Unknown error')
      return false
    }

    const data = response.data as IUpdateEvidenceCategoryResponse

    if (data.success) {
      return true
    }

    return false
  } catch (error) {
    console.error('Error updating evidence category:', error)
    return false
  }
}

// Delete evidence category
export const deleteEvidenceCategory = async (categoryId: string, projectId: string): Promise<boolean> => {
  try {
    const url = `${Urls.evidenceCategoriesDeleteCategory}/${categoryId}`
    const headers = {
      'x-project-id': projectId
    }
    const response: any = await Network.delete(url, {}, headers)

    if (!response.ok) {
      console.error('Error deleting evidence category:', response.data?.message || 'Unknown error')
      return false
    }

    const data = response.data as IDeleteEvidenceCategoryResponse

    if (data.success) {
      return true
    }

    return false
  } catch (error) {
    console.error('Error deleting evidence category:', error)
    return false
  }
}

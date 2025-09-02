import { Review, EvidenceCategoryResponse, ReviewTableRow } from '../types/review'
import { api } from '../api-config'
import i18n from '../configs/i18n'

// Helper function to generate localized error messages
const getLocalizedErrorMessage = (status: number, problem: string): string => {
  const baseMessage = i18n.t('API request failed')
  let errorType = i18n.t('UNKNOWN_ERROR')
  
  // Map response problems to localized error types
  switch (problem) {
    case 'CLIENT_ERROR':
      errorType = i18n.t('CLIENT_ERROR')
      break
    case 'SERVER_ERROR':
      errorType = i18n.t('SERVER_ERROR')
      break
    case 'NETWORK_ERROR':
      errorType = i18n.t('NETWORK_ERROR')
      break
    case 'TIMEOUT_ERROR':
      errorType = i18n.t('TIMEOUT_ERROR')
      break
    default:
      errorType = i18n.t('UNKNOWN_ERROR')
      break
  }
  
  return `${baseMessage}: ${status} - ${errorType}`
}

// Helper function to get status text from status code
const getStatusText = (status: number): string => {
  switch (status) {
    case 0:
      return 'Open'
    case 1:
      return 'Pending'
    case 2:
      return 'Approved'
    case 3:
      return 'Approved With Comments'
    case 4:
      return 'Revise & Resubmit'
    case 5:
      return 'Rejected'
    case 6:
      return 'For Information'
    default:
      return 'Open'
  }
}

// Helper function to get status code from status
const getStatusCode = (status: number): string => {
  switch (status) {
    case 0:
      return 'O'
    case 1:
      return 'P'
    case 2:
      return 'A'
    case 3:
      return 'B'
    case 4:
      return 'C'
    case 5:
      return 'D'
    case 6:
      return 'E'
    default:
      return 'O'
  }
}

// Helper function to get reviewer name
const getReviewerName = (evidence: any): string => {
  if (!evidence) return '-'

  const currentLanguage = i18n.language || 'en'
  
  // Check modifiedBy first
  if (evidence.modifiedBy) {
    const user = evidence.modifiedBy
    
    // Use Arabic name if available and locale is Arabic
    if (currentLanguage === 'ar' && user.nameAr) {
      return user.nameAr
    }
    
    // Use English name if available
    if (user.nameEn) {
      return user.nameEn
    }
    
    // Fall back to name property
    if (user.name) {
      return user.name
    }
    
    // Fall back to email extraction if names not available
    if (user.email) {
      const emailName = user.email.split('@')[0]
      return `م/ ${emailName.charAt(0).toUpperCase() + emailName.slice(1)}`
    }
  }
  
  // Check createdBy as fallback
  if (evidence.createdBy) {
    const user = evidence.createdBy
    
    // Use Arabic name if available and locale is Arabic
    if (currentLanguage === 'ar' && user.nameAr) {
      return user.nameAr
    }
    
    // Use English name if available
    if (user.nameEn) {
      return user.nameEn
    }
    
    // Fall back to name property
    if (user.name) {
      return user.name
    }
    
    // Fall back to email extraction if names not available
    if (user.email) {
      const emailName = user.email.split('@')[0]
      return `م/ ${emailName.charAt(0).toUpperCase() + emailName.slice(1)}`
    }
  }
  
  return '-'
}

// Helper function to format date
const formatDate = (dateString: string | null): string => {
  if (!dateString) return '-'
  const date = new Date(dateString)
  return `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(
    2,
    '0'
  )}`
}

// Transform hierarchical data to flat table rows
const transformToTableRows = (categories: any[]): ReviewTableRow[] => {
  const rows: ReviewTableRow[] = []

  categories.forEach(category => {
    // Safety check for category
    if (!category || !category._id) {
      console.warn('Invalid category found:', category)
      return
    }

    // Add category row
    rows.push({
      id: category._id,
      refNo: category.refNo || '',
      name: category.titleEn || category.titleAr || '',
      titleAr: category.titleAr || '',
      titleEn: category.titleEn || '',
      percentage: category.percentage || 0,
      status: '',
      statusCode: '',
      reviewer: '',
      lastUpdate: '',
      level: 0,
      type: 'category'
    })

    // Add subcategory rows
    category.children?.forEach((subcategory: any) => {
      // Safety check for subcategory
      if (!subcategory || !subcategory._id) {
        console.warn('Invalid subcategory found:', subcategory)
        return
      }

      rows.push({
        id: subcategory._id,
        refNo: subcategory.refNo || '',
        name: subcategory.titleEn || subcategory.titleAr || subcategory.title || '',
        titleAr: subcategory.titleAr || subcategory.title || '',
        titleEn: subcategory.titleEn || '',
        percentage: subcategory.percentage || 0,
        status: '',
        statusCode: '',
        reviewer: '',
        lastUpdate: '',
        level: 1,
        type: 'subcategory',
        parentId: category._id
      })

      // Add evidence rows
      subcategory.evidences?.forEach((evidence: any) => {
        // Safety check for evidence
        if (!evidence || !evidence._id) {
          console.warn('Invalid evidence found:', evidence)
          return
        }

        rows.push({
          id: evidence._id,
          refNo: evidence.refNo || '',
          name: evidence.titleEn || evidence.titleAr || '',
          titleAr: evidence.titleAr || '',
          titleEn: evidence.titleEn || '',
          percentage: evidence.percentage || 0,
          status: getStatusText(evidence.status),
          statusCode: getStatusCode(evidence.status),
          reviewer: getReviewerName(evidence),
          lastUpdate: formatDate(evidence.statusUpdatedAt || evidence.updatedAt),
          level: 2,
          type: 'evidence',
          parentId: subcategory._id
        })
      })
    })

    // Add direct evidences under category (if any)
    category.evidences?.forEach((evidence: any) => {
      // Safety check for evidence
      if (!evidence || !evidence._id) {
        console.warn('Invalid evidence found:', evidence)
        return
      }

      rows.push({
        id: evidence._id,
        refNo: evidence.refNo || '',
        name: evidence.titleEn || evidence.titleAr || '',
        titleAr: evidence.titleAr || '',
        titleEn: evidence.titleEn || '',
        percentage: evidence.percentage || 0,
        status: getStatusText(evidence.status),
        statusCode: getStatusCode(evidence.status),
        reviewer: getReviewerName(evidence),
        lastUpdate: formatDate(evidence.statusUpdatedAt || evidence.updatedAt),
        level: 2,
        type: 'evidence',
        parentId: category._id
      })
    })
  })

  return rows
}

// Fetch evidence categories from API
export const fetchEvidenceCategories = async (): Promise<ReviewTableRow[]> => {
  try {
    // Import the api client
    const { api } = await import('../api-config')

    // Get auth token without project ID for this endpoint
    const getAuthToken = (): string | null => {
      try {
        const authData = localStorage.getItem('pfc-auth')
        if (authData) {
          const parsed = JSON.parse(authData)
          return parsed.state.token
        }
      } catch (error) {
        console.error('Error getting auth token:', error)
      }
      return null
    }

    const token = getAuthToken()

    if (!token) {
      throw new Error('No auth token found')
    }

    // Make the API call with custom headers (no project ID)
    const response = await api.get(
      '/evidence-categories/',
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json'
          // Note: Not including x-project-id header
        }
      }
    )

    if (!response.ok) {
      throw new Error(getLocalizedErrorMessage(response.status, response.problem))
    }

    const data = response.data as EvidenceCategoryResponse

    if (data.success && data.data.evidenceCategory) {
      const transformedRows = transformToTableRows(data.data.evidenceCategory)
      return transformedRows
    }

    return []
  } catch (error) {
    console.error('Error fetching evidence categories:', error)
    throw error // Re-throw to let the store handle it
  }
}

import React from 'react'
import ReviewsView from 'src/views/apps/reviews'

const ReviewsPage = () => <ReviewsView />

ReviewsPage.acl = {
  subject: 'review-management',
  action: 'view'
}

export default ReviewsPage

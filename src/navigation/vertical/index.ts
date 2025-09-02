// ** Type import
import { VerticalNavItemsType } from 'src/@core/layouts/types'

const navigation = (t?: any): VerticalNavItemsType => {
  return [
    {
      title: t ? t('Home') : 'Home',
      path: '/home',
      icon: 'tabler:home',
      action: 'view',
      subject: 'dashboard-management'
    },
    {
      title: t ? t('My Profile') : 'My Profile',
      path: '/profile',
      icon: 'tabler:user'
    },
    {
      title: t ? t('Reports') : 'Reports',
      path: '/reports',
      icon: 'iconoir:stats-report',
      action: 'view',
      subject: 'report-management'
    },
    {
      path: '/meeting-minutes',
      title: t ? t('Meeting Minutes') : 'Meeting Minutes',
      icon: 'tabler:calendar-event',
      action: 'view',
      subject: 'meeting-management'
    },
    {
      path: '/reviews',
      title: t ? t('Reviews') : 'Reviews',
      icon: 'tabler:clipboard-list',
      action: 'view',
      subject: 'review-management'
    },
    {
      title: t ? t('Documents') : 'Documents',
      path: '/documents',
      icon: 'tabler:folder',
      action: 'view',
      subject: 'documents-management'
    },
    {
      title: t ? t('Timetable') : 'Timetable',
      path: '/timetable',
      icon: 'tabler:list',
      action: 'view',
      subject: 'timetable-management'
    },
    {
      title: t ? t('Roles & Permissions') : 'Roles & Permissions',
      path: '/roles',
      icon: 'tabler:lock',
      action: 'view',
      subject: 'role-management'
    },
    {
      title: t ? t('Users') : 'Users',
      path: '/users',
      icon: 'tabler:users',
      action: 'view',
      subject: 'user-management'
    },
    {
      title: t ? t('Job Titles') : 'Job Titles',
      path: '/jobtitles',
      icon: 'tabler:briefcase',
      action: 'view',
      subject: 'job-title-management'
    },
    {
      path: '/companies',
      title: t ? t('Companies') : 'Companies',
      icon: 'pixel:tech-companies',
      action: 'view',
      subject: 'company-management'
    },
    {
      path: '/projects',
      title: t ? t('Projects') : 'Projects',
      icon: 'tabler:building-warehouse',
      action: 'view',
      subject: 'project-management'
    }
  ]
}

export default navigation

// ** Type import
import { HorizontalNavItemsType } from 'src/@core/layouts/types'

const navigation = (t?: any): HorizontalNavItemsType => [
  {
    title: t ? t('Home') : 'Home',
    path: '/home',
    icon: 'tabler:smart-home',
  },
  {
    title: t ? t('Second Page') : 'Second Page',
    path: '/second-page',
    icon: 'tabler:mail',
  },
  {
    path: '/acl',
    action: 'read',
    subject: 'acl-page',
    title: t ? t('Access Control') : 'Access Control',
    icon: 'tabler:shield',
  }
]

export default navigation

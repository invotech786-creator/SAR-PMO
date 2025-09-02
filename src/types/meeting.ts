export interface ITranslatableText {
  ar: string
  en: string
}

export interface IAgendaItem {
  ar: string
  en: string
}

export interface IDiscussionSubject {
  ar: string
  en: string
}

export interface IMeeting {
  _id: string
  title: ITranslatableText
  purpose: ITranslatableText
  date: string
  startTime: string
  endTime: string
  status: 'confirmed' | 'partially_confirmed' | 'not_confirmed' | 'declined' | 'tentative'
  organizerId: {
    _id: string
    nameAr: string
    nameEn: string
    email: string
  } | string
  locationId: {
    _id: string
    nameAr: string
    nameEn: string
  } | string
  meetingAgenda: IAgendaItem[]
  previousProcesses: IPreviousProcess[]
  processes: IProcess[]
  discussion_subjects: IDiscussionSubject[]
  participants: IParticipant[]
  projectId: string
  createdBy: {
    _id: string
    nameAr: string
    nameEn: string
    email: string
  } | string
  modifiedBy?: {
    _id: string
    nameAr: string
    nameEn: string
    email: string
  } | string
  isDeleted: boolean
  createdAt: string
  updatedAt: string
  __v: number
}

export interface IParticipant {
  _id?: string
  user: {
    _id: string
    nameAr: string
    nameEn: string
    email: string
  } | string
  jobTitle: {
    _id: string
    nameAr: string
    nameEn: string
  } | string
  status: 'confirmed' | 'not_confirmed' | 'tentative' | 'declined'
  joinedAt?: string
}

export interface IPreviousProcess {
  _id?: string
  previousProcesses: string
  deliver_date: string
  status: 'pending' | 'in_progress' | 'late' | 'done'
  company: string | { _id: string, nameAr: string, nameEn: string }
}

export interface IProcess {
  _id?: string
  process: string
  deliver_date: string
  status: 'pending' | 'in_progress' | 'late' | 'done'
  company: string | { _id: string, nameAr: string, nameEn: string }
}

export interface IMeetingFormData {
  title: ITranslatableText
  purpose: ITranslatableText
  date: string
  startTime: string
  endTime: string
  status: 'confirmed' | 'partially_confirmed' | 'not_confirmed' | 'declined' | 'tentative'
  organizerId: string
  locationId: string
  meetingAgenda: IAgendaItem[]
  previousProcesses: {
    previousProcesses: string
    deliver_date: string
    status: string
    company: string
  }[]
  processes: {
    process: string
    deliver_date: string
    status: string
    company: string
  }[]
  discussion_subjects: IDiscussionSubject[]
  participants: {
    user: string
    status?: string
  }[]
}

export const ProcessStatusOptions = [
  { value: 'pending', label: 'Pending', labelAr: 'قيد الانتظار' },
  { value: 'in_progress', label: 'In Progress', labelAr: 'قيد التنفيذ' },
  { value: 'late', label: 'Late', labelAr: 'متأخر' },
  { value: 'done', label: 'Done', labelAr: 'مكتمل' }
]

export const ParticipantStatusOptions = [
  { value: 'confirmed', label: 'Confirmed', labelAr: 'مؤكد' },
  { value: 'not_confirmed', label: 'Not Confirmed', labelAr: 'غير مؤكد' },
  { value: 'tentative', label: 'Tentative', labelAr: 'مؤقت' },
  { value: 'declined', label: 'Declined', labelAr: 'رفض' }
]

export const MeetingStatusOptions = [
  { value: 'confirmed', label: 'Confirmed', labelAr: 'مؤكد' },
  { value: 'partially_confirmed', label: 'Partially Confirmed', labelAr: 'مؤكد جزئياً' },
  { value: 'not_confirmed', label: 'Not Confirmed', labelAr: 'غير مؤكد' },
  { value: 'declined', label: 'Declined', labelAr: 'مرفوض' },
  { value: 'tentative', label: 'Tentative', labelAr: 'مؤقت' }
]

export interface ILocation {
  _id: string
  nameAr: string
  nameEn: string
  isActive: boolean
}

export interface IMeetingProcess {
  _id: string
  name: string
  nameEn: string
  description?: string
  descriptionEn?: string
  isActive: boolean
}

export interface ICompany {
  _id: string
  nameAr: string
  nameEn: string
  email?: string
  isActive: boolean
}

export interface IUser {
  _id: string
  nameAr: string
  nameEn: string
  email: string
  isActive: boolean
}

export interface IJobTitle {
  _id: string
  nameAr: string
  nameEn: string
  isActive: boolean
}

export const calculateMeetingStatus = (participants: IParticipant[]): 'confirmed' | 'partially_confirmed' | 'not_confirmed' | 'declined' | 'tentative' => {
  if (!participants || participants.length === 0) {
    return 'not_confirmed'
  }

  const confirmedCount = participants.filter(p => p.status === 'confirmed').length
  const notConfirmedCount = participants.filter(p => p.status === 'not_confirmed').length
  const tentativeCount = participants.filter(p => p.status === 'tentative').length
  const declinedCount = participants.filter(p => p.status === 'declined').length
  const totalParticipants = participants.length

  // If all participants are declined
  if (declinedCount === totalParticipants) {
    return 'declined'
  }

  // If all participants are tentative
  if (tentativeCount === totalParticipants) {
    return 'tentative'
  }

  // If all participants are confirmed
  if (confirmedCount === totalParticipants) {
    return 'confirmed'
  }
  
  // If all participants are not confirmed
  if (notConfirmedCount === totalParticipants) {
    return 'not_confirmed'
  }

  // If all participants are either not confirmed or declined
  if ((notConfirmedCount + declinedCount) === totalParticipants) {
    return 'not_confirmed'
  }

  // If there are tentative participants (and mix of tentative/declined), prioritize tentative
  if (tentativeCount > 0 && (tentativeCount + declinedCount) === totalParticipants) {
    return 'tentative'
  }
  
  // If there's any mix of statuses
  return 'partially_confirmed'
}

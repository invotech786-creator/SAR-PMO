export interface ICalendarHour {
  from: string
  to: string
}

export interface ICalendarDay {
  type: string
  hours: ICalendarHour[]
}

export interface ICalendarException {
  from: Date
  to: Date
  type: string
}

export interface ICalendar {
  unique_id: number
  parent_unique_id?: number
  name: string
  type: string
  personal: boolean
  sunday: ICalendarDay
  monday: ICalendarDay
  tuesday: ICalendarDay
  wednesday: ICalendarDay
  thursday: ICalendarDay
  friday: ICalendarDay
  saturday: ICalendarDay
  exceptions: ICalendarException[]
}

export interface IAvailability {
  start: Date
  end: Date
  units: number
}

export interface IResource {
  max_units?: number
  accrue_at?: string
  workgroup?: string
  type?: string
  created?: Date
  budget?: boolean
  guid?: string
  active?: boolean
  booking_type?: string
  calendar_unique_id?: number
  calculate_costs_from_units?: boolean
  default_units?: number
  availability_table: IAvailability[]
}

export interface ITask {
  start?: Date
  leveling_delay_units?: string
  cost?: number
  baseline_cost?: number
  actual_cost?: number
  remaining_cost?: number
  name: string
  wbs?: string
  constraint_type?: string
  critical?: boolean
  priority?: number
  baseline_duration?: number
  actual_duration?: number
  duration?: number
  remaining_duration?: number
  percent_complete?: number
  early_start?: Date
  early_finish?: Date
  late_start?: Date
  late_finish?: Date
  actual_start?: Date
  baseline_start?: Date
  baseline_finish?: Date
  text5?: string
  unique_id: number
  summary?: boolean
  created?: Date
  resume?: Date
  stop?: Date
  outline_number?: string
  type?: string
  fixed_cost_accrual?: string
  leveling_can_split?: boolean
  level_assignments?: boolean
  complete_through?: Date
  guid?: string
  active?: boolean
  baseline_estimated_duration?: number
  baseline_estimated_start?: Date
  baseline_estimated_finish?: Date
  baseline_fixed_cost_accrual?: string
  scheduled_duration?: number
  scheduled_finish?: Date
  scheduled_start?: Date
  recalc_outline_codes?: boolean
  expanded?: boolean
  finish?: Date
  activity_percent_complete?: number
  relationships?: {
    predecessors?: Array<{
      taskId: string | number
      type: 'FS' | 'SS' | 'FF' | 'SF'
      lag?: {
        value: number
        units: 'm' | 'h' | 'd' | 'ed' // minutes, hours, days, elapsed days
      }
    }>
    successors?: Array<{
      taskId: string | number
      type: 'FS' | 'SS' | 'FF' | 'SF'
      lag?: {
        value: number
        units: 'm' | 'h' | 'd' | 'ed'
      }
    }>
  }
}

export interface IAssignment {
  start?: Date
  actual_work?: number
  assignment_units?: number
  work?: number
  baseline_start?: Date
  actual_start?: Date
  baseline_finish?: Date
  unique_id: number
  task_unique_id: number
  regular_work?: number
  percent_work_complete?: number
  work_variance?: number
  created?: Date
  guid?: string
  resume?: Date
  stop?: Date
  rate_source?: string
  calculate_costs_from_units?: boolean
  remaining_assignment_units?: number
  finish?: Date
}

export interface ICustomField {
  field_type_class: string
  field_type: string
  field_alias: string
}

export interface ITimetable {
  _id: string
  property_values?: Map<string, any>
  custom_properties?: any
  custom_fields: ICustomField[]
  calendars: ICalendar[]
  resources: IResource[]
  tasks: ITask[]
  assignments: IAssignment[]
  importedBy: string
  importedAt: Date
  importedFrom: string
  createdAt: Date
  updatedAt: Date
}

export interface ITimetableHistory {
  _id: string
  importedFrom: string
  importedAt: Date
  importedBy: {
    _id: string
    nameAr: string
    nameEn: string
  }
  fileType?: string
}

export interface ITimetableUpload {
  file: File
}

// Filter types
export interface ITimetableFilter {
  name?: string
  start_date?: string
  duration_from?: number
  duration_to?: number
  planned_from?: number
  planned_to?: number
  actual_from?: number
  actual_to?: number
  cost_from?: number
  cost_to?: number
  custom_start_date?: Date
  custom_end_date?: Date
}

// Display options
export interface ITimetableViewOptions {
  showCriticalPath: boolean
  showBaseline: boolean
  showOverlay: boolean
  zoomLevel: number
  viewMode: 'gantt' | 'timeline' | 'table'
}

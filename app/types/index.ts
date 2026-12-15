// Field names follow the ERD
export type Condition = 'Good' | 'Fair' | 'Poor'
export type OperationalStatus = 'Available' | 'In Use' | 'Under Maintenance' | 'Out of Service'
export type InspectionResult = 'Passed' | 'Requires Maintenance' | 'Failed'

export interface Role { role_id: number; role_name: string; description: string; created_at: string }
export interface User {
  user_id: number; role_id: number; full_name: string; email: string
  is_active: boolean; created_at: string; updated_at: string
}
export interface Category { category_id: number; category_name: string; description: string; created_at: string }
export interface EquipmentModel {
  model_id: number; category_id: number; model_name: string; manufacturer: string; description: string; created_at: string
}
export interface Site {
  site_id: number; site_name: string; location_description: string; site_status: 'Active' | 'Inactive'; created_at: string
}
export interface Equipment {
  equipment_id: number; asset_code: string; equipment_name: string; model_id: number; site_id: number
  serial_number: string; purchase_date: string
  operational_status: OperationalStatus; condition_status: Condition
  created_at: string; updated_at: string
}
export interface Assignment {
  assignment_id: number; equipment_id: number; site_id: number
  assigned_by: number; assigned_to_user_id: number
  assigned_at: string; returned_at: string | null; notes: string
}
export interface MaintenanceType { maintenance_type_id: number; type_name: string; description: string; created_at: string }
export interface Schedule {
  schedule_id: number; equipment_id: number; maintenance_type_id: number; schedule_date: string
  description: string; status: 'Scheduled' | 'Overdue' | 'Completed'; created_by: number; created_at: string
}
export interface MaintenanceRecord {
  maintenance_id: number; equipment_id: number; performed_by: number; schedule_id: number | null
  maintenance_type_id: number; description: string; maintenance_date: string; cost: number | null
  status: 'In Progress' | 'Completed'; created_at: string
}
export interface Inspection {
  inspection_id: number; equipment_id: number; inspected_by: number; inspection_date: string
  condition_status: Condition; findings: string; recommendations: string
  result_status: InspectionResult; created_at: string
}
export interface ActivityLog {
  log_id: number; user_id: number; action: string; entity_type: string; entity_id: number
  details: string; created_at: string
}

export interface Tables {
  roles: Role[]
  users: User[]
  equipment_categories: Category[]
  equipment_models: EquipmentModel[]
  mining_sites: Site[]
  equipment: Equipment[]
  equipment_assignments: Assignment[]
  maintenance_types: MaintenanceType[]
  maintenance_schedules: Schedule[]
  maintenance_records: MaintenanceRecord[]
  inspection_records: Inspection[]
  activity_logs: ActivityLog[]
}
export type TableName = keyof Tables
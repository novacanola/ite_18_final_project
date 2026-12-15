// Fictional sample data
import type { Tables, Condition, OperationalStatus } from '../../app/types'

const at = (date: string) => `${date}T08:00:00+08:00`
const created = at('2026-01-05')

const role = (role_id: number, role_name: string, description: string) => ({ role_id, role_name, description, created_at: created })

const user = (user_id: number, role_id: number, full_name: string, email: string) =>
  ({ user_id, role_id, full_name, email, is_active: true, created_at: created, updated_at: created })

const category = (category_id: number, category_name: string, description: string) =>
  ({ category_id, category_name, description, created_at: created })

const model = (model_id: number, category_id: number, manufacturer: string, model_name: string) =>
  ({ model_id, category_id, manufacturer, model_name, description: '', created_at: created })

const site = (site_id: number, site_name: string, province: string, site_status: 'Active' | 'Inactive' = 'Active') =>
  ({ site_id, site_name, location_description: province, site_status, created_at: created })

// model_id is the same number as equipment_id in this sample
const machine = (equipment_id: number, asset_code: string, equipment_name: string, site_id: number,
  operational_status: OperationalStatus, condition_status: Condition, purchase_date: string) => ({
  equipment_id, asset_code, equipment_name, model_id: equipment_id, site_id,
  serial_number: `SN-${asset_code}`, purchase_date, operational_status, condition_status,
  created_at: created, updated_at: created
})

const type = (maintenance_type_id: number, type_name: string, description: string) =>
  ({ maintenance_type_id, type_name, description, created_at: created })

const schedule = (schedule_id: number, equipment_id: number, schedule_date: string, maintenance_type_id: number,
  description: string, status: 'Scheduled' | 'Overdue' = 'Scheduled') =>
  ({ schedule_id, equipment_id, maintenance_type_id, schedule_date, description, status, created_by: 2, created_at: created })

const record = (maintenance_id: number, equipment_id: number, maintenance_date: string, maintenance_type_id: number,
  description: string, cost: number | null, performed_by: number, schedule_id: number | null = null) => ({
  maintenance_id, equipment_id, performed_by, schedule_id, maintenance_type_id, description, maintenance_date, cost,
  status: cost === null ? 'In Progress' as const : 'Completed' as const, created_at: at(maintenance_date)
})

const RESULT = { Good: 'Passed', Fair: 'Requires Maintenance', Poor: 'Failed' } as const
const inspection = (inspection_id: number, equipment_id: number, inspection_date: string, inspected_by: number,
  condition_status: Condition, findings: string, recommendations: string) => ({
  inspection_id, equipment_id, inspected_by, inspection_date, condition_status, findings, recommendations,
  result_status: RESULT[condition_status], created_at: at(inspection_date)
})

const log = (log_id: number, user_id: number, date: string, entity_type: string, entity_id: number, action: string, details: string) =>
  ({ log_id, user_id, action, entity_type, entity_id, details, created_at: at(date) })

export const seed: Tables = {
  roles: [
    role(1, 'Admin', 'Manages accounts and roles'),
    role(2, 'Equipment Manager', 'Adds and assigns equipment'),
    role(3, 'Maintenance Staff', 'Maintains and inspects equipment')
  ],
  users: [
    user(1, 1, 'Maria Santos', 'maria.santos@example.com'),
    user(2, 2, 'Juan Dela Cruz', 'juan.delacruz@example.com'),
    user(3, 3, 'Pedro Reyes', 'pedro.reyes@example.com'),
    user(4, 3, 'Liza Gomez', 'liza.gomez@example.com')
  ],
  equipment_categories: [
    category(1, 'Excavator', 'Digging and earth-moving machines'),
    category(2, 'Bulldozer', 'Pushing and grading machines'),
    category(3, 'Dump Truck', 'Haul trucks for ore and waste'),
    category(4, 'Drilling Machine', 'Blast-hole and exploration drills'),
    category(5, 'Crane', 'Lifting and positioning equipment')
  ],
  equipment_models: [
    model(1, 1, 'Komatsu', 'PC210'),
    model(2, 2, 'Caterpillar', 'D6'),
    model(3, 3, 'Volvo', 'A40G'),
    model(4, 4, 'Atlas Copco', 'ROC D7'),
    model(5, 5, 'Liebherr', 'LTM 1100')
  ],
  mining_sites: [
    site(1, 'Butuan City', 'Agusan del Norte'),
    site(2, 'Bayugan City', 'Agusan del Sur'),
    site(3, 'Iligan City', 'Lanao del Norte'),
    site(4, 'Surigao City', 'Surigao del Norte'),
    site(5, 'Davao City', 'Davao del Sur'),
    site(6, 'Tandag City', 'Surigao del Sur', 'Inactive')
  ],
  equipment: [
    machine(1, 'EXC-001', 'Excavator 01', 1, 'In Use', 'Good', '2022-03-12'),
    machine(2, 'BLD-001', 'Bulldozer 01', 2, 'Available', 'Good', '2021-07-03'),
    machine(3, 'DMP-001', 'Dump Truck 01', 3, 'Under Maintenance', 'Fair', '2020-01-20'),
    machine(4, 'DRL-001', 'Drilling Machine 01', 4, 'Out of Service', 'Poor', '2019-05-09'),
    machine(5, 'CRN-001', 'Crane 01', 5, 'Available', 'Good', '2022-11-28')
  ],
  equipment_assignments: [
    { assignment_id: 1, equipment_id: 1, site_id: 1, assigned_by: 2, assigned_to_user_id: 3, assigned_at: at('2026-10-12'), returned_at: null, notes: '' }
  ],
  maintenance_types: [
    type(1, 'Preventive', 'Planned service to avoid breakdowns'),
    type(2, 'Corrective', 'Repair of a fault'),
    type(3, 'Inspection', 'Scheduled safety check')
  ],
  maintenance_schedules: [
    schedule(1, 3, '2026-10-06', 2, 'Hydraulic hose replacement', 'Overdue'),
    schedule(2, 4, '2026-10-24', 1, 'Next scheduled preventive service'),
    schedule(3, 1, '2026-11-20', 1, '250-hour service'),
    schedule(4, 2, '2026-12-04', 1, 'Filter and fluid change'),
    schedule(5, 5, '2026-12-12', 3, 'Annual load inspection')
  ],
  maintenance_records: [
    record(1, 3, '2026-10-14', 2, 'Hydraulic hose replacement', null, 3, 1),
    record(2, 2, '2026-10-02', 1, 'Filter and fluid change', 18500, 3),
    record(3, 5, '2026-09-30', 1, 'Wire rope check and lubrication', 9200, 4),
    record(4, 1, '2026-09-18', 1, 'Track tension adjustment', 12300, 3),
    record(5, 3, '2026-08-29', 1, 'Engine oil and filter change', 14800, 4),
    record(6, 4, '2026-07-15', 2, 'Hydraulic pump service', 21000, 3)
  ],
  inspection_records: [
    inspection(1, 2, '2026-10-12', 3, 'Good', 'All systems normal.', 'No action needed.'),
    inspection(2, 3, '2026-10-09', 3, 'Fair', 'Minor hydraulic leak.', 'Check and repair hydraulic system.'),
    inspection(3, 4, '2026-10-07', 4, 'Poor', 'Engine overheating observed.', 'Inspect cooling system and fix issue.'),
    inspection(4, 1, '2026-10-05', 4, 'Good', 'No major issues found.', 'Continue regular maintenance.'),
    inspection(5, 5, '2026-10-01', 3, 'Good', 'Routine check passed.', 'No action needed.'),
    inspection(6, 1, '2026-09-21', 3, 'Fair', 'Wear on tires.', 'Replace tires within 2 weeks.'),
    inspection(7, 2, '2026-09-14', 4, 'Good', 'All systems normal.', 'Continue regular maintenance.'),
    inspection(8, 3, '2026-09-08', 4, 'Good', 'Routine check passed.', 'No action needed.'),
    inspection(9, 4, '2026-09-02', 3, 'Fair', 'Slight track wear observed.', 'Schedule corrective service.'),
    inspection(10, 5, '2026-08-27', 4, 'Good', 'No major issues found.', 'Continue regular maintenance.'),
    inspection(11, 1, '2026-08-19', 3, 'Good', 'All systems normal.', 'No action needed.'),
    inspection(12, 2, '2026-08-11', 3, 'Good', 'Routine check passed.', 'Continue regular maintenance.')
  ],
  activity_logs: [
    log(1, 3, '2026-10-14', 'Maintenance', 1, 'Started maintenance', 'DMP-001 · Hydraulic hose replacement'),
    log(2, 3, '2026-10-12', 'Inspection', 1, 'Recorded inspection', 'BLD-001 · All systems normal.'),
    log(3, 3, '2026-10-09', 'Inspection', 2, 'Recorded inspection', 'DMP-001 · Minor hydraulic leak.'),
    log(4, 4, '2026-10-07', 'Inspection', 3, 'Recorded inspection', 'DRL-001 · Engine overheating observed.'),
    log(5, 3, '2026-10-02', 'Maintenance', 2, 'Completed maintenance', 'BLD-001 · Filter and fluid change')
  ]
}
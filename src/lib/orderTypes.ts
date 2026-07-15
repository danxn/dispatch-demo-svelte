export const PROBLEM_TYPES = ['leak', 'no_heat', 'moving', 'other'] as const
export type ProblemType = (typeof PROBLEM_TYPES)[number]

export const ORDER_STATUSES = ['new', 'assigned', 'in_progress', 'done'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const PROBLEM_LABELS: Record<ProblemType, string> = {
  leak:    'Water leak',
  no_heat: 'No heat',
  moving:  'Moving quote',
  other:   'Other',
}

export const STATUS_LABELS: Record<OrderStatus, string> = {
  new:         'New',
  assigned:    'Assigned',
  in_progress: 'In progress',
  done:        'Done',
}

export interface Technician {
  id:   string
  name: string
}

export interface Order {
  id:           string
  customerName: string
  phone:        string
  address:      string
  problemType:  ProblemType
  description:  string
  status:       OrderStatus
  technicianId: string | null
  technician:   Technician | null
  // Populated only for storm-demo orders (see src/lib/server/simulator.ts) —
  // real customer submissions leave these null.
  city:         string | null
  lat:          number | null
  lng:          number | null
  price:        number | null
  simulated:    boolean
  createdAt:    string
  updatedAt:    string
}

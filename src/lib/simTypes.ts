import type { ProblemType } from './orderTypes'

export interface SimSample {
  id:           string
  customerName: string
  problemType:  ProblemType
  city:         string
  price:        number
  latencyMs:    number
}

export interface SimTick {
  type:                    'tick'
  at:                      number
  running:                 boolean
  targetRps:               number
  actualRps:               number
  totalCreated:            number
  totalErrors:             number
  droppedForBackpressure:  number
  inFlight:                number
  avgLatencyMs:            number
  p95LatencyMs:            number
  eventLoopLagMs:          number
  memoryRssMB:             number
  uptimeSec:               number
  sample:                  SimSample[]
}

// Frontend-only shapes for the /demo page and its components.
export interface MapPing {
  key:         string
  city:        string
  problemType: ProblemType
}

export interface RpsPoint {
  t:      number
  actual: number
  target: number
}

export interface LogLine {
  key:   string
  ts:    number
  level: 'order' | 'stat' | 'warn'
  text:  string
}

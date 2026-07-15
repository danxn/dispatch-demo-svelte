import { EventEmitter } from 'node:events'
import { prisma } from './db'
import { placeOrder } from './orders'
import { CITIES } from '$lib/cities'
import { PROBLEM_TYPES, type ProblemType } from '$lib/orderTypes'
import type { SimSample, SimTick } from '$lib/simTypes'

// ─── Tunables ───────────────────────────────────────────────────────────────
const TICK_MS                  = 50     // 20 ticks/sec — batch size per tick = rps / 20
const MAX_IN_FLIGHT            = 600    // backpressure ceiling on concurrent Postgres writes
const BROADCAST_EVERY_N_TICKS  = 2      // ~10 broadcasts/sec regardless of target rps
const MAX_SAMPLE_QUEUE         = 24     // cap on buffered sample events awaiting broadcast
const MAX_SAMPLE_PER_BROADCAST = 8      // cap on sample events per broadcast (keeps the DOM smooth at any rps)
const RPS_WINDOW_TICKS         = 20     // 20 * 50ms = 1s trailing window for actualRps
const LATENCY_BUFFER_SIZE      = 500
const LAG_CHECK_MS             = 200
const AUTO_STOP_MS             = 15 * 60 * 1000 // safety valve if someone walks away mid-demo
const MAX_RPS                  = 1000

// ─── Fake-but-plausible order data ─────────────────────────────────────────
const FIRST_NAMES = ['Liam', 'Emma', 'Noah', 'Olivia', 'Ethan', 'Ava', 'Lucas', 'Mia', 'Jack', 'Sophie', 'Owen', 'Chloe', 'Mason', 'Zoe', 'Leo', 'Aria']
const LAST_NAMES  = ['Tremblay', 'Smith', 'Roy', 'Gagnon', 'Brown', 'Wilson', 'Martin', 'Chan', 'Singh', 'Nguyen', 'Kelly', 'Ross', 'Bergeron', 'Patel']
const STREET_NAMES = ['Maple', 'King', 'Queen', 'Main', 'Elm', 'Bay', 'College', 'Front', 'Yonge', 'Bloor', 'Pine', 'Cedar']
const DESCRIPTIONS: Record<ProblemType, string[]> = {
  leak:    ['Water pooling under the kitchen sink.', 'Basement pipe dripping steadily.', 'Toilet tank leaking at the base.'],
  no_heat: ['Furnace won’t start, house is cold.', 'Heat pump blowing cold air only.', 'No heat on the second floor.'],
  moving:  ['Need a quote for a 2-bedroom move next week.', 'Full-house move, third floor walk-up.', 'Office relocation, ~40 boxes.'],
  other:   ['General maintenance check requested.', 'Strange noise from the utility room.', 'Routine inspection before winter.'],
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}
function round(n: number, places = 2): number {
  const f = 10 ** places
  return Math.round(n * f) / f
}

function randomOrder() {
  const city        = pick(CITIES)
  const problemType = pick(PROBLEM_TYPES)
  const price        = 80 + Math.floor(Math.random() * 520)
  return {
    input: {
      customerName: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      phone:        `+1-${100 + Math.floor(Math.random() * 900)}-555-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`,
      address:      `${100 + Math.floor(Math.random() * 900)} ${pick(STREET_NAMES)} St, ${city.name}, ${city.province}`,
      problemType,
      description:  pick(DESCRIPTIONS[problemType]),
    },
    meta: { simulated: true as const, city: city.name, lat: city.lat, lng: city.lng, price },
  }
}

// ─── Live-tick fan-out — the SSE counterpart to dispatch-demo-flat's
// wsHub.broadcast('sim', ...). Every open /api/simulator/stream connection
// adds a listener here; a plain Node EventEmitter is enough because (like
// the original) this all lives in one process — no cross-worker fan-out to
// solve for a single-instance dev/demo server. ────────────────────────────
export const simEvents = new EventEmitter()
simEvents.setMaxListeners(50)

// ─── Event-loop lag — runs continuously, proves the process isn't blocked ──
let eventLoopLagMs = 0
let lastLagCheck = Date.now()
setInterval(() => {
  const now = Date.now()
  eventLoopLagMs = Math.max(0, now - lastLagCheck - LAG_CHECK_MS)
  lastLagCheck = now
}, LAG_CHECK_MS).unref()

// ─── Simulation state ───────────────────────────────────────────────────────
let running       = false
let targetRps     = 0
let tickHandle:     ReturnType<typeof setInterval> | null = null
let autoStopHandle: ReturnType<typeof setTimeout>  | null = null
let startedAt = 0
let tickCount = 0

let inFlight                = 0
let totalCreated             = 0
let totalErrors               = 0
let droppedForBackpressure     = 0
let completedPerTick: number[]  = []
let latencies: number[]          = []
let pendingSamples: SimSample[]   = []

function pushLatency(ms: number) {
  latencies.push(ms)
  if (latencies.length > LATENCY_BUFFER_SIZE) latencies.shift()
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0
  const idx = Math.min(sorted.length - 1, Math.floor(p * sorted.length))
  return sorted[idx]
}

async function fireOne() {
  inFlight++
  const t0 = process.hrtime.bigint()
  const { input, meta } = randomOrder()
  try {
    const order = await placeOrder(input, meta)
    const latencyMs = Number(process.hrtime.bigint() - t0) / 1e6
    totalCreated++
    pushLatency(latencyMs)
    if (completedPerTick.length > 0) completedPerTick[completedPerTick.length - 1]++
    if (pendingSamples.length < MAX_SAMPLE_QUEUE) {
      pendingSamples.push({
        id: order.id, customerName: input.customerName, problemType: input.problemType,
        city: meta.city, price: meta.price, latencyMs: round(latencyMs),
      })
    }
  } catch {
    totalErrors++
  } finally {
    inFlight--
  }
}

function tick() {
  tickCount++
  completedPerTick.push(0)
  if (completedPerTick.length > RPS_WINDOW_TICKS) completedPerTick.shift()

  const batchSize = Math.max(0, Math.round((targetRps * TICK_MS) / 1000))
  for (let i = 0; i < batchSize; i++) {
    if (inFlight >= MAX_IN_FLIGHT) { droppedForBackpressure++; continue }
    void fireOne()
  }

  if (tickCount % BROADCAST_EVERY_N_TICKS === 0) broadcastTick()
}

function snapshot(): SimTick {
  const sorted = [...latencies].sort((a, b) => a - b)
  const avg    = latencies.length ? latencies.reduce((s, v) => s + v, 0) / latencies.length : 0
  const mem    = process.memoryUsage()
  return {
    type: 'tick',
    at: Date.now(),
    running,
    targetRps,
    actualRps:               completedPerTick.reduce((a, b) => a + b, 0),
    totalCreated,
    totalErrors,
    droppedForBackpressure,
    inFlight,
    avgLatencyMs:            round(avg),
    p95LatencyMs:            round(percentile(sorted, 0.95)),
    eventLoopLagMs:          round(eventLoopLagMs, 1),
    memoryRssMB:             round(mem.rss / 1024 / 1024, 1),
    uptimeSec:               running ? Math.round((Date.now() - startedAt) / 1000) : 0,
    sample: [],
  }
}

function broadcastTick() {
  const sample = pendingSamples.splice(0, MAX_SAMPLE_PER_BROADCAST)
  simEvents.emit('tick', { ...snapshot(), sample })
}

export function startSimulation(rps: number) {
  targetRps = Math.max(0, Math.min(MAX_RPS, rps))
  if (!running) {
    running = true
    startedAt = Date.now()
    tickCount = 0
    tickHandle = setInterval(tick, TICK_MS)
    if (autoStopHandle) clearTimeout(autoStopHandle)
    autoStopHandle = setTimeout(() => stopSimulation(), AUTO_STOP_MS)
  }
  broadcastTick()
  return snapshot()
}

export function setTargetRps(rps: number) {
  targetRps = Math.max(0, Math.min(MAX_RPS, rps))
  return snapshot()
}

export function stopSimulation() {
  running = false
  if (tickHandle) { clearInterval(tickHandle); tickHandle = null }
  if (autoStopHandle) { clearTimeout(autoStopHandle); autoStopHandle = null }
  broadcastTick()
  return snapshot()
}

export async function resetSimulation() {
  stopSimulation()
  await prisma.order.deleteMany({ where: { simulated: true } })
  totalCreated = 0
  totalErrors = 0
  droppedForBackpressure = 0
  completedPerTick = []
  latencies = []
  pendingSamples = []
  broadcastTick()
  return snapshot()
}

export function statusSnapshot() {
  return snapshot()
}

const PEEK_SELECT = {
  id: true, customerName: true, problemType: true, city: true,
  price: true, status: true, createdAt: true,
} as const

// The "live SQL peek" — a real parameterized SELECT against the same table
// the storm is writing to, run on demand from the demo page so a skeptical
// viewer can prove the rows genuinely exist in Postgres, not just in the
// browser's live feed.
export async function peekOrders(city: string | null) {
  const t0 = process.hrtime.bigint()
  const rows = await prisma.order.findMany({
    where:   city ? { city } : {},
    select:  PEEK_SELECT,
    orderBy: { createdAt: 'desc' },
    take:    5,
  })
  const queryMs = Number(process.hrtime.bigint() - t0) / 1e6

  const [{ count }] = await prisma.$queryRaw<{ count: bigint }[]>`SELECT count(*) FROM "Order"`

  return {
    rows: rows.map(r => ({ ...r, createdAt: r.createdAt.toISOString() })),
    queryMs: Math.round(queryMs * 100) / 100,
    totalRowsInTable: Number(count),
  }
}

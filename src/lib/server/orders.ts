import { z } from 'zod'
import { prisma } from './db'
import { PROBLEM_TYPES, ORDER_STATUSES, type Order } from '$lib/orderTypes'

export const CreateOrderSchema = z.object({
  customerName: z.string().min(1).max(200),
  phone:        z.string().min(1).max(50),
  address:      z.string().min(1).max(300),
  problemType:  z.enum(PROBLEM_TYPES),
  description:  z.string().max(2000),
})
export type CreateOrderInput = z.infer<typeof CreateOrderSchema>

export const UpdateOrderSchema = z.object({
  status:       z.enum(ORDER_STATUSES).optional(),
  technicianId: z.string().nullable().optional(),
})

export interface PlaceOrderMeta {
  simulated?: boolean
  city?:      string
  lat?:       number
  lng?:       number
  price?:     number
}

// The one path an Order row is ever created through — same as
// dispatch-demo-flat's orders.service.ts. Both the intake form action and
// the storm demo's simulator (src/lib/server/simulator.ts) call this rather
// than touching Prisma directly.
export async function placeOrder(input: CreateOrderInput, meta: PlaceOrderMeta = {}) {
  return prisma.order.create({
    data: {
      ...input,
      simulated: meta.simulated ?? false,
      city:      meta.city  ?? null,
      lat:       meta.lat   ?? null,
      lng:       meta.lng   ?? null,
      price:     meta.price ?? null,
    },
  })
}

// Prisma's generated `status`/`problemType` fields are plain `string` (the
// schema stores them as such) and `createdAt`/`updatedAt` are `Date`
// objects — narrower than $lib/orderTypes' `Order`, which the app code
// treats as the wire shape (string literals, ISO date strings). This map is
// exactly what dispatch-demo-flat's server/render.tsx `buildState()` does
// for the same reason: one place to narrow Prisma's shape into the app's,
// instead of casting at every call site.
export async function listOrders(): Promise<Order[]> {
  // simulated: false — storm-demo load never shows up on the real dispatch
  // board / technician views, even mid-storm.
  const rows = await prisma.order.findMany({
    where:   { simulated: false },
    include: { technician: true },
    orderBy: { createdAt: 'desc' },
  })
  return rows.map(o => ({
    ...o,
    problemType: o.problemType as Order['problemType'],
    status:      o.status as Order['status'],
    createdAt:   o.createdAt.toISOString(),
    updatedAt:   o.updatedAt.toISOString(),
  }))
}

export async function listTechnicians() {
  return prisma.technician.findMany({ orderBy: { name: 'asc' } })
}

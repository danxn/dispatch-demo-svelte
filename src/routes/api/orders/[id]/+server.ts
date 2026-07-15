import { json, error } from '@sveltejs/kit'
import { prisma } from '$lib/server/db'
import { UpdateOrderSchema } from '$lib/server/orders'
import type { RequestHandler } from './$types'

// Status changes from the technician page (start job / mark done) — that
// page is `ssr:false` and has no co-located +page.server.ts actions, so it
// calls this REST endpoint with plain fetch() instead, same shape as
// dispatch-demo-flat's store.setStatus().
export const PATCH: RequestHandler = async ({ params, request }) => {
  const body   = await request.json()
  const parsed = UpdateOrderSchema.safeParse(body)
  if (!parsed.success) error(400, 'Invalid update')

  const current = await prisma.order.findUnique({ where: { id: params.id } })
  if (!current) error(404, 'Order not found')

  const order = await prisma.order.update({
    where:   { id: params.id },
    data:    parsed.data,
    include: { technician: true },
  })
  return json(order)
}

import { fail } from '@sveltejs/kit'
import type { Actions, PageServerLoad } from './$types'
import { prisma } from '$lib/server/db'
import { listOrders, listTechnicians, UpdateOrderSchema } from '$lib/server/orders'

// Runs on the server for every visit *and* is re-run automatically after
// either action below succeeds (that's what `use:enhance` does by default —
// see +page.svelte). No WebSocket, no MobX store, no manual refetch: this
// is the "pull" half of the tradeoff documented in docs/README.md — a second
// browser tab won't see a new order until this page is reloaded/refreshed.
export const load: PageServerLoad = async () => {
  const [orders, technicians] = await Promise.all([listOrders(), listTechnicians()])
  return { orders, technicians }
}

export const actions = {
  assign: async ({ request }) => {
    const form         = await request.formData()
    const orderId       = String(form.get('orderId') ?? '')
    const technicianId  = String(form.get('technicianId') ?? '')
    const parsed = UpdateOrderSchema.safeParse({ technicianId })
    if (!orderId || !parsed.success) return fail(400, { error: 'Invalid assignment' })

    const current = await prisma.order.findUnique({ where: { id: orderId } })
    if (!current) return fail(404, { error: 'Order not found' })

    await prisma.order.update({
      where: { id: orderId },
      data:  { technicianId, status: current.status === 'new' ? 'assigned' : current.status },
    })
  },
} satisfies Actions

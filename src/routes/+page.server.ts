import { fail } from '@sveltejs/kit'
import type { Actions } from './$types'
import { CreateOrderSchema, placeOrder } from '$lib/server/orders'

// A `+page.server.ts` default action — this whole file is the SvelteKit
// equivalent of dispatch-demo-flat's orders.controller.ts `createOrder`
// handler plus IntakePage.tsx's client-side fetch() call, merged into one
// place. The <form> in +page.svelte posts here directly; no client fetch,
// no store, no JSON serialization to hand-roll.
export const actions = {
  default: async ({ request }) => {
    const form = await request.formData()
    const raw  = {
      customerName: String(form.get('customerName') ?? ''),
      phone:        String(form.get('phone') ?? ''),
      address:      String(form.get('address') ?? ''),
      problemType:  String(form.get('problemType') ?? ''),
      description:  String(form.get('description') ?? ''),
    }

    const parsed = CreateOrderSchema.safeParse(raw)
    if (!parsed.success) {
      return fail(400, { error: parsed.error.issues[0]?.message ?? 'Invalid input', values: raw })
    }

    const order = await placeOrder(parsed.data)
    return { success: true as const, customerName: order.customerName, phone: order.phone }
  },
} satisfies Actions

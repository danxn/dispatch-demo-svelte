import { json } from '@sveltejs/kit'
import { listOrders } from '$lib/server/orders'

// Consumed only by the technician page's client-side `load` (+page.ts,
// `ssr = false`) — a page with no server-rendered snapshot to hydrate from
// has to ask for its data over the wire instead, same as
// dispatch-demo-flat's `store.loadIfEmpty()` hitting this exact endpoint
// shape.
export async function GET() {
  return json(await listOrders())
}

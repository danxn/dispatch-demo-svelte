import { json } from '@sveltejs/kit'
import { listTechnicians } from '$lib/server/orders'

export async function GET() {
  return json(await listTechnicians())
}

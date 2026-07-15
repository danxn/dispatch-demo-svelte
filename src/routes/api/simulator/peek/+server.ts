import { json } from '@sveltejs/kit'
import { peekOrders } from '$lib/server/simulator'

export async function GET({ url }) {
  return json(await peekOrders(url.searchParams.get('city')))
}

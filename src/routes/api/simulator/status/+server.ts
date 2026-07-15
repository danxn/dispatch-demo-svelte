import { json } from '@sveltejs/kit'
import { statusSnapshot } from '$lib/server/simulator'

export function GET() {
  return json(statusSnapshot())
}

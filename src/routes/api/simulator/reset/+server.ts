import { json } from '@sveltejs/kit'
import { resetSimulation } from '$lib/server/simulator'

export async function POST() {
  return json(await resetSimulation())
}

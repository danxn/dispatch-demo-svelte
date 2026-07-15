import { json } from '@sveltejs/kit'
import { stopSimulation } from '$lib/server/simulator'

export async function POST() {
  return json(stopSimulation())
}

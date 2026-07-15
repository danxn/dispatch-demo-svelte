import { json } from '@sveltejs/kit'
import { SetRpsSchema } from '$lib/server/simulator.schema'
import { startSimulation } from '$lib/server/simulator'

export async function POST({ request }) {
  const { rps } = SetRpsSchema.parse(await request.json())
  return json(startSimulation(rps))
}

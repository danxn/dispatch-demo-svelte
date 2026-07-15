import { json } from '@sveltejs/kit'
import { z } from 'zod'
import { generateListing } from '$lib/server/gemini'

const Schema = z.object({
  brand:       z.string().min(1),
  productName: z.string().min(1),
  features:    z.string().min(1),
  marketplace: z.enum(['amazon-de', 'amazon-us', 'otto-de']),
})

export async function POST({ request }) {
  const body   = await request.json().catch(() => null)
  const parsed = Schema.safeParse(body)
  if (!parsed.success) return json({ error: 'Invalid input' }, { status: 400 })

  try {
    const result = await generateListing(parsed.data)
    return json(result)
  } catch (err) {
    console.error('[listing/generate]', err)
    return json({ error: String(err) }, { status: 500 })
  }
}

import type { PageServerLoad } from './$types'
import { prisma } from '$lib/server/db'

export const load: PageServerLoad = async () => {
  const rows = await prisma.generatedListing.findMany({
    select: { productId: true, marketplace: true },
  })
  // Return as flat array of "productId::marketplace" keys for fast client lookup
  return { generated: rows.map(r => `${r.productId}::${r.marketplace}`) }
}

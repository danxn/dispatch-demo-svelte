import type { PageServerLoad } from './$types'
import { PRODUCTS } from '$lib/products'
import { prisma } from '$lib/server/db'
import { error } from '@sveltejs/kit'

export const load: PageServerLoad = async ({ params }) => {
  const product = PRODUCTS.find(p => p.id === params.id)
  if (!product) throw error(404, 'Товар не найден')

  const listings = await prisma.generatedListing.findMany({
    where: { productId: params.id },
  })

  return { product, listings }
}

import { PRODUCTS, MARKETPLACES } from '$lib/products'
import { generateListing } from '$lib/server/gemini'
import { prisma } from '$lib/server/db'
import type { MarketplaceId } from '$lib/products'

// Simple in-process guard — prevents double-start in a single server instance.
let isRunning = false

type PipelineEvent =
  | { type: 'init';     total: number }
  | { type: 'start';    productId: string; marketplace: string; total: number }
  | { type: 'done';     productId: string; marketplace: string; done: number; total: number }
  | { type: 'error';    productId: string; marketplace: string; error: string; done: number; total: number }
  | { type: 'complete'; done: number; total: number }

export function GET() {
  if (isRunning) {
    return new Response(JSON.stringify({ error: 'Pipeline already running' }), {
      status: 409,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const encoder  = new TextEncoder()
  let cancelled  = false
  const total    = PRODUCTS.length * MARKETPLACES.length
  let succeeded  = 0

  const stream = new ReadableStream({
    async start(controller) {
      isRunning = true

      const send = (event: PipelineEvent) => {
        if (cancelled) return
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`))
      }

      send({ type: 'init', total })

      // Flat queue of all product × marketplace combos
      const queue = PRODUCTS.flatMap(p =>
        MARKETPLACES.map(m => ({ product: p, marketplace: m }))
      )

      // Sequential (concurrency=1) — free-tier key: 15 RPM, parallel calls
      // reliably hit the quota ceiling and get 429d. Sequential + retry in
      // gemini.ts is more reliable for demo use.
      for (const { product, marketplace } of queue) {
        if (cancelled) break
        send({ type: 'start', productId: product.id, marketplace: marketplace.id, total })
        try {
          const result = await generateListing({
            brand:       product.brand,
            productName: product.name,
            features:    product.features,
            marketplace: marketplace.id as MarketplaceId,
          })
          await prisma.generatedListing.upsert({
            where:  { productId_marketplace: { productId: product.id, marketplace: marketplace.id } },
            update: { title: result.title, bullets: result.bullets, description: result.description, keywords: result.keywords },
            create: { productId: product.id, marketplace: marketplace.id, title: result.title, bullets: result.bullets, description: result.description, keywords: result.keywords },
          })
          succeeded++
          send({ type: 'done', productId: product.id, marketplace: marketplace.id, done: succeeded, total })
        } catch (err) {
          console.error(`[pipeline] ${product.id} × ${marketplace.id}:`, err)
          send({ type: 'error', productId: product.id, marketplace: marketplace.id, error: String(err), done: succeeded, total })
        }
      }

      send({ type: 'complete', done: succeeded, total })
      isRunning = false
      controller.close()
    },
    cancel() {
      cancelled = true
      isRunning = false
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type':  'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection':    'keep-alive',
    },
  })
}

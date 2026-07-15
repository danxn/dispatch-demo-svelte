import { simEvents, statusSnapshot } from '$lib/server/simulator'
import type { SimTick } from '$lib/simTypes'

// The SSE counterpart to dispatch-demo-flat's `ws://…/ws/sim` channel. A
// `+server.ts` GET handler can return any web-standard `Response`, including
// one backed by a `ReadableStream` that never closes — that's all an SSE
// endpoint is. The browser's built-in `EventSource` (see routes/demo's
// +page.svelte) handles reconnection on its own; there's no hand-rolled
// retry loop to write the way dispatch-demo-flat's `useWsChannel` needs one.
export function GET() {
  const encoder = new TextEncoder()
  let listener: (tick: SimTick) => void

  const stream = new ReadableStream({
    start(controller) {
      const send = (tick: SimTick) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(tick)}\n\n`))
      }
      send({ ...statusSnapshot(), sample: [] })
      listener = send
      simEvents.on('tick', listener)
    },
    cancel() {
      simEvents.off('tick', listener)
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

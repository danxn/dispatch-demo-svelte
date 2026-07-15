import type { PageLoad } from './$types'

// The direct counterpart to dispatch-demo-flat's `Route.ssr = false` +
// `renderShell()` + client `createRoot()` fallback (see that project's
// src/shared/types.ts / src/server/render.tsx / src/client/index.tsx).
// SvelteKit gives you the same "no SEO value, skip the server render"
// behavior as a one-line page option — no shell-HTML function or hydration
// branch to hand-write.
export const ssr = false

// Because ssr is false, this universal `load` always runs in the browser —
// there's no server-rendered snapshot to hydrate, so it fetches from the
// REST endpoints instead (the same two calls dispatch-demo-flat's
// `store.loadIfEmpty()` makes).
export const load: PageLoad = async ({ fetch }) => {
  const [orders, technicians] = await Promise.all([
    fetch('/api/orders').then(r => r.json()),
    fetch('/api/technicians').then(r => r.json()),
  ])
  return { orders, technicians }
}

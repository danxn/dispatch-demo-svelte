import { startDatabase } from '$lib/server/db'

// SvelteKit's dedicated startup hook — runs once, before the server accepts
// its first request. This replaces the `await startDatabase()` that gates
// `server.listen()` by hand in the plain-Node sibling project
// (dispatch-demo-flat/src/server/index.ts) — no custom entrypoint file
// needed, SvelteKit calls this for you.
export async function init() {
  console.log('Starting database...')
  await startDatabase()
  console.log('Database ready.')
}

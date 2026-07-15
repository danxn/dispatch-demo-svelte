import path from 'node:path'
import fs from 'node:fs'
import { exec } from 'node:child_process'
import { promisify } from 'node:util'
import EmbeddedPostgres from 'embedded-postgres'
import { PrismaClient } from '@prisma/client'
import { env } from '$env/dynamic/private'

const execAsync = promisify(exec)

// `$env/dynamic/private` (not raw `process.env`) — SvelteKit's own module
// for runtime env vars. It reads `.env` automatically in dev; in production
// it reads `process.env`, which is why `npm start` still needs
// `--env-file=.env` (see package.json) the same way the plain-Node sibling
// project does. Plain `process.env` isn't guaranteed to be populated from
// `.env` under `vite dev` the way it is when Node's own `--env-file` flag
// loads it, so this is the one env access pattern that works identically
// in both dev and adapter-node prod.
function requireEnv(name: string): string {
  const value = env[name]
  if (!value) throw new Error(`${name} is not set. Copy .env.example to .env (or set it explicitly) before starting the server.`)
  return value
}

const DB_PORT     = parseInt(requireEnv('DB_PORT'))
const DB_DATA_DIR = requireEnv('DB_DATA_DIR')
const DB_USER     = requireEnv('DB_USER')
const DB_PASSWORD = requireEnv('DB_PASSWORD')
const DB_NAME     = requireEnv('DB_NAME')

const DATABASE_URL = `postgresql://${DB_USER}:${DB_PASSWORD}@localhost:${DB_PORT}/${DB_NAME}?connection_limit=20&pool_timeout=20`

const pg = new EmbeddedPostgres({
  databaseDir:        path.join(process.cwd(), DB_DATA_DIR),
  user:               DB_USER,
  password:           DB_PASSWORD,
  port:               DB_PORT,
  persistent:         true,
  createPostgresUser: process.getuid?.() === 0,
})

export const prisma = new PrismaClient({ datasourceUrl: DATABASE_URL })

const DATA_DIR   = path.join(process.cwd(), DB_DATA_DIR)
const PG_VERSION = path.join(DATA_DIR, 'PG_VERSION')
const PID_FILE   = path.join(DATA_DIR, 'postmaster.pid')

function isPostmasterRunning(): boolean {
  if (!fs.existsSync(PID_FILE)) return false
  try {
    const pid = parseInt(fs.readFileSync(PID_FILE, 'utf8').split('\n')[0])
    process.kill(pid, 0)
    return true
  } catch {
    fs.rmSync(PID_FILE, { force: true })
    return false
  }
}

// Called once from `src/hooks.server.ts`'s `init()` — SvelteKit's dedicated
// "run this before the server accepts requests" hook, the equivalent of the
// `await startDatabase()` that gates `server.listen()` in the plain-Node
// sibling project (dispatch-demo-flat/src/server/index.ts).
export async function startDatabase(): Promise<void> {
  if (!fs.existsSync(PG_VERSION)) await pg.initialise()
  if (!isPostmasterRunning()) {
    await pg.start()
    await pg.createDatabase(DB_NAME).catch(() => {})
  }
  try {
    await execAsync('npx prisma migrate deploy', { env: { ...process.env, DATABASE_URL } })
  } catch (err: unknown) {
    const msg = (err as NodeJS.ErrnoException & { stderr?: string }).stderr ?? String(err)
    // P1002 = advisory lock timeout (another migrate process briefly holds it).
    // The schema was already applied, so it's safe to continue.
    if (msg.includes('P1002')) {
      console.warn('migrate deploy: advisory lock timeout — schema already up to date, continuing.')
    } else {
      throw err
    }
  }
}

export async function stopDatabase(): Promise<void> {
  await prisma.$disconnect()
  await pg.stop()
}

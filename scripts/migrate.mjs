import { execSync } from 'node:child_process'

function requireEnv(name) {
  const v = process.env[name]
  if (!v) throw new Error(`${name} is not set. Copy .env.example to .env first.`)
  return v
}
const databaseUrl = `postgresql://${requireEnv('DB_USER')}:${requireEnv('DB_PASSWORD')}@localhost:${requireEnv('DB_PORT')}/${requireEnv('DB_NAME')}`

execSync('npx prisma migrate dev', {
  stdio: 'inherit',
  env:   { ...process.env, DATABASE_URL: databaseUrl },
})

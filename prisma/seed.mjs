// Idempotent — upserts by name. Run once after the first `db:migrate`.
// Usage: npm run db:seed
import { PrismaClient } from '@prisma/client'

function requireEnv(name) {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is not set. Copy .env.example to .env first.`)
  return value
}

const DATABASE_URL = `postgresql://${requireEnv('DB_USER')}:${requireEnv('DB_PASSWORD')}@localhost:${requireEnv('DB_PORT')}/${requireEnv('DB_NAME')}`
const prisma = new PrismaClient({ datasourceUrl: DATABASE_URL })

const TECHNICIANS = ['Marcus Bennett', 'Sarah Coleman', 'Diego Ramirez', 'Emily Carter']

for (const name of TECHNICIANS) {
  const existing = await prisma.technician.findFirst({ where: { name } })
  if (existing) { console.log(`= ${name} already exists`); continue }
  await prisma.technician.create({ data: { name } })
  console.log(`+ ${name}`)
}

await prisma.$disconnect()
console.log('Seed done.')

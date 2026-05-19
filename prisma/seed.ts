import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

async function main() {
  await prisma.service.upsert({ where: { id: 1 }, update: {}, create: { id: 1, name: 'Service 1' } })
  await prisma.service.upsert({ where: { id: 2 }, update: {}, create: { id: 2, name: 'Service 2' } })
  await prisma.service.upsert({ where: { id: 3 }, update: {}, create: { id: 3, name: 'Service 3' } })

  for (let i = 1; i <= 8; i++) {
    await prisma.provider.upsert({
      where: { id: i },
      update: {},
      create: { id: i, name: `Provider ${i}`, monthlyQuota: 10, leadsReceived: 0, allocationIndex: 0 },
    })
  }

  for (const serviceId of [1, 2, 3]) {
    await prisma.allocationState.upsert({
      where: { serviceId },
      update: {},
      create: { serviceId, lastIndex: 0 },
    })
  }

  console.log('✓ Seed complete')
}

main().catch(console.error).finally(() => prisma.$disconnect())
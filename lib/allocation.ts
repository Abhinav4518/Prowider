import { prisma } from './prisma'
import { Prisma } from '@prisma/client'

// Business rules: mandatory providers per service
const MANDATORY: Record<number, number[]> = {
  1: [1],
  2: [5],
  3: [1, 4],
}

// Fair pool per service (providers eligible for non-mandatory slots)
const POOLS: Record<number, number[]> = {
  1: [2, 3, 4],
  2: [6, 7, 8],
  3: [2, 3, 5, 6, 7, 8],
}

const TOTAL_PER_LEAD = 3

/**
 * Assigns exactly 3 providers to a lead.
 * Uses a DB transaction with Serializable isolation to prevent race conditions.
 * Round-robin state is persisted in AllocationState table.
 */
export async function assignProviders(leadId: number, serviceId: number): Promise<number[]> {
  return await prisma.$transaction(
    async (tx: Prisma.TransactionClient) => {
      const mandatory = MANDATORY[serviceId] ?? []
      const pool = POOLS[serviceId] ?? []

      // Fetch all providers in one query (mandatory + pool)
      const allIds = [...new Set([...mandatory, ...pool])]
      const providers = await tx.provider.findMany({
        where: { id: { in: allIds } },
        select: { id: true, monthlyQuota: true, leadsReceived: true },
      })
      const providerMap = new Map(providers.map((p) => [p.id, p]))

      // Resolve mandatory providers that still have quota
      const assignedIds: number[] = []
      for (const pid of mandatory) {
        const p = providerMap.get(pid)
        if (p && p.leadsReceived < p.monthlyQuota) {
          assignedIds.push(pid)
        }
      }

      // How many more slots do we need?
      const needed = TOTAL_PER_LEAD - assignedIds.length

      if (needed > 0) {
        // Get current allocation index for fair round-robin
        const state = await tx.allocationState.findUnique({ where: { serviceId } })
        const startIndex = state?.lastIndex ?? 0

        // Eligible pool providers: not already assigned, quota available
        const eligible = pool.filter((pid) => {
          const p = providerMap.get(pid)
          return !assignedIds.includes(pid) && p && p.leadsReceived < p.monthlyQuota
        })

        const selected: number[] = []
        if (eligible.length > 0) {
          // Round-robin selection
          const tried = new Set<number>()
          let idx = startIndex % eligible.length
          while (selected.length < needed && tried.size < eligible.length) {
            const pid = eligible[idx % eligible.length]
            if (!tried.has(pid)) {
              selected.push(pid)
              tried.add(pid)
            }
            idx++
          }
          // Persist updated index
          const newIndex = (startIndex + selected.length) % Math.max(eligible.length, 1)
          await tx.allocationState.upsert({
            where: { serviceId },
            update: { lastIndex: newIndex },
            create: { serviceId, lastIndex: newIndex },
          })
        }

        assignedIds.push(...selected)
      }

      if (assignedIds.length === 0) {
        throw new Error('No providers available to assign lead')
      }

      // Create assignment records and increment leadsReceived atomically
      await Promise.all(
        assignedIds.map((pid) =>
          tx.leadAssignment.create({
            data: { leadId, providerId: pid },
          })
        )
      )

      await Promise.all(
        assignedIds.map((pid) =>
          tx.provider.update({
            where: { id: pid },
            data: { leadsReceived: { increment: 1 } },
          })
        )
      )

      return assignedIds
    },
    {
      isolationLevel: 'Serializable',
      timeout: 15000,
    }
  )
}

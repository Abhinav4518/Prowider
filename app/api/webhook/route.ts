import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { idempotencyKey, action } = body

    if (!idempotencyKey) {
      return NextResponse.json({ error: 'idempotencyKey is required' }, { status: 400 })
    }

    if (action !== 'reset_quota') {
      return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
    }

    // Idempotency check
    const existing = await prisma.webhookIdempotency.findUnique({ where: { idempotencyKey } })
    if (existing) {
      return NextResponse.json({
        success: true,
        idempotent: true,
        message: 'Webhook already processed. No changes made.',
        processedAt: existing.processedAt,
      })
    }

    // Process inside a transaction
    await prisma.$transaction(async (tx) => {
      // Record idempotency key FIRST
      await tx.webhookIdempotency.create({ data: { idempotencyKey } })
      // Reset all providers
      await tx.provider.updateMany({ data: { monthlyQuota: 10, leadsReceived: 0 } })
      // Reset allocation state
      await tx.allocationState.updateMany({ data: { lastIndex: 0 } })
    })

    return NextResponse.json({ success: true, idempotent: false, message: 'Quota reset for all providers.' })
  } catch (err: unknown) {
    const error = err as { code?: string; message?: string }
    // Handle unique constraint violation (race condition on idempotency key)
    if (error.code === 'P2002') {
      return NextResponse.json({
        success: true,
        idempotent: true,
        message: 'Webhook already processed (concurrent). No changes made.',
      })
    }
    console.error('Webhook error:', err)
    return NextResponse.json({ error: error.message || 'Internal error' }, { status: 500 })
  }
}

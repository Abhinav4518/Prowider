import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { assignProviders } from '@/lib/allocation'
import { broadcastLeadUpdate } from '@/lib/sse'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, phone, city, serviceId, description } = body

    if (!name || !phone || !city || !serviceId || !description) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 })
    }

    // Check service exists
    const service = await prisma.service.findUnique({ where: { id: Number(serviceId) } })
    if (!service) {
      return NextResponse.json({ error: 'Invalid service' }, { status: 400 })
    }

    // Create lead (unique constraint on phone+serviceId handles duplicates at DB level)
    let lead
    try {
      lead = await prisma.lead.create({
        data: { name, phone, city, serviceId: Number(serviceId), description },
      })
    } catch (e: any) {
      if (e.code === 'P2002') {
        return NextResponse.json(
          { error: 'This phone number already has a lead for this service.' },
          { status: 409 }
        )
      }
      throw e
    }

    // Assign providers
    const assignedIds = await assignProviders(lead.id, lead.serviceId)

    // Broadcast real-time update
    broadcastLeadUpdate({ leadId: lead.id, serviceId: lead.serviceId, assignedProviders: assignedIds })

    return NextResponse.json({ success: true, leadId: lead.id, assignedProviders: assignedIds })
  } catch (err: any) {
    console.error('Lead creation error:', err)
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 })
  }
}

export async function GET() {
  const leads = await prisma.lead.findMany({
    include: { service: true, assignments: { include: { provider: true } } },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json(leads)
}

import { NextRequest } from 'next/server'
import { addSSEClient, removeSSEClient } from '@/lib/sse'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const encoder = new TextEncoder()
  let controller: ReadableStreamDefaultController | null = null

  const client = {
    write: (data: string) => {
      try {
        controller?.enqueue(encoder.encode(data))
      } catch {
        // stream closed
      }
    },
  }

  const stream = new ReadableStream({
    start(c) {
      controller = c
      addSSEClient(client)
      // Send initial ping
      c.enqueue(encoder.encode(': connected\n\n'))
    },
    cancel() {
      removeSSEClient(client)
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}

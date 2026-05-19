// Server-Sent Events broadcast utility
// Uses a global set of response writers to push updates to all connected dashboards

type SSEClient = {
  write: (data: string) => void
}

declare global {
  // eslint-disable-next-line no-var
  var sseClients: Set<SSEClient>
}

if (!global.sseClients) {
  global.sseClients = new Set()
}

export function addSSEClient(client: SSEClient) {
  global.sseClients.add(client)
}

export function removeSSEClient(client: SSEClient) {
  global.sseClients.delete(client)
}

export function broadcastLeadUpdate(payload: object) {
  const data = `data: ${JSON.stringify(payload)}\n\n`
  for (const client of global.sseClients) {
    try {
      client.write(data)
    } catch {
      global.sseClients.delete(client)
    }
  }
}

import { createServer } from 'turn-server'

// Managed headless Chromium may offer no direct UDP candidates. Supply a
// local TCP fallback. Only loopback peers are valid in this test fixture.
export async function relay(peerPort) {
  const server = createServer({
    allowedPeers: ['127.0.0.1'],
    deniedPeers: ['0.0.0.0/0', '::/0'],
    auth: {
      mechanism: 'long-term',
      realm: 'localhost',
      credentials: { loopback: String(peerPort) },
    },
    relay: { ip: '127.0.0.1', externalIp: '127.0.0.1' },
  })
  const ready = new Promise((resolve, reject) => {
    server.on('listening', resolve)
    server.on('error', reject)
  })
  server.listen({ port: peerPort + 1, address: '127.0.0.1', transport: 'tcp' })
  await ready
  return server
}

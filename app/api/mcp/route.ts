import { NextRequest } from 'next/server'
import { createMcpHandler } from 'mcp-handler'
import { registerMcpTools } from '@/lib/mcp/tools'
import { requireUser } from '@/lib/auth/get-user'
import { withErrorHandling } from '@/lib/errors'

const mcpHandler = createMcpHandler(
  (server) => {
    registerMcpTools(server)
  },
  {},
  {
    basePath: '/api',
    maxDuration: 60,
    verboseLogs: process.env.NODE_ENV === 'development',
  }
)

/**
 * The MCP tools include admin actions (remove a user or hotel, approve registrations),
 * so only the platform admin's token may call this endpoint.
 */
const handler = withErrorHandling(async (request: NextRequest) => {
  requireUser(request, ['admin'])
  return mcpHandler(request)
})

export { handler as GET, handler as POST, handler as DELETE }

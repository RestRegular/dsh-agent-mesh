/** Agent-facing mesh tools. Lead-setting and binding-existing-session are never exposed here. */

import { MESH_TOOL_GUIDANCE } from './protocol.js'

const TEXT_BLOCK = { type: 'object', properties: { type: { const: 'text' }, text: { type: 'string' } }, required: ['type', 'text'] }

function stringResult(content) {
  return {
    schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] },
    render: (_args, value) => [{ type: 'text', text: value.text ?? '' }],
  }
}

function jsonResult() {
  return {
    schema: { type: 'object', additionalProperties: true },
    render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
  }
}

function toText(value) {
  return JSON.stringify(value, (_key, item) => item === undefined ? undefined : item)
}

function callerOf(mesh, exec) {
  const agent = exec.agent ?? mesh.ctx.agents.currentInitiator?.()
  return agent?.id
}

const DRIVING_TOOLS = new Set([
  'mesh_add_member',
  'mesh_dispatch',
  'mesh_stop_member',
  'mesh_archive_member',
  'mesh_refresh_self',
  'mesh_refresh_member',
])

/** Register the guard and all mesh tools on the plugin context. */
export function registerTools(ctx, mesh) {
  ctx.effect(() => {
    const deny = ctx.tools.guard((exec) => {
      if (!DRIVING_TOOLS.has(exec.name)) return undefined
      const caller = callerOf(mesh, exec)
      if (caller === undefined) return 'mesh: cannot identify the calling session'
      const args = exec.arguments ?? {}
      if (exec.name === 'mesh_add_member' || exec.name === 'mesh_refresh_self') {
        const leads = mesh.snapshotConfig().leads
        return Object.hasOwn(leads, caller) ? undefined : `mesh: session "${caller}" is not a lead`
      }
      try {
        const target = exec.name === 'mesh_refresh_self' ? caller : (args.sessionId ?? args.targetSessionId)
        mesh.assertMember(caller, target)
        return undefined
      } catch (error) {
        return `mesh: ${error instanceof Error ? error.message : String(error)}`
      }
    })

    const tools = [
      {
        name: 'mesh_list_sessions',
        description: 'List visible DSH sessions with titles, lead and binding relations, permission preset and context pressure.',
        parameters: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Optional case-insensitive filter over title or session id.' },
            limit: { type: 'integer', description: 'Maximum rows to return. Defaults to 30, max 100.', default: 30 },
          },
        },
        output: jsonResult(),
        async execute(args) {
          return toText(await mesh.listSessions(args ?? {}))
        },
      },
      {
        name: 'mesh_read_replies',
        description: 'Read assistant text replies from any session log without resuming it.',
        parameters: {
          type: 'object',
          properties: {
            sessionId: { type: 'string', description: 'Target session id.' },
            afterSeq: { type: 'integer', description: 'Return only replies after this event seq.' },
            limit: { type: 'integer', description: 'Maximum replies. Defaults to 10, max 50.', default: 10 },
          },
          required: ['sessionId'],
        },
        output: jsonResult(),
        async execute(args) {
          return toText(await mesh.readReplies(args ?? {}))
        },
      },
      {
        name: 'mesh_send_message',
        description: 'Deliver a message to any session and return only the delivery result; it never waits for a reply.',
        parameters: {
          type: 'object',
          properties: {
            targetSessionId: { type: 'string', description: 'Destination session id.' },
            content: { type: 'string', description: 'Message text. Quote the context you are responding to.' },
            delivery: {
              type: 'string',
              enum: ['steer', 'queue'],
              description: 'steer interrupts the current step for immediacy; queue waits for the next turn. Defaults to steer.',
              default: 'steer',
            },
          },
          required: ['targetSessionId', 'content'],
        },
        output: jsonResult(),
        async execute(args, exec) {
          return toText(await mesh.sendMessage({
            fromSessionId: callerOf(mesh, exec),
            targetSessionId: args.targetSessionId,
            content: args.content,
            delivery: args.delivery,
          }))
        },
      },
      {
        name: 'mesh_add_member',
        description: 'Create a new fully provisioned session and bind it to the calling lead.',
        parameters: {
          type: 'object',
          properties: {
            cwd: { type: 'string', description: 'Working directory for the new session. Mutually exclusive with workspaceId.' },
            workspaceId: { type: 'string', description: 'Workspace id for the new session. Mutually exclusive with cwd.' },
            agentPreset: { type: 'string', description: 'Optional agent preset name.' },
            identityPrompt: { type: 'string', description: 'Optional override for the new member identity prompt.' },
            initialMessage: { type: 'string', description: 'Optional first task message.' },
          },
        },
        output: jsonResult(),
        async execute(args, exec) {
          return toText(await mesh.createMember({
            leadSessionId: callerOf(mesh, exec),
            ...args,
          }))
        },
      },
      {
        name: 'mesh_dispatch',
        description: 'Deliver a lead-driven message to one of the calling lead bound members; returns only the delivery result.',
        parameters: {
          type: 'object',
          properties: {
            targetSessionId: { type: 'string', description: 'Bound member session id.' },
            content: { type: 'string', description: 'Message text.' },
            delivery: {
              type: 'string',
              enum: ['steer', 'queue'],
              description: 'steer by default; queue waits for the next turn.',
              default: 'steer',
            },
          },
          required: ['targetSessionId', 'content'],
        },
        output: jsonResult(),
        async execute(args, exec) {
          return toText(await mesh.dispatch({
            leadSessionId: callerOf(mesh, exec),
            ...args,
          }))
        },
      },
      {
        name: 'mesh_stop_member',
        description: 'Force-stop the active turn of a bound member while keeping its pending inbox.',
        parameters: {
          type: 'object',
          properties: {
            sessionId: { type: 'string', description: 'Bound member session id.' },
          },
          required: ['sessionId'],
        },
        output: jsonResult(),
        async execute(args, exec) {
          return toText(await mesh.stopMember({
            leadSessionId: callerOf(mesh, exec),
            sessionId: args.sessionId,
          }))
        },
      },
      {
        name: 'mesh_archive_member',
        description: 'Archive a bound member session and remove it from the calling lead roster.',
        parameters: {
          type: 'object',
          properties: {
            sessionId: { type: 'string', description: 'Bound member session id.' },
          },
          required: ['sessionId'],
        },
        output: jsonResult(),
        async execute(args, exec) {
          return toText(await mesh.archiveMember({
            leadSessionId: callerOf(mesh, exec),
            sessionId: args.sessionId,
          }))
        },
      },
      {
        name: 'mesh_refresh_self',
        description: 'Refresh the calling lead session, transferring lead role and all members to a fresh session.',
        parameters: {
          type: 'object',
          properties: {
            handoffSummary: { type: 'string', description: 'Optional handoff summary; inferred from recent replies when omitted.' },
          },
        },
        output: jsonResult(),
        async execute(args, exec) {
          return toText(await mesh.refreshLead({
            leadSessionId: callerOf(mesh, exec),
            handoffSummary: args.handoffSummary,
          }))
        },
      },
      {
        name: 'mesh_refresh_member',
        description: 'Refresh a bound member whose context is long, preserving identity memory and bindings.',
        parameters: {
          type: 'object',
          properties: {
            sessionId: { type: 'string', description: 'Bound member session id.' },
            handoffSummary: { type: 'string', description: 'Optional handoff summary; inferred from recent replies when omitted.' },
            identityPrompt: { type: 'string', description: 'Optional identity prompt for the new member.' },
            replaceAllLeads: { type: 'boolean', description: 'Replace this member id in every lead roster. Defaults to false.', default: false },
          },
          required: ['sessionId'],
        },
        output: jsonResult(),
        async execute(args, exec) {
          return toText(await mesh.refreshMember({
            leadSessionId: callerOf(mesh, exec),
            ...args,
          }))
        },
      },
    ]

    const disposers = tools.map(tool => ctx.tools.register({
      ...tool,
      guidance: {
        section: 'agent-mesh',
        order: 'tool',
        text: MESH_TOOL_GUIDANCE,
      },
    }))
    return () => {
      for (const dispose of disposers) dispose()
      deny()
    }
  }, 'mesh: tools and guard')
}

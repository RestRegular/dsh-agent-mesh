/** Shared constants and pure helpers for the Host half. */

export const MESH_TOOL_GUIDANCE = [
  'Agent mesh protocol:',
  '- Messages from another session arrive wrapped in [mesh ...] ... [/mesh].',
  '- Replying means sending a new mesh message that quotes the relevant context; there is no reply tool.',
  '- mesh_send_message returns only the delivery result; it does not wait for a reply.',
  '- Default delivery is steer (interrupt); pass delivery: "queue" to wait for the next turn.',
  '- Leads may drive only bound members; creating a member via mesh_add_member binds it automatically.',
].join('\n')

export const FULL_ACCESS_PRESET = 'danger-full-access'

export const IDENTITY_MEMORY_RULES = [
  'Memory scope rules:',
  '- Project-specific progress and conclusions go to project:<cwd>.',
  '- Reusable DSH plugin development practices go to custom:dsh-plugin-dev.',
  '- Do not write project details into global.',
  '- Prefer reading existing memories over requesting new scope permissions.',
].join('\n')

/** Build the text envelope delivered to a target session. */
export function composeEnvelope({ fromSessionId, leadSessionId, delivery, text, messageId }) {
  const tags = [`mesh from=${fromSessionId}`, `id=${messageId}`, `delivery=${delivery}`]
  if (leadSessionId !== undefined) tags.push(`lead=${leadSessionId}`)
  return `[${tags.join(' ')}]\n${text}\n[/mesh]`
}

/** Build the system-style initial prompt handed to a fresh member or lead. */
export function composeIdentityPrompt({ role, leadId, cwd, handoffSummary, rosterSummary }) {
  const parts = [
    `[mesh identity role=${role} lead=${leadId ?? ''} cwd=${cwd ?? ''}]`,
    `You are a ${role} in the DSH agent mesh.`,
    IDENTITY_MEMORY_RULES,
    'Use mesh_send_message to contact any session; include the quoted context you are responding to.',
  ]
  if (rosterSummary !== undefined && rosterSummary !== '') parts.push(`Current roster:\n${rosterSummary}`)
  if (handoffSummary !== undefined && handoffSummary !== '') parts.push(`Handoff from refreshed session:\n${handoffSummary}`)
  parts.push('[/mesh]')
  return parts.join('\n\n')
}

/** Extract plain text blocks from an assistant/message event. */
export function extractAssistantText(event) {
  const content = event?.data?.message?.content
  if (!Array.isArray(content)) return ''
  return content
    .filter(block => block && block.type === 'text' && typeof block.text === 'string')
    .map(block => block.text)
    .join('\n')
}

/** Short one-line title for a session id. */
export function shortId(id) {
  return typeof id === 'string' && id.length > 22 ? `${id.slice(0, 16)}…${id.slice(-5)}` : String(id ?? '')
}

/** Derive an automatic handoff summary from recent assistant replies. */
export function deriveHandoffSummary(events, maxChars = 4000) {
  const replies = events.filter(event => event.type === 'assistant/message')
    .map(event => ({ seq: event.seq, text: extractAssistantText(event) }))
    .filter(item => item.text.trim() !== '')
    .slice(-8)
  if (replies.length === 0) return ''
  const chunks = replies.map(item => `[seq ${item.seq}] ${item.text.slice(0, 800)}`)
  let result = ''
  for (const chunk of chunks) {
    if (result.length + chunk.length + 2 > maxChars) break
    result += (result === '' ? '' : '\n\n') + chunk
  }
  return result
}

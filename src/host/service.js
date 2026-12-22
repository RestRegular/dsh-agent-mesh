/** MeshService: the single business implementation behind Agent tools and the Client panel. */

import { randomUUID } from 'node:crypto'
import {
  FULL_ACCESS_PRESET,
  composeEnvelope,
  composeIdentityPrompt,
  deriveHandoffSummary,
  extractAssistantText,
} from './protocol.js'

const OWNER_PEER = Object.freeze({ kind: 'owner' })
const MAX_RECORDS = 200
const DEFAULT_CONTEXT_THRESHOLD = 0.75

const REMOTE_METHOD_DESCRIPTOR = '@deepseek-ai/dsh-typert-protocol/remote-methods'

/** Minimal Cordis Service base: registers this instance under a ctx key. */
class HostService {
  constructor(ctx, name) {
    this.ctx = ctx
    this.name = name
    ctx.reflect.provide(name, this)
  }
}

/** Remote-bound service exposing its methods through the Typert Gateway SRC seam. */
class RemoteService extends HostService {
  constructor(ctx, serviceKey, namespace) {
    super(ctx, serviceKey)
    Object.defineProperty(this, 'typertRemote', {
      value: Object.freeze({ service: this, serviceKey, namespace }),
    })
  }
}

function asRecord(value) {
  if (value === undefined || value === null || typeof value !== 'object' || Array.isArray(value)) return {}
  return value
}

function asString(value) {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined
}

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value))
}

/** Host Cordis service owning the mesh state and all user/agent operations. */
export class MeshService extends RemoteService {
  static inject = [
    'agents',
    'configEditor',
    'permissionPresets',
    'sessionController',
    'sessionQuery',
    'sessions',
    'subagents',
    'systemPrompt',
    'tokenMeter',
    'tools',
    'typertGateway',
    'workspaceRegistry',
  ]

  static Config(config = {}) {
    return {
      roster: config.roster ?? { leads: {} },
      deliveryMode: config.deliveryMode ?? 'steer',
      contextThreshold: config.contextThreshold ?? DEFAULT_CONTEXT_THRESHOLD,
      messageTimeoutMs: config.messageTimeoutMs ?? 15000,
      maxReplyLimit: config.maxReplyLimit ?? 50,
      recentDeliveries: config.recentDeliveries ?? [],
    }
  }

  constructor(ctx, config) {
    super(ctx, 'meshRemote', 'mesh')
    this.config = config
    this.alerted = new Map()
    this.inFlight = new Set()
  }

  /** Read the live roster and settings from the synced config. */
  snapshotConfig() {
    const raw = this.config.roster?.get?.() ?? this.config.roster
    const leads = asRecord(asRecord(raw).leads)
    const deliveryMode = this.config.deliveryMode?.get?.() ?? this.config.deliveryMode ?? 'steer'
    const contextThreshold = this.config.contextThreshold?.get?.() ?? this.config.contextThreshold ?? DEFAULT_CONTEXT_THRESHOLD
    const recentDeliveries = this.config.recentDeliveries?.get?.() ?? this.config.recentDeliveries ?? []
    return {
      leads: cloneJson(leads),
      deliveryMode: deliveryMode === 'queue' ? 'queue' : 'steer',
      contextThreshold: typeof contextThreshold === 'number' && contextThreshold > 0 && contextThreshold <= 1
        ? contextThreshold : DEFAULT_CONTEXT_THRESHOLD,
      recentDeliveries: Array.isArray(recentDeliveries) ? cloneJson(recentDeliveries) : [],
    }
  }

  /** Persist a partial config change through the official config editor. */
  async saveConfig(patch) {
    const entry = this.ctx.fiber.entry
    const editor = this.ctx.get('configEditor')
    if (entry === undefined || editor === undefined) {
      throw new Error('Agent mesh cannot persist configuration in this profile')
    }
    await editor.edit(entry, current => ({ ...current, ...patch }))
  }

  /** Run one Host Remote method with the owner Peer. */
  async remoteInvoke(namespace, method, args) {
    const gateway = this.ctx.get('typertGateway')
    if (gateway === undefined) throw new Error(`typertGateway unavailable for ${namespace}/${method}`)
    return gateway.invoke({ namespace, method, args, peer: OWNER_PEER })
  }

  /** Append one bounded record to the delivery/event timeline. */
  async record(entry) {
    const state = this.snapshotConfig()
    const next = [{ id: randomUUID(), time: Date.now(), ...entry }, ...state.recentDeliveries]
      .slice(0, MAX_RECORDS)
    try {
      await this.saveConfig({ recentDeliveries: next })
    } catch (error) {
      this.ctx.logger.warn(`mesh: failed to persist delivery record: ${String(error)}`)
    }
    this.ctx.emit('mesh/changed', { kind: 'record', record: entry })
  }

  /** Set or clear a lead. User-only entry point. */
  async setLead(sessionId, enabled) {
    const id = asString(sessionId)
    if (id === undefined) throw new Error('setLead requires a sessionId')
    const state = this.snapshotConfig()
    const leads = state.leads
    if (enabled) {
      if (!Object.hasOwn(leads, id)) leads[id] = { members: [] }
    } else {
      delete leads[id]
    }
    await this.saveConfig({ roster: { leads } })
    await this.record({ kind: enabled ? 'lead-set' : 'lead-unset', sessionId: id })
    this.ctx.emit('mesh/changed', { kind: 'roster' })
    return this.snapshotConfig().leads
  }

  /** Bind an existing session to a lead. User-only entry point. */
  async bindMember(leadId, sessionId) {
    const lead = asString(leadId)
    const member = asString(sessionId)
    if (lead === undefined || member === undefined) throw new Error('bindMember requires leadId and sessionId')
    const state = this.snapshotConfig()
    const leads = state.leads
    if (!Object.hasOwn(leads, lead)) throw new Error(`session "${lead}" is not a lead`)
    const members = Array.isArray(leads[lead].members) ? leads[lead].members : []
    if (!members.includes(member)) {
      leads[lead] = { ...leads[lead], members: [...members, member] }
      await this.saveConfig({ roster: { leads } })
    }
    this.ctx.emit('mesh/changed', { kind: 'roster' })
    return this.snapshotConfig().leads
  }

  /** Unbind a member from a lead. User-only entry point. */
  async unbindMember(leadId, sessionId) {
    const lead = asString(leadId)
    const member = asString(sessionId)
    if (lead === undefined || member === undefined) throw new Error('unbindMember requires leadId and sessionId')
    const state = this.snapshotConfig()
    const leads = state.leads
    if (!Object.hasOwn(leads, lead)) throw new Error(`session "${lead}" is not a lead`)
    const members = Array.isArray(leads[lead].members) ? leads[lead].members : []
    leads[lead] = { ...leads[lead], members: members.filter(id => id !== member) }
    await this.saveConfig({ roster: { leads } })
    this.ctx.emit('mesh/changed', { kind: 'roster' })
    return this.snapshotConfig().leads
  }

  /** Change the default delivery mode. User-only entry point. */
  async setDeliveryMode(mode) {
    const next = mode === 'queue' ? 'queue' : 'steer'
    await this.saveConfig({ deliveryMode: next })
    this.ctx.emit('mesh/changed', { kind: 'settings' })
    return next
  }

  /** Set a live session to the full-access permission preset. */
  async setFullAccess(sessionId) {
    const id = asString(sessionId)
    if (id === undefined) throw new Error('setFullAccess requires a sessionId')
    const result = await this.remoteInvoke('permission', 'set', {
      sessionId: id, preset: FULL_ACCESS_PRESET,
    })
    await this.record({ kind: 'permission', sessionId: id, preset: FULL_ACCESS_PRESET })
    return result
  }

  /** List visible sessions with titles, permissions, lead and pressure facts. */
  async listSessions({ query, limit = 30 } = {}) {
    const records = await this.ctx.sessionQuery.listSessions()
    const size = Math.min(Math.max(Number(limit) || 30, 1), 100)
    const needle = typeof query === 'string' ? query.trim().toLowerCase() : ''
    const state = this.snapshotConfig()
    const titles = await this.ctx.sessionQuery.readTitleSnapshots(records.map(item => item.header.id))
      .catch(() => [])
    const titleById = new Map()
    for (const item of titles) {
      if (item.status === 'fulfilled' && item.value?.title?.title !== undefined) {
        titleById.set(item.value.session.id, item.value.title.title)
      }
    }
    const boundTo = new Map()
    for (const [leadId, entry] of Object.entries(state.leads)) {
      for (const memberId of Array.isArray(entry?.members) ? entry.members : []) {
        const list = boundTo.get(memberId) ?? []
        list.push(leadId)
        boundTo.set(memberId, list)
      }
    }
    const items = []
    for (const record of records) {
      const id = record.header.id
      const title = titleById.get(id) ?? ''
      if (needle !== '' && !id.toLowerCase().includes(needle) && !title.toLowerCase().includes(needle)) continue
      const live = this.ctx.sessions.get(id)
      const permissionPreset = this.permissionPresetOf(live)
      const pressureRatio = this.pressureRatioOf(live)
      items.push({
        sessionId: id,
        title,
        running: record.live ? (this.ctx.agents.get(id)?.status === 'running' || this.ctx.agents.get(id)?.status === undefined ? false : true) : false,
        blank: this.ctx.sessionQuery.getListMetadata?.(live)?.blank ?? false,
        live: Boolean(live),
        isLead: Object.hasOwn(state.leads, id),
        boundTo: boundTo.get(id) ?? [],
        permissionPreset,
        pressureRatio,
      })
    }
    return { items: items.slice(0, size), total: items.length, truncated: items.length > size }
  }

  /** Read the assistant text replies of one session. */
  async readReplies({ sessionId, afterSeq, limit = 10 } = {}) {
    const id = asString(sessionId)
    if (id === undefined) throw new Error('readReplies requires a sessionId')
    const max = Math.min(Math.max(Number(limit) || 10, 1), 50)
    const events = await this.ctx.sessionQuery.listEvents(id)
    const items = events
      .filter(event => event.type === 'assistant/message')
      .map(event => ({ seq: event.seq, time: event.time, text: extractAssistantText(event) }))
      .filter(item => item.text.trim() !== '' && (afterSeq === undefined || item.seq > afterSeq))
    return { items: items.slice(0, max), truncated: items.length > max }
  }

  /** Deliver one message to any session, returning only the delivery result. */
  async sendMessage({ fromSessionId, targetSessionId, content, delivery, leadSessionId } = {}) {
    const target = asString(targetSessionId)
    const text = typeof content === 'string' ? content.trim() : ''
    if (target === undefined) throw new Error('sendMessage requires targetSessionId')
    if (text === '') throw new Error('sendMessage requires non-empty content')
    const mode = delivery === 'queue' ? 'queue' : 'steer'
    const messageId = `mesh-${randomUUID()}`
    const envelope = composeEnvelope({ fromSessionId, leadSessionId, delivery: mode, text, messageId })
    const result = await this.deliverRaw({ targetSessionId: target, text: envelope, delivery: mode })
    await this.record({
      kind: 'delivery',
      fromSessionId,
      leadSessionId,
      targetSessionId: target,
      delivery: mode,
      accepted: result.accepted,
      via: result.via,
      error: result.error,
      messageId,
      summary: text.slice(0, 300),
    })
    return result
  }

  /** Deliver a lead-driven message to a bound member. */
  async dispatch({ leadSessionId, targetSessionId, content, delivery } = {}) {
    const lead = asString(leadSessionId)
    const target = asString(targetSessionId)
    if (lead === undefined || target === undefined) throw new Error('dispatch requires leadSessionId and targetSessionId')
    this.assertMember(lead, target)
    return this.sendMessage({ fromSessionId: lead, targetSessionId: target, content, delivery, leadSessionId: lead })
  }

  /** Create a fully provisioned session and optionally bind it to a lead. */
  async createMember({ leadSessionId, cwd, workspaceId, agentPreset, identityPrompt, initialMessage } = {}) {
    const lead = asString(leadSessionId)
    const request = {}
    if (cwd !== undefined && workspaceId !== undefined) throw new Error('cwd and workspaceId are mutually exclusive')
    if (cwd !== undefined) request.cwd = cwd
    if (workspaceId !== undefined) request.workspaceId = workspaceId
    if (agentPreset !== undefined) request.agentPreset = agentPreset
    const created = await this.remoteInvoke('session', 'create', { request })
    const sessionId = created.sessionId
    let permissionPreset = undefined
    try {
      await this.setFullAccess(sessionId)
      permissionPreset = FULL_ACCESS_PRESET
    } catch (error) {
      this.ctx.logger.warn(`mesh: failed to set full access on new session ${sessionId}: ${String(error)}`)
    }
    const state = this.snapshotConfig()
    const prompt = identityPrompt ?? composeIdentityPrompt({
      role: lead === undefined ? 'member' : 'member',
      leadId: lead,
      cwd,
      rosterSummary: this.describeRoster(state.leads),
    })
    const promptResult = await this.deliverRaw({ targetSessionId: sessionId, text: prompt, delivery: 'queue' })
    if (lead !== undefined) {
      await this.bindMember(lead, sessionId)
    }
    if (typeof initialMessage === 'string' && initialMessage.trim() !== '') {
      await this.deliverRaw({ targetSessionId: sessionId, text: initialMessage.trim(), delivery: 'queue' })
    }
    await this.record({
      kind: 'member-added',
      leadSessionId: lead,
      sessionId,
      permissionPreset,
      accepted: promptResult.accepted,
      via: promptResult.via,
    })
    return { sessionId, boundTo: lead, permissionPreset: permissionPreset ?? 'pending' }
  }

  /** Force-stop a bound member's active turn while retaining its pending inbox. */
  async stopMember({ leadSessionId, sessionId } = {}) {
    const lead = asString(leadSessionId)
    const target = asString(sessionId)
    if (lead === undefined || target === undefined) throw new Error('stopMember requires leadSessionId and sessionId')
    this.assertMember(lead, target)
    await this.remoteInvoke('session', 'cancel', { request: { sessionId: target } })
    await this.record({ kind: 'stop', leadSessionId: lead, sessionId: target })
    return { cancelled: true, sessionId: target }
  }

  /** Archive a bound member session. */
  async archiveMember({ leadSessionId, sessionId } = {}) {
    const lead = asString(leadSessionId)
    const target = asString(sessionId)
    if (lead === undefined || target === undefined) throw new Error('archiveMember requires leadSessionId and sessionId')
    this.assertMember(lead, target)
    await this.ctx.workspaceRegistry.archiveSession(target)
    await this.unbindMember(lead, target)
    await this.record({ kind: 'archive', leadSessionId: lead, sessionId: target })
    return { archived: true, sessionId: target }
  }

  /** Refresh a lead session, transferring the lead role and all bindings atomically. */
  async refreshLead({ leadSessionId, handoffSummary, cwd, agentPreset } = {}) {
    const oldId = asString(leadSessionId)
    if (oldId === undefined) throw new Error('refreshLead requires leadSessionId')
    const state = this.snapshotConfig()
    const entry = state.leads[oldId]
    if (entry === undefined) throw new Error(`session "${oldId}" is not a lead`)
    const header = this.ctx.sessions.get(oldId)?.header
    const summary = handoffSummary ?? await this.autoHandoff(oldId)
    await this.cancelQuietly(oldId)
    const created = await this.createMember({
      cwd: cwd ?? header?.cwd,
      agentPreset,
      identityPrompt: composeIdentityPrompt({
        role: 'lead',
        leadId: undefined,
        cwd: cwd ?? header?.cwd,
        handoffSummary: summary,
        rosterSummary: this.describeRoster(state.leads),
      }),
    })
    const newId = created.sessionId
    const leads = this.snapshotConfig().leads
    leads[newId] = entry
    delete leads[oldId]
    await this.saveConfig({ roster: { leads } })
    await this.cancelQuietly(oldId)
    await this.archiveQuietly(oldId)
    this.alerted.delete(oldId)
    await this.record({ kind: 'refresh-lead', oldSessionId: oldId, newSessionId: newId, leadSessionId: newId })
    this.ctx.emit('mesh/changed', { kind: 'roster' })
    return { oldSessionId: oldId, newSessionId: newId, leadSessionId: newId }
  }

  /** Refresh a bound member, transferring the identity prompt and bindings. */
  async refreshMember({ leadSessionId, sessionId, handoffSummary, identityPrompt, replaceAllLeads = false } = {}) {
    const lead = asString(leadSessionId)
    const oldId = asString(sessionId)
    if (lead === undefined || oldId === undefined) throw new Error('refreshMember requires leadSessionId and sessionId')
    this.assertMember(lead, oldId)
    const header = this.ctx.sessions.get(oldId)?.header
    const summary = handoffSummary ?? await this.autoHandoff(oldId)
    await this.cancelQuietly(oldId)
    const created = await this.createMember({
      leadSessionId: replaceAllLeads ? undefined : lead,
      cwd: header?.cwd,
      identityPrompt: identityPrompt ?? composeIdentityPrompt({
        role: 'member',
        leadId: lead,
        cwd: header?.cwd,
        handoffSummary: summary,
      }),
    })
    const newId = created.sessionId
    const state = this.snapshotConfig()
    const leads = state.leads
    for (const [leadId, entry] of Object.entries(leads)) {
      if (!replaceAllLeads && leadId !== lead) continue
      const members = Array.isArray(entry?.members) ? entry.members : []
      leads[leadId] = { ...entry, members: members.map(id => id === oldId ? newId : id) }
    }
    await this.saveConfig({ roster: { leads } })
    await this.cancelQuietly(oldId)
    await this.archiveQuietly(oldId)
    this.alerted.delete(oldId)
    await this.record({ kind: 'refresh-member', oldSessionId: oldId, newSessionId: newId, leadSessionId: lead })
    this.ctx.emit('mesh/changed', { kind: 'roster' })
    return { oldSessionId: oldId, newSessionId: newId }
  }

  /** Read the full panel state in one call. */
  async getState() {
    const state = this.snapshotConfig()
    const sessions = await this.listSessions({ limit: 100 })
    const byId = new Map(sessions.items.map(item => [item.sessionId, item]))
    const leads = Object.entries(state.leads).map(([sessionId, entry]) => ({
      sessionId,
      info: byId.get(sessionId),
      members: (Array.isArray(entry?.members) ? entry.members : []).map(id => ({ sessionId: id, info: byId.get(id) })),
    }))
    const bound = new Set()
    for (const lead of leads) {
      bound.add(lead.sessionId)
      for (const member of lead.members) bound.add(member.sessionId)
    }
    return {
      leads,
      unassigned: sessions.items.filter(item => !bound.has(item.sessionId)),
      sessions: sessions.items,
      deliveryMode: state.deliveryMode,
      contextThreshold: state.contextThreshold,
      records: state.recentDeliveries,
    }
  }

  /** Check every live lead and bound member for context pressure and inject one alert. */
  checkPressure() {
    const state = this.snapshotConfig()
    const leadIds = Object.keys(state.leads)
    const bound = new Set()
    for (const [leadId, entry] of Object.entries(state.leads)) {
      bound.add(leadId)
      for (const id of Array.isArray(entry?.members) ? entry.members : []) bound.add(id)
    }
    for (const id of bound) {
      const live = this.ctx.sessions.get(id)
      if (live === undefined) continue
      const ratio = this.pressureRatioOf(live)
      if (ratio === undefined || ratio < state.contextThreshold) continue
      if (this.alerted.get(id) === state.contextThreshold) continue
      this.alerted.set(id, state.contextThreshold)
      const isLead = leadIds.includes(id)
      const leadsToNotify = isLead ? [id] : leadIds.filter(leadId =>
        (Array.isArray(state.leads[leadId]?.members) ? state.leads[leadId].members : []).includes(id))
      const alertText = [
        `[mesh alert target=${id} context=${Math.round(ratio * 100)}%]`,
        isLead
          ? 'Your context is long. Call mesh_refresh_self to create a new lead inheriting all bindings, or compact manually.'
          : `Member ${id} context is long. Call mesh_refresh_member({ sessionId: "${id}" }) to replace it with a fresh member carrying identity memory, or compact manually.`,
        '[/mesh]',
      ].join('\n')
      const recipients = leadsToNotify.length > 0 ? leadsToNotify : [id]
      for (const recipient of recipients) {
        const agent = this.ctx.agents.get(recipient)
        if (agent === undefined) continue
        try {
          agent.inject({
            role: 'user',
            content: [{ type: 'text', text: alertText }],
            source: { kind: 'user' },
          })
          agent.followup()
        } catch (error) {
          this.ctx.logger.warn(`mesh: pressure alert to ${recipient} failed: ${String(error)}`)
        }
      }
      void this.record({ kind: 'alert', sessionId: id, ratio, recipients })
    }
  }

  /** Internal raw delivery with same-tree fallback. */
  async deliverRaw({ targetSessionId, text, delivery }) {
    const controller = this.ctx.get('sessionController')
    const content = [{ type: 'text', text }]
    try {
      const request = {
        requestId: `mesh-${randomUUID()}`,
        sessionId: targetSessionId,
        mode: delivery,
        content,
      }
      await this.remoteInvoke('session', 'prompt', { request, signal: undefined })
      return { accepted: true, targetSessionId, via: 'session.prompt', messageId: request.requestId }
    } catch (error) {
      if (controller === undefined) return { accepted: false, targetSessionId, via: 'none', error: String(error) }
      try {
        const agent = this.ctx.agents.currentInitiator?.()
        if (agent === undefined) throw error
        const messageId = await this.ctx.subagents.sendMessage(agent, targetSessionId, content, {
          signal: new AbortController().signal,
        })
        return { accepted: true, targetSessionId, via: 'subagents.sendMessage', messageId }
      } catch (fallbackError) {
        return { accepted: false, targetSessionId, via: 'none', error: String(fallbackError || error) }
      }
    }
  }

  /** Assert that lead may drive target. */
  assertMember(leadId, targetId) {
    const leads = this.snapshotConfig().leads
    const entry = leads[leadId]
    if (entry === undefined) throw new Error(`session "${leadId}" is not a lead`)
    const members = Array.isArray(entry.members) ? entry.members : []
    if (!members.includes(targetId)) throw new Error(`session "${targetId}" is not bound to lead "${leadId}"`)
  }

  /** Best-effort cancel of a live session. */
  async cancelQuietly(sessionId) {
    try {
      await this.remoteInvoke('session', 'cancel', { request: { sessionId } })
    } catch {
      // Already idle or archived; safe to ignore.
    }
  }

  /** Best-effort archive of a session. */
  async archiveQuietly(sessionId) {
    try {
      await this.ctx.workspaceRegistry.archiveSession(sessionId)
    } catch {
      // Already archived or unknown; safe to ignore.
    }
  }

  /** Read the effective permission preset of a live session. */
  permissionPresetOf(live) {
    if (live === undefined) return 'unknown'
    const presets = this.ctx.get('permissionPresets')
    if (presets === undefined) return 'unknown'
    try {
      return presets.current(live)
    } catch {
      return 'unknown'
    }
  }

  /** Read the context pressure ratio of a live session. */
  pressureRatioOf(live) {
    if (live === undefined) return undefined
    const meter = this.ctx.get('tokenMeter')
    if (meter === undefined) return undefined
    try {
      const pressure = meter.contextPressure(live)
      if (pressure.pressureTokens !== undefined && pressure.contextWindow !== undefined && pressure.contextWindow > 0) {
        return Math.min(1, pressure.pressureTokens / pressure.contextWindow)
      }
    } catch {
      // Ignore sessions without usage history.
    }
    return undefined
  }

  /** Summarize the roster for identity prompts. */
  describeRoster(leads) {
    return Object.entries(leads)
      .map(([lead, entry]) => `${lead}: ${(Array.isArray(entry?.members) ? entry.members : []).join(', ') || '(none)'}`)
      .join('\n')
  }

  /** Build a bounded handoff summary from an existing session's log. */
  async autoHandoff(sessionId) {
    try {
      const snapshot = await this.ctx.sessionQuery.readSession(sessionId)
      return deriveHandoffSummary(snapshot.events)
    } catch {
      return ''
    }
  }

  /** Register the Agent-facing tool set and pressure observers. */
  start() {
    this.ctx.effect(() => {
      const offSessionAdded = this.ctx.on('session/created', () => {
        this.checkPressure()
      })
      const offSessionEvent = this.ctx.on('session/event', () => {
        this.checkPressure()
      })
      const offCreated = this.ctx.on('agent/created', () => {
        this.checkPressure()
      })
      const offStatus = this.ctx.on('api-session/status', () => {
        this.checkPressure()
      })
      const offChanged = this.ctx.on('mesh/changed', () => {
        this.checkPressure()
      })
      return () => {
        offSessionAdded(); offSessionEvent(); offCreated(); offStatus(); offChanged()
      }
    }, 'mesh: pressure observers')
  }
}

/** Attach a direct Typert Remote marker to a plain JS class prototype. */
function markRemote(prototype, method) {
  const existing = Object.getOwnPropertyDescriptor(prototype, REMOTE_METHOD_DESCRIPTOR)
  const methods = existing?.value?.methods ?? []
  const marker = Object.freeze({ method, invocation: Object.freeze({ kind: 'direct' }) })
  Object.defineProperty(prototype, REMOTE_METHOD_DESCRIPTOR, {
    configurable: true,
    value: Object.freeze({ version: 1, methods: Object.freeze([...methods, marker]) }),
  })
}

for (const name of [
  'getState', 'setLead', 'bindMember', 'unbindMember', 'setDeliveryMode',
  'setFullAccess', 'stopMember', 'refreshLead', 'refreshMember', 'sendMessage',
]) {
  markRemote(MeshService.prototype, name)
}

/** Client half of the Agent mesh bundle: Chinese sidebar entry + polished mesh panel. */

window.__ModuleLoader__.load({
  id: '@restregular/dsh-agent-mesh',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const STYLE_ID = 'dsh-agent-mesh-styles'
    const CSS = `
.mesh-page { --mesh-radius: var(--dsw-radius-xl, 14px); --mesh-radius-sm: var(--dsw-radius-md, 8px); box-sizing: border-box; width: 100%; max-width: 1040px; margin: 0 auto; padding: 28px 28px 64px; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 20px; }
.mesh-page * { box-sizing: border-box; }
.mesh-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; padding-bottom: 20px; margin-bottom: 24px; border-bottom: 0.5px solid var(--dsw-alias-border-l3); }
.mesh-title-wrap { display: flex; align-items: center; gap: 12px; min-width: 0; }
.mesh-title-icon { display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px; flex: none; border-radius: var(--dsw-radius-lg, 10px); border: 0.5px solid var(--dsw-alias-border-l3); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-state-business-primary); }
.mesh-title { margin: 0; font-size: 20px; font-weight: 600; line-height: 28px; letter-spacing: -0.01em; }
.mesh-subtitle { margin: 2px 0 0; font-size: 12px; color: var(--dsw-alias-label-tertiary); }
.mesh-toolbar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.mesh-section { margin-bottom: 28px; }
.mesh-section-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; }
.mesh-section-title { margin: 0; font-size: 14px; font-weight: 600; line-height: 22px; color: var(--dsw-alias-label-primary); display: inline-flex; align-items: center; gap: 8px; }
.mesh-count { display: inline-flex; align-items: center; justify-content: center; min-width: 20px; height: 18px; padding: 0 6px; border-radius: 9px; font-size: 11px; font-weight: 500; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); }
.mesh-section-hint { font-size: 12px; color: var(--dsw-alias-label-tertiary); }
.mesh-lead-card { border: 0.5px solid var(--dsw-alias-border-l3); border-radius: var(--mesh-radius); background: var(--dsw-alias-bg-layer-1); padding: 12px; margin-bottom: 12px; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04); }
.mesh-lead-card > .mesh-row { border: 0; background: transparent; padding: 4px 4px 10px; }
.mesh-members { margin-left: 18px; padding-left: 14px; border-left: 1.5px solid var(--dsw-alias-border-l3); display: flex; flex-direction: column; gap: 4px; }
.mesh-empty-members { font-size: 12px; color: var(--dsw-alias-label-tertiary); padding: 6px 8px; }
.mesh-row { display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 8px 10px; border: 0.5px solid transparent; border-radius: var(--mesh-radius-sm); background: var(--dsw-alias-bg-layer-2); transition: background 140ms ease, border-color 140ms ease; }
@media (hover: hover) { .mesh-row:hover { background: var(--dsw-alias-interactive-bg-hover); border-color: var(--dsw-alias-border-l3); } }
.mesh-avatar { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; flex: none; border-radius: 8px; font-size: 11px; font-weight: 600; background: var(--dsw-alias-bg-layer-3); color: var(--dsw-alias-label-secondary); }
.mesh-avatar-lead { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 14%, transparent); color: var(--dsw-alias-state-business-primary); }
.mesh-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.mesh-row-title { border: 0; padding: 0; background: transparent; color: inherit; font: inherit; font-size: 13px; font-weight: 500; line-height: 19px; text-align: left; cursor: pointer; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mesh-row-title:hover { color: var(--dsw-alias-state-business-primary); }
.mesh-row-meta { font-size: 11px; line-height: 15px; color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mesh-row-actions { display: flex; align-items: center; gap: 6px; flex: none; flex-wrap: wrap; justify-content: flex-end; }
.mesh-tag { display: inline-flex; align-items: center; gap: 4px; height: 20px; padding: 0 7px; border-radius: 10px; font-size: 11px; line-height: 1; font-weight: 500; white-space: nowrap; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-3); }
.mesh-tag-lead { color: var(--dsw-alias-state-business-primary); background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent); }
.mesh-tag-warn { color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent); }
.mesh-tag-error { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); }
.mesh-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.mesh-btn { display: inline-flex; align-items: center; justify-content: center; height: 28px; padding: 0 10px; border-radius: var(--dsw-radius-md, 8px); border: 0.5px solid var(--dsw-alias-border-l3); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; line-height: 18px; cursor: pointer; white-space: nowrap; transition: background 140ms ease; }
.mesh-btn:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }
.mesh-btn:disabled { opacity: 0.45; cursor: not-allowed; }
@media (hover: hover) { .mesh-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); } }
.mesh-btn-primary { border-color: transparent; background: var(--dsw-alias-state-business-primary); color: var(--dsw-alias-label-primary-foreground); }
.mesh-btn-danger { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 28%, transparent); }
@media (hover: hover) { .mesh-btn-danger:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover-danger); } }
.mesh-btn-ghost { border-color: transparent; background: transparent; color: var(--dsw-alias-label-secondary); }
.mesh-dropdown { position: relative; display: inline-block; }
.mesh-dropdown-trigger { display: inline-flex; align-items: center; gap: 8px; height: 30px; padding: 0 10px; border-radius: var(--dsw-radius-md, 8px); border: 0.5px solid var(--dsw-alias-border-l3); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; cursor: pointer; }
.mesh-dropdown-trigger:disabled { opacity: 0.45; cursor: not-allowed; }
.mesh-dropdown-chevron { font-size: 10px; opacity: 0.6; }
.mesh-dropdown-menu { position: absolute; top: calc(100% + 4px); right: 0; min-width: 140px; max-height: 280px; overflow-y: auto; padding: 4px; border-radius: var(--dsw-radius-md, 8px); border: 0.5px solid var(--dsw-alias-border-l3); background: var(--dsw-alias-bg-layer-1); box-shadow: 0 12px 32px rgba(0, 0, 0, 0.22); z-index: 1100; }
.mesh-dropdown-item { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 30px; padding: 5px 9px; border: 0; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; text-align: left; cursor: pointer; }
.mesh-dropdown-item[data-active='true'] { color: var(--dsw-alias-state-business-primary); font-weight: 500; }
@media (hover: hover) { .mesh-dropdown-item:hover { background: var(--dsw-alias-interactive-bg-hover); } }
.mesh-error { padding: 10px 12px; margin-bottom: 18px; border-radius: var(--mesh-radius-sm); border: 0.5px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 25%, transparent); background: var(--dsw-alias-interactive-bg-hover-danger); color: var(--dsw-alias-state-error-primary); font-size: 12px; }
.mesh-timeline { display: flex; flex-direction: column; gap: 8px; }
.mesh-event { position: relative; padding: 10px 14px 10px 18px; border: 0.5px solid var(--dsw-alias-border-l3); border-radius: var(--mesh-radius-sm); background: var(--dsw-alias-bg-layer-1); }
.mesh-event::before { content: ''; position: absolute; left: 7px; top: 14px; bottom: 14px; width: 2px; border-radius: 1px; background: var(--mesh-event-tone, var(--dsw-alias-border-l3)); }
.mesh-event-top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12px; line-height: 18px; }
.mesh-event-time { color: var(--dsw-alias-label-tertiary); font-variant-numeric: tabular-nums; font-size: 11px; }
.mesh-event-name { font-weight: 500; color: var(--dsw-alias-label-primary); }
.mesh-event-summary { margin-top: 6px; font-size: 12px; line-height: 19px; color: var(--dsw-alias-label-secondary); cursor: pointer; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mesh-event-summary[data-open='true'] { white-space: pre-wrap; }
.mesh-event-error { margin-top: 6px; font-size: 11px; line-height: 17px; color: var(--dsw-alias-state-error-primary); white-space: pre-wrap; }
.mesh-event-spacer { margin-left: auto; }
.mesh-empty { padding: 22px; text-align: center; font-size: 12px; color: var(--dsw-alias-label-tertiary); border: 0.5px dashed var(--dsw-alias-border-l3); border-radius: var(--mesh-radius-sm); }
.mesh-modal-mask { position: fixed; inset: 0; z-index: 1000; background: rgba(0, 0, 0, 0.38); display: flex; align-items: center; justify-content: center; padding: 20px; }
.mesh-modal { width: min(460px, 100%); padding: 20px; border-radius: var(--mesh-radius); border: 0.5px solid var(--dsw-alias-border-l3); background: var(--dsw-alias-bg-layer-1); box-shadow: 0 24px 64px rgba(0, 0, 0, 0.28); }
.mesh-modal-title { margin: 0 0 14px; font-size: 15px; font-weight: 600; }
.mesh-modal-foot { display: flex; justify-content: flex-end; gap: 8px; margin-top: 16px; }
.mesh-menu-item { display: flex; align-items: center; width: 100%; min-height: 30px; padding: 4px 10px; border: 0; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; text-align: left; cursor: pointer; }
@media (hover: hover) { .mesh-menu-item:hover { background: var(--dsw-alias-interactive-bg-hover); } }
`

    function installStyles() {
      if (typeof document === 'undefined') return () => {}
      let style = document.getElementById(STYLE_ID)
      if (style === null) {
        style = document.createElement('style')
        style.id = STYLE_ID
        style.textContent = CSS
        document.head.appendChild(style)
        return () => { style.remove() }
      }
      return () => {}
    }

    const LABELS = {
      en: {
        panel: 'Agent mesh', subtitle: 'Multi-lead roster and direct delivery',
        leads: 'Leads', members: 'Bound members', unassigned: 'Unassigned sessions',
        deliveries: 'Delivery log', setLead: 'Set as lead', unsetLead: 'Remove lead',
        bind: 'Bind to lead', unbind: 'Unbind', stop: 'Force stop',
        refreshLead: 'Refresh lead', refreshMember: 'Refresh member',
        fixPermission: 'Set full access', deliveryMode: 'Delivery mode',
        steer: 'Interrupt (steer)', queue: 'Queue', fullAccess: 'Full access',
        limitedAccess: 'Limited access', context: 'Context', accepted: 'Accepted',
        failed: 'Failed', refresh: 'Refresh', alert: 'Alert', empty: 'Nothing here yet',
        noMembers: 'No bound members', cancel: 'Cancel', confirm: 'Confirm',
        selectSession: 'Select a session', selectLead: 'Select a lead', openSession: 'Open session',
        leadBadge: 'LEAD', modeHint: 'Default delivery', errorPrefix: 'Error',
        bindTo: 'Bind to…', noCandidates: 'No available sessions',
      },
      zh: {
        panel: 'Agent 网格', subtitle: '多领导者名册与即时消息投递',
        leads: '领导者', members: '已绑定成员', unassigned: '未绑定会话',
        deliveries: '消息投递记录', setLead: '设为 lead', unsetLead: '取消 lead',
        bind: '绑定现有会话', unbind: '解绑', stop: '强制停止',
        refreshLead: '刷新 lead', refreshMember: '刷新成员',
        fixPermission: '设为完全权限', deliveryMode: '投递策略',
        steer: '插话', queue: '排队', fullAccess: '完全权限',
        limitedAccess: '受限权限', context: '上下文', accepted: '已投递',
        failed: '投递失败', refresh: '刷新', alert: '提醒', empty: '暂无记录',
        noMembers: '尚未绑定成员', cancel: '取消', confirm: '确定',
        selectSession: '选择会话', selectLead: '选择 lead', openSession: '打开会话',
        leadBadge: 'LEAD', modeHint: '默认投递方式', errorPrefix: '出错',
        bindTo: '绑定到…', noCandidates: '暂无可选会话',
      },
    }

    function shortId(id) {
      const value = String(id ?? '')
      return value.length > 20 ? `${value.slice(0, 12)}…${value.slice(-4)}` : value
    }

    function useT(ctx) {
      const locale = ctx.get('locale')
      const [active, setActive] = React.useState(() => locale?.getLocale?.().active ?? 'en')
      React.useEffect(() => {
        if (locale === undefined) return
        const off = locale.subscribe?.(() => setActive(locale.getLocale?.().active ?? 'en'))
        return () => off?.()
      }, [locale])
      const dict = LABELS[active] ?? LABELS[String(active).split('-')[0]] ?? LABELS.en
      return React.useCallback(key => dict[key] ?? key, [dict])
    }

    // Strict descriptor codecs for mounting our custom Host Remote namespace on the Client.
    function codec(typeSymbol) {
      return { mode: 'strict', typeSymbol, create: () => ({ parse: value => value }) }
    }
    function descriptor(method, params) {
      return {
        id: `@restregular/dsh-agent-mesh#mesh/${method}`,
        service: 'meshRemote',
        namespace: 'mesh',
        method,
        invocation: { kind: 'direct' },
        parameters: params.map(name => ({
          name, wire: name, source: 'json', codec: codec(`mesh/${method}:${name}`),
        })),
        result: codec(`mesh/${method}:result`),
      }
    }
    const MESH_REMOTE = {
      package: '@restregular/dsh-agent-mesh',
      descriptors: [
        descriptor('getState', []),
        descriptor('setLead', ['args']),
        descriptor('bindMember', ['args']),
        descriptor('unbindMember', ['args']),
        descriptor('setDeliveryMode', ['args']),
        descriptor('setFullAccess', ['args']),
        descriptor('stopMember', ['args']),
        descriptor('refreshLead', ['args']),
        descriptor('refreshMember', ['args']),
        descriptor('sendMessage', ['args']),
      ],
    }

    let remoteReady = Promise.resolve()
    let remoteDisposer = undefined

    /** Read the mounted Remote namespace safely without declaring a circular inject. */
    function meshApi(ctx) {
      try { return ctx.get?.('remote.mesh') } catch { return undefined }
    }

    function unwrap(result) {
      if (result && typeof result === 'object' && 'ok' in result) {
        if (!result.ok) throw new Error(result.error?.message ?? String(result.error))
        return result.value
      }
      return result
    }

    /** Call the generated Remote namespace method, which takes positional args. */
    function invokeMesh(api, method, args) {
      const fn = api?.[method]
      if (typeof fn !== 'function') throw new Error(`mesh Remote 方法 ${method} 尚未就绪`)
      const paramCount = MESH_REMOTE.descriptors.find(d => d.method === method)?.parameters?.length ?? 0
      const result = paramCount === 0 ? fn() : fn(args ?? {})
      return unwrap(result)
    }

    function useMeshApi(ctx) {
      const [api, setApi] = React.useState(() => meshApi(ctx))
      React.useEffect(() => {
        let alive = true
        const sync = (value) => { if (alive) setApi(value ?? meshApi(ctx)) }
        void remoteReady.then(sync)
        const timer = setInterval(() => {
          const current = meshApi(ctx)
          if (current !== undefined) sync(current)
        }, 250)
        return () => { alive = false; clearInterval(timer) }
      }, [ctx])
      return api
    }

    function useMeshState(ctx, api) {
      const [state, setState] = React.useState({
        leads: [], unassigned: [], sessions: [], deliveryMode: 'steer', contextThreshold: 0.75, records: [],
      })
      const [error, setError] = React.useState('')
      const [busy, setBusy] = React.useState(false)
      const [dialog, setDialog] = React.useState(null)

      const call = React.useCallback((method, args) => {
        if (api === undefined) throw new Error('mesh Remote 尚未就绪')
        return invokeMesh(api, method, args)
      }, [api])

      const refresh = React.useCallback(async () => {
        if (api === undefined) return
        try {
          const next = await call('getState') ?? {}
          setState({
            leads: Array.isArray(next.leads) ? next.leads : [],
            unassigned: Array.isArray(next.unassigned) ? next.unassigned : [],
            sessions: Array.isArray(next.sessions) ? next.sessions : [],
            deliveryMode: next.deliveryMode === 'queue' ? 'queue' : 'steer',
            contextThreshold: next.contextThreshold ?? 0.75,
            records: Array.isArray(next.records) ? next.records : [],
          })
          setError('')
        } catch (cause) {
          setError(String(cause))
        }
      }, [api, call])

      React.useEffect(() => { void refresh() }, [refresh])
      React.useEffect(() => ctx.remote?.$on?.('mesh/changed', () => { void refresh() }), [ctx, refresh])

      const run = React.useCallback(async (fn) => {
        setBusy(true)
        setError('')
        try {
          await fn(call)
          await refresh()
        } catch (cause) {
          setError(String(cause))
        } finally {
          setBusy(false)
        }
      }, [refresh])

      return { state, error, busy, dialog, setDialog, run, call, refresh }
    }

    function Icon({ name, size = 16 }) {
      const paths = {
        mesh: h('g', { key: 'g', stroke: 'currentColor', strokeWidth: 1.7, fill: 'none', strokeLinecap: 'round' },
          h('line', { x1: 12, y1: 12, x2: 5, y2: 5 }), h('line', { x1: 12, y1: 12, x2: 19, y2: 5 }),
          h('line', { x1: 12, y1: 12, x2: 5, y2: 19 }), h('line', { x1: 12, y1: 12, x2: 19, y2: 19 })),
        lead: h('path', { key: 'p', d: 'M12 3l2.6 5.3 5.9.9-4.3 4.2 1 5.9L12 16.5 6.8 19.3l1-5.9L3.5 9.2l5.9-.9L12 3z', fill: 'currentColor' }),
      }
      return h('svg', { viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true, style: { display: 'block' } },
        name === 'lead' ? paths.lead : paths.mesh,
        h('circle', { cx: 12, cy: 12, r: 2.4, fill: 'currentColor' }))
    }

    function Button({ children, onClick, disabled, variant }) {
      return h('button', { type: 'button', className: `mesh-btn${variant ? ` mesh-btn-${variant}` : ''}`, onClick, disabled }, children)
    }

    function Dropdown({ value, options, onChange, disabled, placeholder }) {
      const [open, setOpen] = React.useState(false)
      const selected = options.find(option => option.value === value)
      return h('div', { className: 'mesh-dropdown' },
        h('button', {
          type: 'button', className: 'mesh-dropdown-trigger', disabled,
          onClick: () => setOpen(v => !v),
        }, selected?.label ?? placeholder ?? '', h('span', { className: 'mesh-dropdown-chevron' }, '▾')),
        open && h('div', { className: 'mesh-dropdown-menu' },
          options.length === 0
            ? h('div', { className: 'mesh-empty-members' }, placeholder)
            : h('div', null, ...options.map(option => h('button', {
              type: 'button', key: option.value, className: 'mesh-dropdown-item',
              'data-active': option.value === value ? 'true' : 'false',
              onClick: () => { setOpen(false); if (option.value !== value) onChange(option.value) },
            }, option.label))),
        ),
      )
    }

    function Section({ title, count, right, children, empty, hint }) {
      return h('section', { className: 'mesh-section' },
        h('div', { className: 'mesh-section-head' },
          h('h2', { className: 'mesh-section-title' },
            title, count !== undefined && h('span', { className: 'mesh-count' }, count)),
          right ?? (hint && h('span', { className: 'mesh-section-hint' }, hint))),
        empty ? h('div', { className: 'mesh-empty' }, empty) : children,
      )
    }

    function SessionRow({ item, t, onOpen, isLead, actions }) {
      if (!item) return null
      const pct = typeof item.pressureRatio === 'number' ? Math.round(item.pressureRatio * 100) : undefined
      const full = item.permissionPreset === 'danger-full-access'
      return h('div', { className: 'mesh-row' },
        h('div', { className: `mesh-avatar${isLead ? ' mesh-avatar-lead' : ''}` },
          isLead ? h(Icon, { name: 'lead', size: 14 }) : (item.title || shortId(item.sessionId)).slice(0, 2).toUpperCase()),
        h('div', { className: 'mesh-row-main' },
          h('button', { type: 'button', className: 'mesh-row-title', title: t('openSession'), onClick: () => onOpen(item.sessionId) },
            item.title || shortId(item.sessionId)),
          h('div', { className: 'mesh-row-meta' }, shortId(item.sessionId), item.live === false ? ' · persisted' : ''),
        ),
        isLead && h('span', { className: 'mesh-tag mesh-tag-lead' }, h('span', { className: 'mesh-dot' }), t('leadBadge')),
        pct !== undefined && h('span', { className: `mesh-tag${pct >= 75 ? ' mesh-tag-warn' : ''}`, title: `${t('context')} ${pct}%` }, `${pct}%`),
        !full && item.permissionPreset !== 'unknown' && h('span', { className: 'mesh-tag mesh-tag-warn' }, t('limitedAccess')),
        full && h('span', { className: 'mesh-tag' }, t('fullAccess')),
        actions && h('div', { className: 'mesh-row-actions' }, actions),
      )
    }

    function SelectDialog({ title, options, t, onPick, onClose }) {
      const [value, setValue] = React.useState(options[0]?.value ?? '')
      return h('div', { className: 'mesh-modal-mask', onClick: onClose },
        h('div', { className: 'mesh-modal', onClick: e => e.stopPropagation() },
          h('h3', { className: 'mesh-modal-title' }, title),
          h('div', { className: 'mesh-dropdown', style: { display: 'block' } },
            h(Dropdown, {
              value,
              options,
              onChange: setValue,
              placeholder: t('selectSession'),
            }),
          ),
          h('div', { className: 'mesh-modal-foot' },
            h(Button, { onClick: onClose }, t('cancel')),
            h(Button, { variant: 'primary', disabled: value === '', onClick: () => { onPick(value); onClose() } }, t('confirm')),
          ),
        ),
      )
    }

    function recordDetails(record, t) {
      if (record.kind === 'delivery') {
        return {
          name: `${shortId(record.fromSessionId || '?')} ${record.accepted ? '→' : '↛'} ${shortId(record.targetSessionId)}`,
          extra: [
            record.delivery && h('span', { key: 'mode', className: 'mesh-tag' }, record.delivery === 'steer' ? t('steer') : t('queue')),
            h('span', { key: 'state', className: `mesh-tag ${record.accepted ? '' : 'mesh-tag-error'}` }, record.accepted ? t('accepted') : t('failed')),
            record.leadSessionId && h('span', { key: 'lead', className: 'mesh-tag mesh-tag-lead' }, t('leadBadge')),
          ],
          summary: record.summary,
          error: record.error,
        }
      }
      if (record.kind === 'refresh-lead' || record.kind === 'refresh-member') {
        return {
          name: `${t('refresh')} · ${record.kind === 'refresh-lead' ? t('leads') : t('members')}`,
          extra: [h('span', { key: 'id', className: 'mesh-tag' }, `${shortId(record.oldSessionId)} → ${shortId(record.newSessionId)}`)],
        }
      }
      if (record.kind === 'alert') {
        return {
          name: `${t('alert')} · ${shortId(record.sessionId)}`,
          extra: [h('span', { key: 'pct', className: 'mesh-tag mesh-tag-warn' }, `${Math.round((record.ratio || 0) * 100)}%`)],
        }
      }
      return { name: `${t(record.kind) !== record.kind ? t(record.kind) : record.kind} · ${shortId(record.sessionId || record.leadSessionId)}`, extra: [] }
    }

    function DeliveryLog({ records, t, onOpen }) {
      const [expanded, setExpanded] = React.useState(null)
      if (!records || records.length === 0) return h('div', { className: 'mesh-empty' }, t('empty'))
      return h('div', { className: 'mesh-timeline' },
        ...records.map(record => {
          const info = recordDetails(record, t)
          const tone = record.kind === 'delivery'
            ? record.accepted ? 'var(--dsw-alias-state-business-primary)' : 'var(--dsw-alias-state-error-primary)'
            : record.kind === 'alert' ? 'var(--dsw-alias-state-warn-primary)' : 'var(--dsw-alias-border-l3)'
          const isOpen = expanded === record.id
          return h('div', { key: record.id, className: 'mesh-event', style: { '--mesh-event-tone': tone } },
            h('div', { className: 'mesh-event-top' },
              h('span', { className: 'mesh-event-time' }, new Date(record.time).toLocaleTimeString()),
              h('span', { className: 'mesh-event-name' }, info.name),
              ...info.extra,
              record.targetSessionId && h('div', { className: 'mesh-event-spacer' },
                h(Button, { variant: 'ghost', onClick: () => onOpen(record.targetSessionId) }, t('openSession'))),
            ),
            info.summary && h('div', {
              className: 'mesh-event-summary', 'data-open': isOpen ? 'true' : 'false',
              onClick: () => setExpanded(isOpen ? null : record.id),
            }, info.summary),
            info.error && h('div', { className: 'mesh-event-error' }, info.error),
          )
        }),
      )
    }

    function MeshPanel({ ctx, t }) {
      const uiWorkspace = ctx.get('uiWorkspace')
      const api = useMeshApi(ctx)
      const { state, error, busy, dialog, setDialog, run } = useMeshState(ctx, api)
      const onOpen = React.useCallback(sessionId => uiWorkspace?.openSession?.(sessionId), [uiWorkspace])
      const sessionLabel = item => `${item.title || shortId(item.sessionId)} · ${shortId(item.sessionId)}`
      const sessionOptions = items => (items ?? []).map(item => ({ value: item.sessionId, label: sessionLabel(item) }))

      const memberActions = (leadId, item) => [
        h(Button, { key: 'stop', variant: 'danger', disabled: busy,
          onClick: () => run(call => call('stopMember', { leadSessionId: leadId, sessionId: item.sessionId })) }, t('stop')),
        h(Button, { key: 'refresh', disabled: busy,
          onClick: () => run(call => call('refreshMember', { leadSessionId: leadId, sessionId: item.sessionId })) }, t('refreshMember')),
        h(Button, { key: 'unbind', variant: 'ghost', disabled: busy,
          onClick: () => run(call => call('unbindMember', { leadSessionId: leadId, sessionId: item.sessionId })) }, t('unbind')),
      ]

      const unassignedActions = item => [
        h(Button, { key: 'lead', disabled: busy,
          onClick: () => run(call => call('setLead', { sessionId: item.sessionId, enabled: true })) }, t('setLead')),
        h(Button, { key: 'bind', variant: 'ghost', disabled: busy || state.leads.length === 0,
          onClick: () => setDialog({ kind: 'bind', options: sessionOptions(state.sessions) }) }, t('bind')),
      ]

      return h('div', { className: 'mesh-page' },
        h('header', { className: 'mesh-head' },
          h('div', { className: 'mesh-title-wrap' },
            h('span', { className: 'mesh-title-icon' }, h(Icon, { name: 'mesh', size: 20 })),
            h('div', null,
              h('h1', { className: 'mesh-title' }, t('panel')),
              h('p', { className: 'mesh-subtitle' }, t('subtitle')),
            ),
          ),
          h('div', { className: 'mesh-toolbar' },
            h('span', { className: 'mesh-section-hint' }, t('modeHint')),
            h(Dropdown, {
              value: state.deliveryMode,
              disabled: busy || api === undefined,
              options: [
                { value: 'steer', label: t('steer') },
                { value: 'queue', label: t('queue') },
              ],
              onChange: mode => run(call => call('setDeliveryMode', { mode })),
              placeholder: t('deliveryMode'),
            }),
            h(Button, {
              variant: 'primary', disabled: busy || api === undefined,
              onClick: () => setDialog({
                kind: 'setLead',
                options: sessionOptions(state.sessions.filter(item => !state.leads.some(lead => lead.sessionId === item.sessionId))),
              }),
            }, t('setLead')),
          ),
        ),
        error && h('div', { className: 'mesh-error' }, `${t('errorPrefix')}: ${error}`),
        h(Section, { title: t('leads'), count: state.leads.length, empty: t('empty') },
          ...state.leads.map(lead => h('div', { key: lead.sessionId, className: 'mesh-lead-card' },
            h(SessionRow, {
              item: lead.info || { sessionId: lead.sessionId, title: '', permissionPreset: 'unknown' },
              t, onOpen, isLead: true,
              actions: [
                h(Button, { key: 'refresh', disabled: busy,
                  onClick: () => run(call => call('refreshLead', { leadSessionId: lead.sessionId })) }, t('refreshLead')),
                h(Button, { key: 'bind', disabled: busy,
                  onClick: () => setDialog({
                    kind: 'bind', leadId: lead.sessionId,
                    options: sessionOptions(state.sessions.filter(item => !lead.members.some(m => m.sessionId === item.sessionId))),
                  }) }, t('bind')),
                h(Button, { key: 'unset', variant: 'ghost', disabled: busy,
                  onClick: () => run(call => call('setLead', { sessionId: lead.sessionId, enabled: false })) }, t('unsetLead')),
              ],
            }),
            h('div', { className: 'mesh-members' },
              lead.members.length === 0
                ? h('div', { className: 'mesh-empty-members' }, t('noMembers'))
                : h('div', null, ...lead.members.map(member => h(SessionRow, {
                  key: member.sessionId,
                  item: member.info || { sessionId: member.sessionId, title: '', permissionPreset: 'unknown' },
                  t, onOpen,
                  actions: memberActions(lead.sessionId, member.info || { sessionId: member.sessionId }),
                }))),
            ),
          )),
        ),
        h(Section, { title: t('unassigned'), count: state.unassigned.length, empty: t('empty') },
          ...state.unassigned.map(item => h(SessionRow, { key: item.sessionId, item, t, onOpen, actions: unassignedActions(item) })),
        ),
        h(Section, { title: t('deliveries'), count: state.records.length, empty: t('empty') },
          h(DeliveryLog, { records: state.records, t, onOpen }),
        ),
        dialog && h(SelectDialog, {
          title: dialog.kind === 'bind' ? `${t('bind')} · ${t('selectSession')}` : t('setLead'),
          options: dialog.options || [],
          t,
          onClose: () => setDialog(null),
          onPick: sessionId => {
            if (dialog.kind === 'bind') {
              void run(call => call('bindMember', { leadSessionId: dialog.leadId, sessionId }))
            } else {
              void run(call => call('setLead', { sessionId, enabled: true }))
            }
          },
        }),
      )
    }

    function MeshIcon({ size }) {
      return h('svg', { viewBox: '0 0 24 24', width: size || 16, height: size || 16, 'aria-hidden': true, style: { display: 'block' } },
        h('g', { stroke: 'currentColor', strokeWidth: 1.7, fill: 'none', strokeLinecap: 'round' },
          h('line', { x1: 12, y1: 12, x2: 5, y2: 5 }), h('line', { x1: 12, y1: 12, x2: 19, y2: 5 }),
          h('line', { x1: 12, y1: 12, x2: 5, y2: 19 }), h('line', { x1: 12, y1: 12, x2: 19, y2: 19 })),
        h('circle', { cx: 12, cy: 12, r: 2.4, fill: 'currentColor' }),
        h('circle', { cx: 5, cy: 5, r: 1.8, fill: 'currentColor' }), h('circle', { cx: 19, cy: 5, r: 1.8, fill: 'currentColor' }),
        h('circle', { cx: 5, cy: 19, r: 1.8, fill: 'currentColor' }), h('circle', { cx: 19, cy: 19, r: 1.8, fill: 'currentColor' }))
    }

    class MeshBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { error: null }
      }
      static getDerivedStateFromError(error) {
        return { error: String(error) }
      }
      render() {
        if (this.state.error !== null) {
          return h('div', { className: 'mesh-page' },
            h('div', { className: 'mesh-error' }, `Agent 网格渲染出错：${this.state.error}`))
        }
        return this.props.children
      }
    }

    function MenuEntry({ t, action, ctx }) {
      return function MeshMenuItem({ sessionId, useMenuOpenState }) {
        const [, setOpen] = useMenuOpenState?.() ?? [false, () => {}]
        const [state, setState] = React.useState({ leads: [], sessions: [] })
        React.useEffect(() => {
          const api = meshApi(ctx)
          if (api === undefined) return
          void invokeMesh(api, 'getState').then(next => setState(next)).catch(() => {})
        }, [ctx])
        const isLead = state.leads?.some(lead => lead.sessionId === sessionId)
        return h('div', null,
          h('button', {
            type: 'button', className: 'mesh-menu-item', role: 'menuitem',
            onClick: () => {
              setOpen(false)
              const api = meshApi(ctx)
              if (api === undefined) return
              void Promise.resolve(invokeMesh(api,
                action === 'lead' ? 'setLead' : 'bindMember',
                action === 'lead' ? { sessionId, enabled: !isLead } : { leadSessionId: state.leads?.[0]?.sessionId, sessionId }
              ))
            },
          }, action === 'lead' ? (isLead ? t('unsetLead') : t('setLead')) : t('bind')),
        )
      }
    }

    return {
      inject: ['slots', 'layout', 'locale', 'remote'],
      apply(ctx) {
        ctx.effect(installStyles, 'mesh: styles')
        ctx.effect(() => {
          ctx.locale.register('mesh', 'en', LABELS.en)
          ctx.locale.register('mesh', 'zh', LABELS.zh)
          return () => {}
        }, 'mesh: locale')
        remoteReady = (ctx.remote?.$mount?.(MESH_REMOTE) ?? Promise.resolve())
          .then(dispose => { remoteDisposer = dispose })
          .catch(error => { console.error('[mesh] remote mount failed', error) })
        ctx.effect(() => () => {
          if (remoteDisposer !== undefined) void remoteDisposer()
          remoteDisposer = undefined
        }, 'mesh: remote disposer')
        ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: 'mesh', order: 2,
          label: () => 'Agent 网格', locale: 'mesh',
        }, function MeshPanelIcon({ size }) { return h(Icon, { name: 'mesh', size: size || 16 }) })), 'mesh: sidebar entry')
        ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: 'mesh', locale: 'mesh',
        }, function MeshPanelEntry({ t }) {
          return h(MeshBoundary, null, h(MeshPanel, { ctx, t }))
        })), 'mesh: main panel')
        ctx.effect(() => ctx.slots.inject('sidebar.workspaces.session.menu.item', () =>
          ctx.slots.register({ name: 'sidebar.workspaces.session.menu.item', id: 'mesh-set-lead', order: 400 },
            MenuEntry({ t: LABELS.zh, action: 'lead', ctx }))), 'mesh: session menu lead')
      },
    }
  },
})

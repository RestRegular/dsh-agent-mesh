/** Client half of the Agent mesh bundle: sidebar entry + dedicated mesh panel. */

window.__ModuleLoader__.load({
  id: '@restregular/dsh-agent-mesh',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    function shortId(id) {
      return typeof id === 'string' && id.length > 22 ? `${id.slice(0, 14)}…${id.slice(-4)}` : String(id ?? '')
    }

    function useMeshState(ctx) {
      const [state, setState] = React.useState({
        leads: [], unassigned: [], deliveryMode: 'steer', contextThreshold: 0.75, records: [],
      })
      const [error, setError] = React.useState('')
      const [busy, setBusy] = React.useState(false)
      const [dialog, setDialog] = React.useState(null)

      const refresh = React.useCallback(async () => {
        try {
          const next = await ctx.remote.mesh.getState()
          setState(next)
          setError('')
        } catch (cause) {
          setError(String(cause))
        }
      }, [ctx])

      React.useEffect(() => {
        void refresh()
        const off = ctx.remote.$on('mesh/changed', () => { void refresh() })
        return () => off()
      }, [ctx, refresh])

      const run = React.useCallback(async (fn) => {
        setBusy(true)
        setError('')
        try {
          await fn()
          await refresh()
        } catch (cause) {
          setError(String(cause))
        } finally {
          setBusy(false)
        }
      }, [refresh])

      return { state, error, busy, dialog, setDialog, run, refresh }
    }

    function SessionRow({ item, t, action, onOpen, badge, children }) {
      if (!item) return null
      const pct = typeof item.pressureRatio === 'number'
        ? Math.round(item.pressureRatio * 100)
        : undefined
      const full = item.permissionPreset === 'danger-full-access'
      const style = {
        display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px',
        borderRadius: 8, border: '1px solid var(--dsw-alias-border-secondary)',
        background: 'var(--dsw-alias-bg-secondary)', marginBottom: 6, flexWrap: 'wrap',
      }
      return h('div', { style },
        h('button', {
          type: 'button',
          title: t('openSession'),
          onClick: () => onOpen(item.sessionId),
          style: {
            border: 'none', background: 'none', color: 'var(--dsw-alias-fg-primary)',
            cursor: 'pointer', flex: '1 1 180px', textAlign: 'left', padding: 0,
            fontSize: 13, fontWeight: 500,
          },
        }, item.title || shortId(item.sessionId), h('span', {
          style: { marginLeft: 6, opacity: 0.6, fontWeight: 400, fontSize: 11 },
        }, shortId(item.sessionId))),
        badge,
        pct !== undefined && h('span', {
          title: `${t('context')} ${pct}%`,
          style: {
            fontSize: 11, padding: '1px 6px', borderRadius: 10,
            background: pct >= 75 ? 'var(--dsw-alias-bg-danger)' : 'var(--dsw-alias-bg-tertiary)',
            color: pct >= 75 ? 'var(--dsw-alias-fg-danger)' : 'var(--dsw-alias-fg-secondary)',
          },
        }, `${pct}%`),
        !full && h('span', {
          style: {
            fontSize: 11, padding: '1px 6px', borderRadius: 10,
            background: 'var(--dsw-alias-bg-warning)', color: 'var(--dsw-alias-fg-warning)',
          },
        }, t('limitedAccess')),
        action,
        children,
      )
    }

    function Button({ children, onClick, disabled, tone }) {
      return h('button', {
        type: 'button',
        onClick,
        disabled,
        style: {
          border: '1px solid var(--dsw-alias-border-secondary)',
          borderRadius: 6,
          padding: '3px 8px',
          fontSize: 11,
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.5 : 1,
          background: tone === 'danger' ? 'var(--dsw-alias-bg-danger)' : 'var(--dsw-alias-bg-tertiary)',
          color: tone === 'danger' ? 'var(--dsw-alias-fg-danger)' : 'var(--dsw-alias-fg-primary)',
        },
      }, children)
    }

    function Section({ title, children, right }) {
      return h('section', { style: { marginBottom: 18 } },
        h('div', {
          style: {
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            marginBottom: 8, fontSize: 12, fontWeight: 600,
            color: 'var(--dsw-alias-fg-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em',
          },
        }, h('span', null, title), right),
        children,
      )
    }

    function SelectDialog({ title, options, t, onPick, onClose }) {
      const [value, setValue] = React.useState('')
      return h('div', {
        style: {
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center',
        },
        onClick: onClose,
      }, h('div', {
        style: {
          minWidth: 340, maxWidth: 520, padding: 18, borderRadius: 12,
          background: 'var(--dsw-alias-bg-primary)', color: 'var(--dsw-alias-fg-primary)',
          border: '1px solid var(--dsw-alias-border-secondary)',
          boxShadow: '0 20px 60px rgba(0,0,0,0.35)',
        },
        onClick: event => event.stopPropagation(),
      },
        h('div', { style: { fontSize: 14, fontWeight: 600, marginBottom: 12 } }, title),
        h('select', {
          value,
          onChange: event => setValue(event.target.value),
          style: {
            width: '100%', padding: '7px 9px', borderRadius: 6,
            background: 'var(--dsw-alias-bg-secondary)', color: 'var(--dsw-alias-fg-primary)',
            border: '1px solid var(--dsw-alias-border-secondary)', marginBottom: 14,
          },
        },
          h('option', { value: '' }, t('selectSession')),
          ...options.map(option => h('option', { key: option.sessionId, value: option.sessionId },
            `${option.title || shortId(option.sessionId)} · ${shortId(option.sessionId)}`)),
        ),
        h('div', { style: { display: 'flex', justifyContent: 'flex-end', gap: 8 } },
          h(Button, { onClick: onClose }, t('cancel')),
          h(Button, {
            disabled: value === '',
            onClick: () => { onPick(value); onClose() },
          }, t('confirm')),
        ),
      ))
    }

    function DeliveryLog({ records, t, onOpen }) {
      const [expanded, setExpanded] = React.useState(null)
      if (!records || records.length === 0) {
        return h('div', { style: { opacity: 0.6, fontSize: 12 } }, t('empty'))
      }
      const toneFor = (record) => {
        if (record.kind === 'delivery') return record.accepted ? 'success' : 'danger'
        if (record.kind === 'alert' || record.kind === 'permission') return 'warning'
        return 'info'
      }
      const colorFor = (tone) => ({
        success: 'var(--dsw-alias-fg-success)',
        danger: 'var(--dsw-alias-fg-danger)',
        warning: 'var(--dsw-alias-fg-warning)',
        info: 'var(--dsw-alias-fg-info)',
      }[tone] || 'var(--dsw-alias-fg-secondary)')
      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
        ...records.map(record => {
          const tone = toneFor(record)
          const isOpen = expanded === record.id
          const head = record.kind === 'delivery'
            ? `${shortId(record.fromSessionId || '?')} → ${shortId(record.targetSessionId)}`
            : record.kind === 'refresh-lead'
              ? `${t('refresh')} lead: ${shortId(record.oldSessionId)} → ${shortId(record.newSessionId)}`
              : record.kind === 'refresh-member'
                ? `${t('refresh')} member: ${shortId(record.oldSessionId)} → ${shortId(record.newSessionId)}`
                : record.kind === 'alert'
                  ? `${t('alert')} ${shortId(record.sessionId)} · ${Math.round((record.ratio || 0) * 100)}%`
                  : `${record.kind} · ${shortId(record.sessionId || record.leadSessionId || '')}`
          return h('div', {
            key: record.id,
            style: {
              border: '1px solid var(--dsw-alias-border-secondary)',
              borderLeft: `3px solid ${colorFor(tone)}`,
              borderRadius: 8, padding: '9px 12px',
              background: 'var(--dsw-alias-bg-secondary)', fontSize: 12,
            },
          },
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
              h('span', { style: { opacity: 0.65, fontVariantNumeric: 'tabular-nums' } },
                new Date(record.time).toLocaleTimeString()),
              h('span', { style: { fontWeight: 600 } }, head),
              record.delivery && h('span', {
                style: {
                  padding: '1px 6px', borderRadius: 10, fontSize: 10,
                  background: 'var(--dsw-alias-bg-tertiary)', color: 'var(--dsw-alias-fg-secondary)',
                },
              }, record.delivery === 'steer' ? t('steer') : t('queue')),
              record.kind === 'delivery' && h('span', { style: { color: colorFor(tone) } },
                record.accepted ? t('accepted') : t('failed')),
              record.via && h('span', { style: { opacity: 0.6, fontSize: 10 } }, record.via),
              record.targetSessionId && h('span', { style: { marginLeft: 'auto' } },
                h(Button, { onClick: () => onOpen(record.targetSessionId) }, t('openSession'))),
            ),
            record.summary && h('div', {
              onClick: () => setExpanded(isOpen ? null : record.id),
              style: {
                marginTop: 6, cursor: 'pointer', opacity: 0.85,
                whiteSpace: isOpen ? 'pre-wrap' : 'nowrap',
                overflow: 'hidden', textOverflow: 'ellipsis',
                color: 'var(--dsw-alias-fg-secondary)',
              },
            }, record.summary),
            record.error && h('div', {
              style: { marginTop: 6, color: 'var(--dsw-alias-fg-danger)', fontSize: 11, whiteSpace: 'pre-wrap' },
            }, record.error),
          )
        }),
      )
    }

    function MeshPanel({ ctx, t }) {
      const uiWorkspace = ctx.get('uiWorkspace')
      const { state, error, busy, dialog, setDialog, run } = useMeshState(ctx)
      const onOpen = React.useCallback((sessionId) => {
        uiWorkspace?.openSession?.(sessionId)
      }, [uiWorkspace])

      const rows = (items, leadId, unassigned) => items.map(item => h(SessionRow, {
        key: item.sessionId,
        item,
        t,
        onOpen,
        badge: leadId !== undefined ? undefined : h('span', {
          style: {
            fontSize: 10, padding: '1px 6px', borderRadius: 10,
            background: 'var(--dsw-alias-bg-accent)', color: 'var(--dsw-alias-fg-accent)',
          },
        }, t('leads')),
        action: h('div', { style: { display: 'flex', gap: 4, flexWrap: 'wrap' } },
          !unassigned && item.permissionPreset !== 'danger-full-access' && h(Button, {
            disabled: busy,
            onClick: () => run(() => ctx.remote.mesh.setFullAccess({ sessionId: item.sessionId })),
          }, t('fixPermission')),
          leadId !== undefined && h(Button, {
            disabled: busy,
            tone: 'danger',
            onClick: () => run(() => ctx.remote.mesh.stopMember({ leadSessionId: leadId, sessionId: item.sessionId })),
          }, t('stop')),
          leadId !== undefined && h(Button, {
            disabled: busy,
            onClick: () => run(() => ctx.remote.mesh.refreshMember({ leadSessionId: leadId, sessionId: item.sessionId })),
          }, t('refreshMember')),
          leadId !== undefined && h(Button, {
            disabled: busy,
            onClick: () => run(() => ctx.remote.mesh.unbindMember({ leadSessionId: leadId, sessionId: item.sessionId })),
          }, t('unbind')),
          unassigned && h(Button, {
            disabled: busy,
            onClick: () => run(() => ctx.remote.mesh.setLead({ sessionId: item.sessionId, enabled: true })),
          }, t('setLead')),
          unassigned && h(Button, {
            disabled: busy,
            onClick: () => setDialog({ kind: 'bind', options: state.leads }),
          }, t('bind')),
        ),
      }))

      return h('div', {
        style: {
          padding: '20px 24px', maxWidth: 980, margin: '0 auto',
          color: 'var(--dsw-alias-fg-primary)',
          background: 'var(--dsw-alias-bg-primary)', minHeight: '100%',
        },
      },
        h('div', {
          style: {
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            marginBottom: 18, gap: 12, flexWrap: 'wrap',
          },
        },
          h('h1', { style: { fontSize: 20, fontWeight: 600, margin: 0 } }, t('panel')),
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
            h('span', { style: { fontSize: 12, opacity: 0.75 } }, t('deliveryMode')),
            h('select', {
              value: state.deliveryMode,
              disabled: busy,
              onChange: event => run(() => ctx.remote.mesh.setDeliveryMode({ mode: event.target.value })),
              style: {
                padding: '4px 8px', borderRadius: 6, fontSize: 12,
                background: 'var(--dsw-alias-bg-secondary)', color: 'var(--dsw-alias-fg-primary)',
                border: '1px solid var(--dsw-alias-border-secondary)',
              },
            },
              h('option', { value: 'steer' }, t('steer')),
              h('option', { value: 'queue' }, t('queue')),
            ),
            h(Button, {
              disabled: busy,
              onClick: () => setDialog({ kind: 'unassigned', options: state.unassigned }),
            }, t('setLead')),
          ),
        ),
        error && h('div', {
          style: {
            padding: '8px 12px', marginBottom: 14, borderRadius: 8, fontSize: 12,
            background: 'var(--dsw-alias-bg-danger)', color: 'var(--dsw-alias-fg-danger)',
          },
        }, error),
        h(Section, { title: t('leads') },
          state.leads.length === 0
            ? h('div', { style: { opacity: 0.6, fontSize: 12 } }, t('empty'))
            : h('div', null, ...state.leads.map(lead => h('div', {
              key: lead.sessionId,
              style: {
                border: '1px solid var(--dsw-alias-border-secondary)',
                borderRadius: 10, padding: 12, marginBottom: 10,
                background: 'var(--dsw-alias-bg-tertiary)',
              },
            },
              h(SessionRow, {
                item: lead.info || { sessionId: lead.sessionId, title: '', permissionPreset: 'unknown' },
                t,
                onOpen,
                badge: h('span', {
                  style: {
                    fontSize: 10, padding: '1px 6px', borderRadius: 10,
                    background: 'var(--dsw-alias-bg-accent)', color: 'var(--dsw-alias-fg-accent)',
                  },
                }, t('leads')),
                action: h('div', { style: { display: 'flex', gap: 4, flexWrap: 'wrap' } },
                  h(Button, {
                    disabled: busy,
                    onClick: () => run(() => ctx.remote.mesh.refreshLead({ leadSessionId: lead.sessionId })),
                  }, t('refreshLead')),
                  h(Button, {
                    disabled: busy,
                    onClick: () => setDialog({ kind: 'bind', leadId: lead.sessionId, options: state.unassigned }),
                  }, t('bind')),
                  h(Button, {
                    disabled: busy,
                    onClick: () => run(() => ctx.remote.mesh.setLead({ sessionId: lead.sessionId, enabled: false })),
                  }, t('unsetLead')),
                ),
              }),
              rows(lead.members.map(member => member.info || { sessionId: member.sessionId, permissionPreset: 'unknown' }), lead.sessionId, false),
            ))),
        ),
        h(Section, { title: t('unassigned') },
          rows(state.unassigned, undefined, true),
        ),
        h(Section, { title: t('deliveries') },
          h(DeliveryLog, { records: state.records, t, onOpen }),
        ),
        dialog && h(SelectDialog, {
          title: dialog.kind === 'bind' ? t('bind') : t('setLead'),
          options: dialog.options || [],
          t,
          onClose: () => setDialog(null),
          onPick: (sessionId) => {
            if (dialog.kind === 'bind') {
              void run(() => ctx.remote.mesh.bindMember({ leadSessionId: dialog.leadId, sessionId }))
            } else {
              void run(() => ctx.remote.mesh.setLead({ sessionId, enabled: true }))
            }
          },
        }),
      )
    }

    function MeshIcon({ size }) {
      return h('svg', {
        viewBox: '0 0 24 24', width: size || 16, height: size || 16,
        'aria-hidden': true, style: { display: 'block' },
      },
        h('g', { stroke: 'currentColor', strokeWidth: 1.8, fill: 'none', strokeLinecap: 'round' },
          h('line', { x1: 12, y1: 12, x2: 5, y2: 5 }),
          h('line', { x1: 12, y1: 12, x2: 19, y2: 5 }),
          h('line', { x1: 12, y1: 12, x2: 5, y2: 19 }),
          h('line', { x1: 12, y1: 12, x2: 19, y2: 19 }),
        ),
        h('circle', { cx: 12, cy: 12, r: 2.6, fill: 'currentColor' }),
        h('circle', { cx: 5, cy: 5, r: 1.8, fill: 'currentColor' }),
        h('circle', { cx: 19, cy: 5, r: 1.8, fill: 'currentColor' }),
        h('circle', { cx: 5, cy: 19, r: 1.8, fill: 'currentColor' }),
        h('circle', { cx: 19, cy: 19, r: 1.8, fill: 'currentColor' }),
      )
    }

    const LABELS = {
      en: {
        panel: 'Agent mesh', leads: 'Leads', members: 'Members', unassigned: 'Unassigned sessions',
        deliveries: 'Delivery log', alerts: 'Context alerts', setLead: 'Set as lead', unsetLead: 'Remove lead',
        bind: 'Bind to lead', unbind: 'Unbind', stop: 'Force stop', refreshLead: 'Refresh lead',
        refreshMember: 'Refresh member', fixPermission: 'Set full access', deliveryMode: 'Delivery mode',
        steer: 'Interrupt (steer)', queue: 'Queue', fullAccess: 'Full access', limitedAccess: 'Limited access',
        context: 'Context', accepted: 'Accepted', failed: 'Failed', refresh: 'Refresh', alert: 'Alert',
        empty: 'No entries yet', cancel: 'Cancel', confirm: 'Confirm', selectSession: 'Select a session',
        openSession: 'Open session',
      },
      zh: {
        panel: 'Agent 网格', leads: '领导者', members: '绑定成员', unassigned: '未绑定会话',
        deliveries: '投递记录', alerts: '上下文提醒', setLead: '设为 lead', unsetLead: '取消 lead',
        bind: '绑定到 lead', unbind: '解绑', stop: '强制停止', refreshLead: '刷新 lead',
        refreshMember: '刷新成员', fixPermission: '设为完全权限', deliveryMode: '投递策略',
        steer: '插话', queue: '排队', fullAccess: '完全权限', limitedAccess: '受限权限',
        context: '上下文', accepted: '已接受', failed: '失败', refresh: '刷新', alert: '提醒',
        empty: '暂无记录', cancel: '取消', confirm: '确定', selectSession: '选择会话',
        openSession: '打开会话',
      },
    }

    function useStrings(ctx) {
      const locale = ctx.get('locale')
      const [active, setActive] = React.useState(() => locale?.locale?.() ?? 'en')
      React.useEffect(() => {
        if (locale === undefined) return
        const off = locale.subscribe?.(() => setActive(locale.locale?.() ?? 'en'))
        return () => off?.()
      }, [locale])
      const dict = LABELS[active] ?? LABELS[active?.split?.('-')?.[0]] ?? LABELS.en
      return React.useCallback(key => dict[key] ?? key, [dict])
    }

    return {
      inject: ['slots', 'layout', 'locale', 'remote'],
      apply(ctx) {
        ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'mesh',
          order: 2,
          label: () => 'Agent mesh',
        }, MeshIcon)), 'mesh: sidebar entry')

        ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: 'mesh',
        }, function MeshPanelEntry() {
          const t = useStrings(ctx)
          return h(MeshPanel, { ctx, t })
        })), 'mesh: main panel')
      },
    }
  },
})

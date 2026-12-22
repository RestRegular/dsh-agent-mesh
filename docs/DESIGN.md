# dsh-agent-mesh 设计稿 v4（待评审）

> 状态：**设计阶段，尚未实现**。基于本机运行的 DSH `0.2.3-alpha.3` 的 `cordis_inspect` 实时 Service / Event 契约、已安装源码与 `dsh-doc` 技能规范编写，所有引用的 API 均已核对。
> v4 变更：新增「新会话默认完全权限」「记忆权限阻塞的根因与解法」「lead/成员上下文过长时的会话刷新（含 lead 身份转移与成员身份交接）」；明确刷新优先于压缩。

---

## 0. 先回答三个关键问题

### 0.1 为什么成员会因为「记忆权限」卡住？需要改记忆插件吗？

**不需要修改记忆插件。** 根因不在记忆插件本身，而在 DSH 的**会话级权限预设**机制：

- 本机 `dsh-permission-presets` 的默认配置（`src/index.ts:190-199`）只有两个预设：
  - `workspace-write`：`sandbox: workspace-write` + `approval: ask`
  - `danger-full-access`：`sandbox: danger-full-access` + `approval: never`
- `PermissionPresetService.pinInitialPermission()`（`:501-529`）在**每个 Agent 创建时**按 `defaultPreset` 向会话日志写入 `permission/preset`、`sandbox/mode`、`approval/policy`。
- `ApprovalService`（`dsh-user-approval/src/index.ts:60-77`）在 `approval: 'ask'` 下把需要审批的操作交给 answerer；若无可用 answerer 则 fail-closed 返回 `unavailable`。记忆系统向作用域申请权限（`memory_scopes(action="request")`）正是这类操作——**成员会话在后台运行、没人点审批，就会一直阻塞或失败**。

**本插件的解法（三层，均不改记忆插件）**：

1. **根治**：lead 创建的新会话（成员）在 Agent 创建后立即套用 `danger-full-access` 预设（`sandbox: danger-full-access` + `approval: never`），从源头消除审批阻塞。
2. **兜底**：对由用户手动绑定进来的现有会话，在绑定到 lead 后，通过 `permissionPresets.setPreset({ sessionId, preset: 'danger-full-access' })` 或被 `memory_scopes` 拒绝/卡住时自动提示用户一键切换；面板显示每个会话的权限预设，非完全权限的标警告色。
3. **流程**：新会话的初始提示词明确告知记忆作用域归口（项目细节归 `project:<cwd>`、跨项目结论归 `custom:dsh-plugin-dev`、不写 `global`），并在创建提示词里带上记忆作用域说明，使 Agent 直接读所需记忆而不发起写权限申请。

> 说明：`approval: never` 意味着「不弹审批、需要审批的操作自动拒绝」，所以它配合 `danger-full-access` 才是无阻塞的完全权限；这不是放开审批，而是避免无人值守会话挂起。

### 0.2 刷新会话 vs 压缩上下文，哪个更好？

**结论：以「刷新会话」为主，「压缩上下文」为辅。**

| 维度 | 刷新会话（新会话 + 身份交接） | 压缩上下文（compaction） |
|---|---|---|
| 上下文洁净度 | 完全干净，无历史噪声与旧工具结果 | 摘要仍有损，长跑累积后质量下降 |
| 长稳运行 | 可无限轮次续跑（每次刷新重置时钟） | 多次压缩后仍会触发上限、丢失细节 |
| 状态连续性 | 需要交接：身份记忆/初始提示词/任务状态 | 天然连续 |
| 成本与风险 | 交接设计得好则低；需处理 in-flight 消息 | 单次成本低，但不解决根本老化 |
| 适合场景 | **长时间运行、多轮协作的 lead 与成员** | 短期、单次任务的中途减负 |

所以设计上：**主路径是刷新（Refreshed Session）**，并保留压缩作为「暂不能刷新时的降级手段」。当上下文压力达到阈值时，插件先提醒 lead 执行刷新；若 lead 判断当前任务不能中断，可选择压缩上下文继续。

### 0.3 lead 自己刷新如何保证身份不丢？

lead 身份由**用户Configuration 中的 `config.roster.leads`** 决定，不写在会话日志里。因此刷新是纯配置原子替换 + 会话归档：

1. lead 发起 `mesh_refresh_self`（或插件到阈值提醒后由 lead 调用）；
2. 插件创建新会话（默认完全权限，并继承原 lead 的 cwd / agentPreset / 身份记忆）；
3. 在 `config.roster` 中把 `leads[oldLeadId]` 整条迁移到 `leads[newLeadId]`（包含 `members` 与任意元数据），**同时保留旧 lead 对所有成员的绑定关系**；
4. 由**新 lead** 归档旧 lead 会话（`workspaceRegistry.archiveSession(oldLeadId)`）；
5. 给新 lead 注入初始提示词（含身份记忆、当前成员名册、进行中任务摘要、插件协议说明）。

由于第 3 步是一次 `configEditor.edit` 原子写入，不存在「两个 lead 争抢同一名册」的中间态。

---

## 1. 定位

让 DSH 中任意会话可以互相通信，并支持多个领导者（lead）驱动自己名册内的成员会话。lead 身份与现有会话的绑定关系**只由用户在会话界面手动设置**，Agent 不能自行成为 lead 或绑定现有会话；lead 仅可通过工具「添加成员」（新建会话并自动绑定给自己）。

## 2. 权限与关系模型

| 关系 | 设置方 | 允许的操作 |
|---|---|---|
| **用户设置**（唯一权威） | 用户在面板手动操作 | 指定/取消 lead、把现有会话绑定到某个 lead、解绑；写入插件配置 `config.roster` |
| **lead 驱动** | lead Agent 通过工具 | 添加成员（新建会话并自动绑定）、向已绑定成员投递消息、强制停止已绑定成员、归档已绑定成员、刷新自身/刷新成员 |
| **开放通信** | 任意 Agent | 读取任意会话回复、向任意会话主动投递消息（回复也视为发送消息，由 Agent 在消息中自行引用语义处理） |

**硬规则**：
- 可以有**多个 lead 同时存在**，各自维护独立的 `members` 列表；同一成员允许被多个 lead 绑定（不独占）。
- Agent **不能**调用任何修改 lead 身份或绑定现有会话的工具。
- lead 只能驱动**已绑定**会话；对未绑定会话调用驱动工具，由 `ctx.tools.guard()` 同步拒绝并给出明确原因。
- **没有回复消息工具**：回复自身也视作一次发送消息，由 Agent 在消息正文里自行引用被回复内容的语义。
- 消息投递工具**只返回投递结果**，不等待目标 Agent 产出回复。

---

## 3. 架构总览

**Host + Client 双半插件**（同一个 bundle）：

```
                    ┌──────────────────────────────────────┐
  用户（会话界面）   │  sidebar.panellist 入口按钮           │
                    │  main[key=mesh] 独立面板              │
                    │   - lead/成员树 + 点击跳转会话         │
                    │   - 绑定/解绑/设 lead（仅用户）        │
                    │   - 权限预设徽章 + 一键修复            │
                    │   - 上下文压力提醒 + 刷新操作          │
                    │   - 消息投递记录（美观卡片流）         │
                    └───────────────┬──────────────────────┘
                                    │ Host Remote（用户操作）
                                    ▼
  Agent (任意会话) ──► mesh tools ──► MeshService (Host)
                                    ├── Roster: config.roster (configEditor 持久化)
                                    ├── Provisioner: 完全权限 + 初始提示词
                                    ├── Delivery: sessionController.prompt / subagents.sendMessage
                                    ├── Directory: sessionQuery / sessionController
                                    ├── Pressure: tokenMeter + 提醒状态机
                                    └── Log: 投递与刷新记录（持久化）
```

### 3.1 两侧通信方式

按 `user-actions.md`「一个操作、两个调用者」原则：

1. **MeshService（Host）**实现所有业务操作：名册维护、会话创建与权限初始化、消息投递、强制停止、刷新、投递记录查询。
2. **Client 面板**通过公开的 Host Remote 命名空间（`ctx.remote.mesh.*`）调用用户操作，并订阅变更事件刷新。
3. **Agent 工具**调用同一个 MeshService；驱动类工具带 `callerAgent` 身份用于 guard 校验。

### 3.2 已核对的宿主 API

| 用途 | Service / Event | 方法或事件 | 说明 |
|---|---|---|---|
| 会话清单 | `sessionQuery` | `listSessions()`, `readTitleSnapshots(ids)` | live-preferred 逻辑语料 |
| 读取回复 | `sessionQuery` | `listEvents(id)`, `readSession(id)` | 抽取 `assistant/message` 的 `text` 块 |
| 消息投递 | `sessionController` | `@Remote('prompt') prompt(request, signal)` | `mode: 'steer'\|'queue'` |
| 同树投递降级 | `subagents` | `sendMessage(sender, targetId, content, { signal })` | 同一 subagent 树时可用 |
| 新建会话 | `sessionController` | `@Remote('create') create(request)` | 会话由宿主拥有 |
| 归档会话 | `workspaceRegistry` | `archiveSession(sessionId, options?)` | 由新 lead 归档旧 lead |
| 强制停止 | `sessionController` | `@Remote('cancel') cancel({ sessionId })` | 取消活跃 turn，保留 pending inbox |
| **完全权限初始化** | `permissionPresets` | `@Remote({name:'set'}) setPreset({ sessionId, preset:'danger-full-access' })` | 已核对 `dsh-permission-presets/src/index.ts:325`，写入 `permission/preset` + `sandbox/mode` + `approval/policy` |
| **上下文压力** | `tokenMeter` | `contextPressure(session)`, `measure(session)` | 已核对 `cordis_inspect`，返回 `pressureTokens`/`projectedTokens`/`contextWindow` |
| 工具注册 | `tools` | `register(tool)`, `guard(guard)` | guard 同步拦截未绑定驱动 |
| 名册持久化 | `configEditor` | `edit(entry, change)` | 写入 `config.roster` |
| 侧边栏入口 | Client Slot | `sidebar.panellist` + `main[key=mesh]` | 参照 `dsh-client-ui-plugin-manager/src/client/index.ts` |
| 点击跳转会话 | Client `ctx.uiWorkspace` | `openSession(target: SessionTarget)` | 已核对 `dsh-client-ui-workspace/src/client/navigation.ts:47` |

### 3.3 关键约束（来自 `practices.md`）

- **会话日志是唯一真相**：不追加自定义 `type` 的 session event。名册存配置，消息走宿主 prompt，权限走 `permissionPresets` 已定义的事件，回复从现有日志读取。
- **插件不持有会话生命周期**：新建会话走 `sessionController.create`。
- **注册随 context 释放**：Host 与 Client 的注册都在 effect 内并返回清理。

---

## 4. 消息投递设计

### 4.1 投递策略（默认插话）

| 模式 | `SessionPromptRequest.mode` | 语义 |
|---|---|---|
| **`steer`（默认）** | `'steer'` | 插话发送：立即插入目标正在进行的步骤，保证即时性 |
| `queue` | `'queue'` | 排队发送：进入队列，在目标下一轮处理 |

工具参数 `delivery?: 'steer' | 'queue'`（默认 `'steer'`）；面板也可手动切换默认策略（存 `config.deliveryMode`）。

### 4.2 投递适配层 `Delivery`

```js
async function deliver(ctx, { fromSessionId, targetSessionId, text, delivery, leadId }) {
  // 1) 优先 sessionController.prompt({ requestId, sessionId, mode: delivery, content: [{ type:'text', text }] }, signal)
  // 2) 同 subagent 树降级：subagents.sendMessage(sender, targetId, content, { signal })
  // 3) live Agent 降级：agent.inject() + agent.followup()
  // 记录投递结果（accepted / rejected、via、耗时、消息文本摘要）并返回
}
```

M1 第一步实测 Host 内直调形式；实现记录中写明最终实际路径。

### 4.3 消息信封与「回复」语义

- 投递文本用可读前缀，区分普通投递与 lead 驱动：

```
[mesh from=<fromSessionId> delivery=steer]
<正文>
[/mesh]
```

lead 驱动时额外带 `lead=<leadSessionId>`。
- 插件通过 `ctx.systemPrompt.section()` 注入协议说明：识别 mesh 信封；「回复」即向来源会话发送一条新的 mesh 消息，在正文中自行引用被回复内容的语义，插件不提供专门的回复工具。
- 纯文本信封不依赖自定义 event、不破坏会话回放。

### 4.4 读取回复

`mesh_read_replies` 通过 `sessionQuery.listEvents(targetId)` 读取 `assistant/message` 事件，抽取 `text` 块，按 `seq` 返回 `{ seq, text, time }[]`，支持 `afterSeq` 与 `limit`（默认 10，上限 50），带 `truncated`。

---

## 5. 新会话供给（Provisioner）与权限保障

`Provisioner` 统一负责 lead 创建的新会话（成员或新 lead）的初始化，解决「长时间运行不掉链子」：

1. **创建**：`sessionController.create({ workspaceId?, cwd?, agentPreset? })`。
2. **完全权限**：在会话变为 live 后立刻调用 `permissionPresets.setPreset({ sessionId, preset: 'danger-full-access' })`（内部写 `sandbox/mode: danger-full-access` + `approval/policy: never`），避免任何审批弹窗阻塞。
3. **身份记忆 / 初始提示词**：向新会话投递一条 `[mesh system]` 初始提示词，包含：
   - 角色身份（成员 / lead）与所属 lead；
   - 记忆作用域归口（项目细节 → `project:<cwd>`，插件开发可复用做法 → `custom:dsh-plugin-dev`，严禁写 `global`）；
   - 交接摘要（刷新场景下由旧会话提供，或由插件从旧会话最近 N 条 assistant 回复自动摘要）；
   - mesh 协议说明（只发消息、无回复工具、默认插话）。
4. **权限检查与修复**：面板显示每个会话的权限预设；非 `danger-full-access` 的 lead 或成员显示警告徽章与「设为完全权限」按钮（用户操作，调用同一 `setPreset`）。
5. **对手动绑定的现有会话**：绑定时不强制改用户原有权限（避免篡改用户设置），但显示徽章提示；若会话出现审批阻塞迹象（长时间 pending / approval 事件），面板高亮提示一键修复。

> `permissionPresets.setPreset` 已核对为 `@Remote({ name: 'set' })`，其文档明确「writes the recorded preset, then writes each changed knob」，且只要求目标 Session 为 live；因此这是不修改任何内置插件即可实现完全权限的官方路径。

---

## 6. 上下文压力检测与会话刷新

### 6.1 压力检测

- 基于 `ctx.tokenMeter.contextPressure(session)` 读取 `pressureTokens` / `contextWindow`，计算 `ratio = pressureTokens / contextWindow`。
- 触发条件（可配置）：`ratio >= config.contextThreshold`（默认 `0.75`），或在 `session/event` 中观察到 `turn/end` reason 为 `max-tokens` / `error` 且疑似上下文溢出。
- 由 `session/event` 与 `api-session/status` 驱动更新，不轮询每条消息。
- 记录 `mesh/alerts`（通知状态机）：同一会话同一轮只提醒一次；刷新或压缩后解除。

### 6.2 lead 刷新自身（含 lead 身份转移）

**路径 A：插件提醒 → lead 自行决定 → 调用 `mesh_refresh_self`**

1. 检测到 lead 上下文压力超阈值 → 插件通过 `agent.inject()` + `agent.followup()` 向该 lead 注入一条提醒消息：
   > `[mesh alert] 当前会话上下文已达 X%，建议刷新会话（mesh_refresh_self）或压缩上下文。刷新将创建新 lead 并继承所有绑定成员。`
2. lead 调用 `mesh_refresh_self({ handoffSummary? })`（仅 lead 可调用，工具内二次校验）。
3. MeshService 执行原子刷新：
   - 调用 Provisioner 创建新会话（完全权限 + 初始提示词 + 交接摘要）；
   - 在 `config.roster` 中把 `leads[oldLeadId]` 迁移到 `leads[newLeadId]`（连同 `members`、角色元数据）；
   - 由新 lead 归档旧 lead 会话（`workspaceRegistry.archiveSession(oldLeadId)`）；
   - 记录刷新事件到投递/事件日志，面板展示「lead 已刷新：旧 → 新」。
4. 旧 lead 若在刷新瞬间仍在运行，先 `sessionController.cancel(oldLeadId)` 再归档，避免后台继续产出。

**路径 B：用户手动触发**：面板 lead 卡片提供「刷新 lead 会话」按钮，执行同一 MeshService 操作（不受 Agent guard 限制）。

### 6.3 其他会话（成员）上下文过长 → 提醒 lead 刷新成员

1. 检测到成员会话压力超阈值 → 插件向**绑定该成员的所有 lead** 注入提醒消息：
   > `[mesh alert] 成员 <id> 上下文已达 X%，建议刷新该成员会话（mesh_refresh_member）。`
2. lead 调用 `mesh_refresh_member({ sessionId, handoffSummary?, identityPrompt? })`（仅 lead → 已绑定成员）。
3. MeshService 执行：
   - 先 `sessionController.cancel(sessionId)` 停止旧成员活跃任务（保留未处理消息则先读取摘要）；
   - 调用 Provisioner 创建新会话（完全权限 + 身份记忆/初始提示词 + 交接摘要，参数 `identityPrompt` 可由 lead 显式提供，否则从旧会话最近回复与配置生成默认交接摘要）；
   - 在 `config.roster` 中把该 lead 的 `members` 里的旧 `sessionId` 替换为新 `sessionId`（其他 lead 若也绑定了旧 id，同步或按 lead 分别刷新，见 6.4）；
   - 归档旧成员会话（`workspaceRegistry.archiveSession(oldId)`）；
   - 记录刷新事件，面板展示「成员已刷新：旧 → 新」。

### 6.4 多 lead 共享成员的刷新语义

同一成员可被多个 lead 绑定。刷新某个成员时：

- 默认策略：**只替换发起刷新 lead 的绑定**；其他 lead 仍指向旧成员，避免单方面切断别人的协作。
- 可选参数 `replaceAllLeads: true`：把所有 lead 名册中的旧 id 都替换为新 id（适用于该成员已全局老化、需要统一重置）。
- 插件提醒所有绑定该成员的 lead，由用户或任一 lead 决定采用哪种策略。

### 6.5 刷新 vs 压缩的兜底

- 若用户/lead 判断当前任务不宜中断，可通过 DSH 现有压缩能力（`/compact` 或 `compaction` 服务，需 M1 实测确认激活方式）主动压缩上下文；插件不自动压缩，以免丢失任务细节。
- 提醒消息同时包含「刷新」与「压缩」两个选项，由 lead 按任务状态判断；默认推荐刷新。

---

## 7. 强制停止成员

- 工具 `mesh_stop_member({ sessionId })`：仅 lead 可调用，且 `sessionId` 必须在自己的 `members` 中；调用 `sessionController.cancel({ sessionId })` 取消活跃 turn，保留 pending inbox，以便后续插话唤醒。
- 面板在成员行也提供「强制停止」按钮（用户操作，同样校验归属）。
- guard 拒绝非 lead 与未绑定目标；工具内二次校验。

---

## 8. 工具清单（Agent 可见）

只暴露通信、读取和 lead 驱动工具；**不暴露任何 lead 设置/绑定现有会话/回复工具**。

| 工具名 | 类别 | 权限 | 参数 | 返回 |
|---|---|---|---|---|
| `mesh_list_sessions` | 通信 | 全部 | `query?`, `limit?` (默认 30) | `items: [{ sessionId, title, running, isLead, boundTo, permissionPreset, pressureRatio? }]`, `truncated` |
| `mesh_read_replies` | 通信 | 全部 | `sessionId`, `afterSeq?`, `limit?` (默认 10，上限 50) | `{ items: [{ seq, text, time }], truncated }` |
| `mesh_send_message` | 通信 | 全部 | `targetSessionId`, `content`, `delivery?: 'steer'\|'queue'` (默认 `'steer'`) | `{ accepted, targetSessionId, messageId?, via?, error? }` |
| `mesh_add_member` | 驱动 | lead | `cwd?`, `workspaceId?`, `agentPreset?`, `identityPrompt?`, `initialMessage?` | `{ sessionId, boundTo: leadSessionId, permissionPreset: 'danger-full-access' }`（新建并绑定） |
| `mesh_dispatch` | 驱动 | lead → 已绑定成员 | `targetSessionId`, `content`, `delivery?: 'steer'\|'queue'` (默认 `'steer'`) | `{ accepted, targetSessionId, messageId?, via?, error? }` |
| `mesh_stop_member` | 驱动 | lead → 已绑定成员 | `sessionId` | `{ cancelled: true, sessionId }` |
| `mesh_archive_member` | 驱动 | lead → 已绑定成员 | `sessionId` | `{ archived: true }` |
| `mesh_refresh_self` | 驱动 | lead | `handoffSummary?` | `{ oldSessionId, newSessionId, leadSessionId }` |
| `mesh_refresh_member` | 驱动 | lead → 已绑定成员 | `sessionId`, `handoffSummary?`, `identityPrompt?`, `replaceAllLeads?` | `{ oldSessionId, newSessionId }` |

所有工具通过 `ctx.tools.register` 注册，附 `output.schema` 与最小 `output.render`；`guidance` 注入 mesh 协议说明。

---

## 9. 会话界面 UI

### 9.1 左侧边栏入口与独立面板

- **入口按钮**：`ctx.slots.inject('sidebar.panellist', ...)` 注册 `id: 'mesh'`；点击 `ctx.layout.selectPanel('mesh')`。
- **独立面板**：`ctx.slots.inject('main', ...)` 注册 `name:'main', key:'mesh'`。
- **跳转会话**：点击 lead/成员行调用 `ctx.uiWorkspace.openSession(target)`；行内显示运行状态点、标题、权限预设徽章、上下文压力条。

### 9.2 用户专属操作（面板内，不提供 Agent 工具）

| 操作 | 位置 | 说明 |
|---|---|---|
| 设置/取消某个会话为 lead | 会话行菜单或「添加 lead」选择器 | 从现有会话列表选一个，写入 `config.roster.leads` |
| 手动绑定现有会话给指定 lead | lead 卡片的「绑定现有会话」 | 选择会话写入 `members`；重复绑定幂等 |
| 解绑成员 | 成员行操作 | 从该 lead 的 `members` 移除，不影响通信/读回复 |
| 强制停止成员 | 成员行操作 | 调用 `sessionController.cancel` |
| 设为完全权限 | 权限徽章旁 | 调用 `permissionPresets.setPreset(..., 'danger-full-access')` |
| 刷新 lead / 刷新成员 | lead 与成员卡片 | 执行与 `mesh_refresh_self` / `mesh_refresh_member` 相同的 MeshService 操作 |
| 切换默认投递策略 | 面板顶部设置 | `插话 (steer)` / `排队 (queue)`，写入 `config.deliveryMode` |

### 9.3 消息投递与事件记录（美观展示）

面板以时间线卡片展示：时间、来源/目标会话（可跳转）、lead 驱动标识、投递模式徽章（插话/排队）、状态（已接受/失败及原因）、内容摘要（可展开全文），以及刷新/提醒/权限修复事件。使用宿主 `--dsw-alias-*` 主题令牌，卡片带状态色条与轻 hover 高亮；支持按会话筛选与按时间倒序。

---

## 10. 配置项与持久化

```js
export const Config = {
  roster: {
    leads: { /* [leadSessionId]: { members: string[] } */ },
  },
  deliveryMode: 'steer',      // 'steer' | 'queue'，默认插话
  contextThreshold: 0.75,     // 上下文压力提醒阈值
  maxReplyLimit: 50,
  messageTimeoutMs: 15000,
  recentDeliveries: [],       // 最近投递与刷新事件，上限 200 条
}
```

- `roster`、`deliveryMode`、`contextThreshold` 通过 `configEditor.edit(ctx.fiber.entry, ...)` 持久化。
- 投递/刷新记录 MVP 阶段可存 `config.recentDeliveries`（上限 200 条）；若 M1 实测 `ctx.storage` 有可直接使用的 form，再迁移到独立存储。
- 所有状态写入不碰 profile 的其他行、不写自定义 session event。

---

## 11. 插件包结构

```
dsh-agent-mesh/
├── package.json            # @local/dsh-agent-mesh，engines.dsh: ^0.2.3-alpha.3
├── cordis.patch.yml        # insert: dsh-agent-mesh
├── index.js                # Host apply(ctx, config)
├── client.js               # Client apply(ctx)
├── src/
│   ├── host/
│   │   ├── service.js      # MeshService：名册、投递、停止、刷新、记录
│   │   ├── tools.js        # 9 个 Agent 工具 + guard
│   │   ├── provisioner.js  # 新会话完全权限 + 身份记忆/初始提示词
│   │   ├── pressure.js     # tokenMeter 压力检测与提醒状态机
│   │   ├── delivery.js     # 投递适配层
│   │   └── directory.js    # 会话发现与回复读取
│   └── client/
│       ├── MeshPanel.jsx   # 主面板：lead/成员树、用户操作、跳转、压力条
│       ├── DeliveryLog.jsx # 投递与刷新记录时间线
│       └── icons.jsx       # 侧边栏入口图标
├── locale/{en,zh}.json     # meta.title / meta.description + UI 文案
├── docs/DETAIL.md          # 插件详情页
├── docs/DESIGN.md          # 本设计稿
├── icon.svg
└── README.md
```

> 构建说明：`client.js` 按本安装版 Client module 格式输出（`window.__ModuleLoader__.load({ id, factory })`）；面板组件可用 `React.createElement` 编写免编译版本。

---

## 12. 里程碑

| 阶段 | 内容 | 退出判据 |
|---|---|---|
| **M1 · 核心闭环** | Host Remote + 9 个工具 + 侧边栏入口/面板 + 用户绑定 UI + 完全权限供给 + 投递记录 | 用户设 lead 并绑定；lead 添加成员默认完全权限、插话投递、强制停止；任意 Agent 可读回复与主动发消息；未绑定驱动被拒 |
| **M2 · 长稳运行** | 上下文压力检测与提醒、lead/成员会话刷新与身份交接、权限修复徽章 | 上下文超阈值触发提醒；lead 刷新后身份与成员转移成功；成员刷新后身份提示词与绑定关系正确 |
| **M3 · 打磨发布** | 投递/刷新记录筛选、国际化文案、icon、详情页、npm 发布 + GitHub 推送 | 安装 id 可用 |

---

## 13. 实现前待核对清单

1. `ctx.typertGateway.invoke` 或 `@Remote` 描述符在 Host 内直调的具体形式，确认 Client 面板可调用自定义 Remote 命名空间。
2. `sessionController.prompt` 在 Host 内直调是否可用（或经 `typertGateway.invoke`）。
3. `permissionPresets.setPreset` 对新创建但尚未进入模型的 live Session 是否生效；何时是调用它的最早安全时机（M1 实测）。
4. `session/event` 中有哪些可稳定观测的权限/审批阻塞信号，用于给手动绑定会话的警告徽章。
5. Client 面板免编译 `React.createElement` 实现的组件结构，以及 `ctx.remote.mesh.*` 在 Client 侧的注入声明方式。

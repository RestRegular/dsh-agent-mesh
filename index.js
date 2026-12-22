/** Host half of the Agent mesh bundle. */

import { MeshService } from './src/host/service.js'
import { registerTools } from './src/host/tools.js'

export function apply(ctx, config) {
  ctx.inject(apply.inject, (ready) => {
    const mesh = new MeshService(ready, MeshService.Config(config))
    registerTools(ready, mesh)
    mesh.start()
  })
}

apply.inject = [
  'agents', 'configEditor', 'permissionPresets', 'sessionController',
  'sessionQuery', 'sessions', 'subagents', 'systemPrompt', 'tokenMeter',
  'tools', 'typertGateway', 'workspaceRegistry',
]

apply.Config = MeshService.Config

import { describe, expect, it } from 'vitest'
import { createRuntime } from '@dsh-showcase/dsh-runtime-sim'
import { createHarnessInspector, type InspectorService } from '../src/index.ts'

describe('harness inspector plugin', () => {
  it('publishes a snapshot of the runtime it observes', async () => {
    const runtime = await createRuntime({ plugins: [createHarnessInspector()] })
    const inspector = runtime.ctx.get<InspectorService>('inspector')

    await runtime.run('Summarize the workspace.')

    const snapshot = inspector.snapshot()
    expect(snapshot.sessionEventNames).toContain('turn/start')
    expect(snapshot.sessionEventNames).toContain('tool/call')
    expect(snapshot.sessionEventNames).toContain('tool/result')
    expect(snapshot.agentStatus).toBe('idle')
    expect(snapshot.toolCalls.map((call) => call.tool)).toContain('read_file')
    await runtime.dispose()
  })

  it('unregisters itself when the plugin unloads', async () => {
    const runtime = await createRuntime({ plugins: [createHarnessInspector()] })
    expect(runtime.ctx.has('inspector')).toBe(true)
    await runtime.dispose()
    expect(runtime.ctx.has('inspector')).toBe(false)
  })
})

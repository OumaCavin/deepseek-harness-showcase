import { describe, expect, it } from 'vitest'
import { createFailingAdapter, createRuntime } from '../src/index.ts'
import { createHarnessInspector, type InspectorService } from '@dsh-showcase/dsh-plugin-inspector'

describe('turn lifecycle', () => {
  it('runs a turn that spans a tool call and a second step', async () => {
    const runtime = await createRuntime()
    const outcome = await runtime.run('Describe the workspace.')

    expect(outcome.steps).toBe(2)
    expect(outcome.toolCalls).toBe(1)
    expect(outcome.content).toContain('harness composes every capability')

    const types = runtime.log.list().map((event) => event.type)
    expect(types[0]).toBe('turn/start')
    expect(types[types.length - 1]).toBe('turn/end')
    expect(types).toContain('step/start')
    expect(types).toContain('tool/call')
    expect(types).toContain('tool/result')
    expect(types).toContain('assistant/message')
    await runtime.dispose()
  })

  it('records the failed attempt instead of model history', async () => {
    const runtime = await createRuntime({ model: createFailingAdapter('provider exploded') })
    const outcome = await runtime.run('This will fail.')
    expect(outcome.steps).toBe(1)
    expect(runtime.log.ofType('assistant/attempt')).toHaveLength(1)
    expect(runtime.log.ofType('assistant/message')).toHaveLength(0)
    await runtime.dispose()
  })

  it('derives the model history only from logged messages', async () => {
    const runtime = await createRuntime()
    await runtime.run('Describe the workspace.')
    const roles = runtime.log.deriveMessages().map((message) => message.role)
    expect(roles[0]).toBe('system')
    expect(roles).toContain('user')
    expect(roles).toContain('assistant')
    expect(roles).toContain('tool')
    await runtime.dispose()
  })

  it('rejects a step when a pre-step listener refuses it', async () => {
    const runtime = await createRuntime()
    runtime.ctx.on('agent/pre-step', () => ({ reject: true }))
    const outcome = await runtime.run('Never admitted.')
    expect(outcome.steps).toBe(0)
    expect(runtime.log.ofType('step/start')).toHaveLength(0)
    await runtime.dispose()
  })
})

describe('tool execution pipeline', () => {
  it('denies a call when the approval seam refuses it', async () => {
    const runtime = await createRuntime({ approval: 'deny' })
    const outcome = await runtime.run('Read the file.')
    expect(outcome.toolCalls).toBe(1)
    const results = runtime.log.ofType('tool/result')
    expect(results).toHaveLength(1)
    expect(results[0].data.isError).toBe(true)
    await runtime.dispose()
  })

  it('lets a pre-execute listener veto the tool body', async () => {
    const runtime = await createRuntime()
    let executed = false
    runtime.ctx.on('tools/pre-execute', () => 'deny')
    runtime.ctx.on('tools/execute', async (_call: unknown, next: () => Promise<unknown>) => {
      executed = true
      return next()
    })
    await runtime.run('Read the file.')
    expect(executed).toBe(false)
    await runtime.dispose()
  })

  it('publishes the tool result to live listeners', async () => {
    const runtime = await createRuntime({ plugins: [createHarnessInspector()] })
    const inspector = runtime.ctx.get<InspectorService>('inspector')
    await runtime.run('Read the file.')
    const snapshot = inspector.snapshot()
    expect(snapshot.toolCalls).toHaveLength(1)
    expect(snapshot.toolCalls[0].tool).toBe('read_file')
    expect(snapshot.toolCalls[0].isError).toBe(false)
    await runtime.dispose()
  })
})

describe('plugin tree', () => {
  it('reports the contributions of every plugin in the runtime', async () => {
    const runtime = await createRuntime({ plugins: [createHarnessInspector()] })
    const names = runtime.contributions.map((contribution) => contribution.name)
    expect(names).toContain('dsh-session')
    expect(names).toContain('dsh-tools')
    expect(names).toContain('harness-inspector')
    await runtime.dispose()
  })
})

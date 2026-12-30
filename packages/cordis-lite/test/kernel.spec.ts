import { describe, expect, it } from 'vitest'
import { Context, Service } from '../src/index.ts'

describe('service registry', () => {
  it('registers and reads a service by name', () => {
    const ctx = Context.create()
    ctx.provide('answer', 42)
    expect(ctx.get<number>('answer')).toBe(42)
    expect(ctx.has('answer')).toBe(true)
  })

  it('throws for an unknown service', () => {
    const ctx = Context.create()
    expect(() => ctx.get('missing')).toThrow(/not registered/)
  })

  it('keeps a service reachable from a child context', () => {
    const ctx = Context.create()
    ctx.provide('llm', 'adapter')
    const child = ctx.extend({})
    expect(child.get('llm')).toBe('adapter')
  })
})

describe('reversible effects', () => {
  it('unwinds disposers in reverse registration order', async () => {
    const ctx = Context.create()
    const order: string[] = []
    ctx.effect(() => () => order.push('first'), 'first')
    ctx.effect(() => () => order.push('second'), 'second')
    ctx.effect(() => () => order.push('third'), 'third')
    await ctx.dispose()
    expect(order).toEqual(['third', 'second', 'first'])
  })

  it('removes a service when the owning plugin unloads', async () => {
    const ctx = Context.create()
    const fiber = ctx.plugin((child) => {
      child.provide('temp', 'value')
    })
    await fiber.ready
    expect(ctx.has('temp')).toBe(true)
    await fiber.dispose()
    expect(ctx.has('temp')).toBe(false)
  })

  it('accepts an iterable of disposers', async () => {
    const ctx = Context.create()
    const order: string[] = []
    ctx.effect(() => [() => order.push('a'), () => order.push('b')] as const)
    await ctx.dispose()
    expect(order).toEqual(['b', 'a'])
  })
})

describe('event dispatch modes', () => {
  it('runs emit listeners synchronously and never passes the event name', () => {
    const ctx = Context.create()
    const seen: unknown[] = []
    ctx.on('agent/status', (value: unknown) => seen.push(value))
    ctx.emit('agent/status', 'running')
    expect(seen).toEqual(['running'])
  })

  it('aggregates synchronous failures after every listener ran', () => {
    const ctx = Context.create()
    const seen: string[] = []
    ctx.on('agent/status', () => {
      throw new Error('boom')
    })
    ctx.on('agent/status', () => {
      seen.push('second')
    })
    expect(() => ctx.emit('agent/status')).toThrow(AggregateError)
    expect(seen).toEqual(['second'])
  })

  it('awaits every listener in parallel mode', async () => {
    const ctx = Context.create()
    const order: string[] = []
    ctx.on('tools/execute', async () => {
      await new Promise((resolve) => setTimeout(resolve, 20))
      order.push('slow')
    })
    ctx.on('tools/execute', () => {
      order.push('fast')
    })
    await ctx.parallel('tools/execute')
    expect(order).toEqual(['fast', 'slow'])
  })

  it('stops a serial dispatch at the first bail value', async () => {
    const ctx = Context.create()
    const order: string[] = []
    ctx.on('agent/turn-stopping', () => {
      order.push('first')
      return 'stop'
    })
    ctx.on('agent/turn-stopping', () => {
      order.push('second')
      return 'ignored'
    })
    const result = await ctx.serial('agent/turn-stopping')
    expect(order).toEqual(['first'])
    expect(result).toBe('stop')
  })

  it('composes waterfall listeners outermost first', async () => {
    const ctx = Context.create()
    const order: string[] = []
    ctx.on('tools/pre-execute', async (_call: unknown, next: () => Promise<unknown>) => {
      order.push('outer')
      const value = await next()
      order.push('outer-done')
      return value
    })
    ctx.on('tools/pre-execute', async (_call: unknown, next: () => Promise<unknown>) => {
      order.push('inner')
      const value = await next()
      order.push('inner-done')
      return value
    })
    await ctx.waterfall('tools/pre-execute', { tool: 'bash' }, async () => {
      order.push('body')
      return 'executed'
    })
    expect(order).toEqual(['outer', 'inner', 'body', 'inner-done', 'outer-done'])
  })

  it('lets a waterfall listener veto the rest of the chain', () => {
    const ctx = Context.create()
    const order: string[] = []
    ctx.on('tools/pre-execute', () => {
      order.push('deny')
      return 'denied'
    })
    ctx.on('tools/pre-execute', (_call: unknown, next: () => unknown) => {
      order.push('never')
      return next()
    })
    const result = ctx.waterfall('tools/pre-execute', {}, () => {
      order.push('body')
      return 'executed'
    })
    expect(order).toEqual(['deny'])
    expect(result).toBe('denied')
  })

  it('removes listeners when the owning plugin unloads', async () => {
    const ctx = Context.create()
    const seen: string[] = []
    const fiber = ctx.plugin((child) => {
      child.on('session/event', () => seen.push('observed'))
    })
    await fiber.ready
    ctx.emit('session/event')
    await fiber.dispose()
    ctx.emit('session/event')
    expect(seen).toEqual(['observed'])
  })
})

describe('plugin lifecycle', () => {
  it('waits for declared dependencies before activating', async () => {
    const ctx = Context.create()
    const order: string[] = []
    const fiber = ctx.plugin(
      Object.assign(() => {
        order.push('activated')
      }, { inject: ['tools'] }),
    )
    expect(fiber.state).toBe('pending')
    await Promise.resolve()
    expect(order).toEqual([])
    ctx.provide('tools', 'registry')
    await fiber.ready
    expect(order).toEqual(['activated'])
  })

  it('accepts a class plugin that extends Service', async () => {
    class Tools extends Service {
      constructor(ctx: Context) {
        super(ctx, 'tools')
      }
      list() {
        return ['bash']
      }
    }
    const ctx = Context.create()
    const fiber = ctx.plugin(Tools)
    await fiber.ready
    expect(ctx.get<Tools>('tools').list()).toEqual(['bash'])
  })

  it('reports the plugin name on the fiber', async () => {
    const ctx = Context.create()
    const fiber = ctx.plugin({ name: 'inspector', apply: () => {} })
    await fiber.ready
    expect(fiber.name).toBe('inspector')
    expect(fiber.state).toBe('active')
  })
})

describe('scope isolation', () => {
  it('shadows a service inside an isolated scope', () => {
    const ctx = Context.create()
    ctx.provide('shell', 'local')
    const scoped = ctx.isolate('shell')
    scoped.provide('shell', 'sandbox')
    expect(scoped.get('shell')).toBe('sandbox')
    expect(ctx.get('shell')).toBe('local')
  })
})

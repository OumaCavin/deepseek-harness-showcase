/**
 * The event bus of a context.
 *
 * The dispatch modes are the public contract of every harness event, so the
 * kernel keeps them exactly aligned with the framework DeepSeek Harness uses.
 */

import { isBailed, type Disposable, type DispatchMode } from './types.ts'
import type { Context } from './context.ts'

/** Registration options for an event listener. */
export interface EventOptions {
  /** Run the listener before listeners registered earlier. */
  prepend?: boolean
  /** Receive the event even when the dispatching context is filtered out. */
  global?: boolean
}

interface Hook {
  callback: (...args: any[]) => any
  removed: boolean
}

/**
 * The event bus of a context.
 *
 * The dispatch modes are the public contract of every harness event, so the
 * kernel keeps them exactly aligned with the framework DeepSeek Harness uses.
 */
export class EventsService {
  private readonly hooks = new Map<string | symbol, Hook[]>()

  constructor(private readonly ctx: Context) {}

  /**
   * Register a listener owned by the current fiber.
   *
   * The listener disappears when the owning plugin unloads, because
   * registration is implemented as a reversible effect.
   *
   * @param name - The event name.
   * @param callback - The listener.
   * @param options - Registration options.
   * @returns A disposer that removes the listener.
   */
  on(name: string | symbol, callback: (...args: any[]) => any, options: EventOptions = {}): Disposable {
    return this.ctx.effect(() => this.register(name, callback, options), 'ctx.on(' + String(name) + ')')
  }

  /**
   * Register a listener and return the disposer that removes it.
   *
   * The registration itself is not owned by the event bus, so the calling
   * context decides which fiber unwinds it.
   *
   * @param name - The event name.
   * @param callback - The listener.
   * @param options - Registration options.
   * @returns A disposer that removes the listener.
   */
  register(name: string | symbol, callback: (...args: any[]) => any, options: EventOptions = {}): Disposable {
    const list = this.hooks.get(name) ?? []
    const hook: Hook = { callback, removed: false }
    if (options.prepend) list.unshift(hook)
    else list.push(hook)
    this.hooks.set(name, list)
    return () => {
      hook.removed = true
      const current = this.hooks.get(name)
      if (!current) return
      const index = current.indexOf(hook)
      if (index >= 0) current.splice(index, 1)
      if (!current.length) this.hooks.delete(name)
    }
  }

  /**
   * Register a listener that runs at most once.
   *
   * @param name - The event name.
   * @param callback - The listener.
   * @param options - Registration options.
   * @returns A disposer that removes the listener.
   */
  once(name: string | symbol, callback: (...args: any[]) => any, options: EventOptions = {}): Disposable {
    const dispose = this.on(name, (...args: any[]) => {
      dispose()
      return callback(...args)
    }, options)
    return dispose
  }

  /**
   * Run every listener synchronously without awaiting the results.
   *
   * A listener that throws does not stop the remaining listeners. The errors
   * are collected and re-thrown as one aggregate error once the pass is over.
   *
   * @param args - The event name followed by the listener arguments.
   */
  emit(...args: any[]): void {
    const { hooks, name, payload } = this.resolve('emit', args)
    const errors: any[] = []
    for (const hook of hooks) {
      if (hook.removed) continue
      try {
        const result = hook.callback(...payload)
        if (result && typeof (result as any).then === 'function') {
          Promise.resolve(result).catch((error) => this.ctx.logger.error(error))
        }
      } catch (error) {
        errors.push(error)
      }
    }
    this.aggregate(name, errors)
  }

  /**
   * Run every listener concurrently and wait for all of them.
   *
   * @param args - The event name followed by the listener arguments.
   */
  async parallel(...args: any[]): Promise<void> {
    const { hooks, name, payload } = this.resolve('parallel', args)
    const results = await Promise.allSettled(hooks.map(async (hook) => {
      if (hook.removed) return
      return hook.callback(...payload)
    }))
    const errors = results
      .filter((result): result is PromiseRejectedResult => result.status === 'rejected')
      .map((result) => result.reason)
    this.aggregate(name, errors)
  }

  /**
   * Run listeners in order, awaiting each, until one returns a bail value.
   *
   * @param args - The event name followed by the listener arguments.
   * @returns The first bail value, when a listener produced one.
   */
  async serial(...args: any[]): Promise<any> {
    const { hooks, payload } = this.resolve('serial', args)
    for (const hook of hooks) {
      if (hook.removed) continue
      const result = await hook.callback(...payload)
      if (isBailed(result)) return result
    }
    return undefined
  }

  /**
   * Run listeners synchronously until one returns a bail value.
   *
   * @param args - The event name followed by the listener arguments.
   * @returns The first bail value, when a listener produced one.
   */
  bail(...args: any[]): any {
    const { hooks, payload } = this.resolve('bail', args)
    for (const hook of hooks) {
      if (hook.removed) continue
      const result = hook.callback(...payload)
      if (isBailed(result)) return result
    }
    return undefined
  }

  /**
   * Compose listeners around a final 'next' callback.
   *
   * The last argument is the innermost 'next'. Listeners run outermost first.
   * A listener that returns without calling 'next' short-circuits the rest of
   * the chain, which is how policy plugins veto work.
   *
   * @param args - The event name, the listener arguments, then 'next'.
   * @returns The value returned by the outermost listener.
   */
  waterfall(...args: any[]): any {
    const { hooks, payload } = this.resolve('waterfall', args)
    const inner = payload.pop()
    let index = 0
    const dispatch = (): any => {
      while (hooks[index]?.removed) index++
      const hook = hooks[index++]
      if (!hook) return inner()
      let called = false
      const next = () => {
        if (called) throw new Error('next() was called more than once')
        called = true
        return dispatch()
      }
      return hook.callback(...payload, next)
    }
    return dispatch()
  }

  /** Count the listeners registered for an event. */
  count(name: string | symbol): number {
    return this.hooks.get(name)?.length ?? 0
  }

  /**
   * Split a dispatch call into the event name, the listener payload and the
   * matching hooks. The event name is consumed and never reaches a listener.
   */
  private resolve(mode: DispatchMode, args: any[]) {
    const name = args.shift() as string | symbol
    const hooks = (this.hooks.get(name) ?? []).slice()
    return { mode, name, hooks, payload: args }
  }

  /** Rethrow collected listener failures as one aggregate error. */
  private aggregate(name: string | symbol, errors: any[]) {
    if (!errors.length) return
    throw new AggregateError(errors, 'one or more listeners of event ' + String(name) + ' failed')
  }
}

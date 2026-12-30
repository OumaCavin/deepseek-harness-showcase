/**
 * The kernel: contexts, services, plugins and reversible effects.
 *
 * A context is a repository of services. Plugins add services, register
 * listeners and install effects; every one of those registrations is reversible,
 * so unloading a plugin restores the context to the state it had before.
 */

import { EventsService } from './events.ts'
import { LoggerService } from './logger.ts'
import type { Disposable, Effect } from './types.ts'

/** Dependency declaration of a plugin. */
export type Inject = string[] | Record<string, unknown>

/** Object plugin shape. */
export interface PluginObject {
  apply(ctx: Context, config?: unknown): unknown
  inject?: Inject
  name?: string
}

/** Every supported plugin shape. */
export type Plugin =
  | ((ctx: Context, config?: any) => unknown)
  | (new (ctx: Context, config?: any) => unknown)
  | PluginObject

/** Lifecycle states of a plugin fiber. */
export type FiberState = 'pending' | 'active' | 'unloading' | 'disposed' | 'failed'

interface PendingPlugin {
  fiber: Fiber
  plugin: Plugin
  config: unknown
  required: string[]
}

/**
 * A running plugin instance.
 *
 * The fiber owns every registration made while the plugin was active. Disposing
 * the fiber unwinds those registrations in reverse order.
 */
export class Fiber {
  /** The plugin name, used in diagnostics. */
  readonly name: string
  /** The current lifecycle state. */
  state: FiberState = 'pending'
  /** Labels of the reversible effects owned by this fiber. */
  readonly effectLabels: string[] = []

  private disposers: Disposable[] = []
  private settle?: () => void
  private reject?: (error: unknown) => void
  private readonly promise: Promise<Fiber>

  constructor(name: string) {
    this.name = name
    this.promise = new Promise<Fiber>((resolve, reject) => {
      this.settle = () => resolve(this)
      this.reject = reject
    })
  }

  /** Resolves once the plugin finished activating. */
  get ready(): Promise<Fiber> {
    return this.promise
  }

  /** Mark the fiber as active and resolve its activation promise. */
  activate(): void {
    if (this.state !== 'pending') return
    this.state = 'active'
    this.settle?.()
  }

  /** Mark the fiber as failed and reject its activation promise. */
  fail(error: unknown): void {
    this.state = 'failed'
    this.reject?.(error)
  }

  /** Add a disposer owned by this fiber. */
  add(disposer: Disposable, label?: string): Disposable {
    this.disposers.push(disposer)
    if (label) this.effectLabels.push(label)
    let called = false
    return () => {
      if (called) return
      called = true
      const index = this.disposers.indexOf(disposer)
      if (index >= 0) this.disposers.splice(index, 1)
      disposer()
    }
  }

  /**
   * Unwind every registration owned by this fiber.
   *
   * @returns A promise that settles once every disposer has run.
   */
  async dispose(): Promise<void> {
    if (this.state === 'disposed') return
    this.state = 'unloading'
    const pending = this.disposers.splice(0).reverse()
    for (const disposer of pending) {
      const result = disposer()
      if (result && typeof (result as any).then === 'function') await result
    }
    this.state = 'disposed'
  }
}

/**
 * A dependency container.
 *
 * The root context owns the shared service store. Child contexts add scope,
 * isolation and intercept metadata without mutating their parent.
 */
export class Context {
  /** The event bus of this context. */
  readonly events: EventsService
  /** The logger of this context. */
  readonly logger: LoggerService

  private readonly store: Map<string, unknown>
  private readonly scopes: Map<symbol, Map<string, unknown>>
  private readonly isolated: Map<string, symbol>
  private readonly intercepts: Map<string, unknown>
  private readonly parent: Context | null
  private readonly stack: Fiber[]
  private readonly owned: Fiber[] = []
  private readonly pending: PendingPlugin[] = []
  private readonly rootFiber = new Fiber('root')

  constructor(parent: Context | null = null) {
    this.parent = parent
    this.store = parent?.store ?? new Map<string, unknown>()
    this.scopes = parent?.scopes ?? new Map<symbol, Map<string, unknown>>()
    this.isolated = new Map(parent?.isolated ?? [])
    this.intercepts = new Map(parent?.intercepts ?? [])
    this.stack = parent ? [] : [this.rootFiber]
    this.events = parent?.events ?? new EventsService(this)
    this.logger = new LoggerService()
  }

  /** Create the root context of an application. */
  static create(): Context {
    return new Context(null)
  }

  /** The root context of the tree this context belongs to. */
  get root(): Context {
    return this.parent?.root ?? this
  }

  /**
   * Register a service under a stable name.
   *
   * The registration is reversible: it disappears when the owning plugin
   * unloads.
   *
   * @param name - The service name, for example 'tools'.
   * @param value - The service implementation.
   * @returns A disposer that removes the registration.
   */
  provide<T>(name: string, value: T): Disposable {
    const isolation = this.findIsolation(name)
    if (isolation) {
      const scope = isolation.scopes.get(isolation.label) ?? new Map<string, unknown>()
      isolation.scopes.set(isolation.label, scope)
      scope.set(name, value)
      return this.effect(() => () => {
        if (scope.get(name) === value) scope.delete(name)
      }, 'ctx.provide(' + name + ')')
    }
    this.store.set(name, value)
    this.checkPending()
    return this.effect(() => () => {
      if (this.store.get(name) === value) this.store.delete(name)
    }, 'ctx.provide(' + name + ')')
  }

  /**
   * Read a service by name.
   *
   * @param name - The service name.
   * @returns The registered implementation.
   * @throws When no service is registered under that name.
   */
  get<T>(name: string): T {
    const isolation = this.findIsolation(name)
    if (isolation) {
      const scope = isolation.scopes.get(isolation.label)
      if (scope?.has(name)) return scope.get(name) as T
      throw new Error('service "' + name + '" is not available in this scope')
    }
    if (this.store.has(name)) return this.store.get(name) as T
    if (this.parent) return this.parent.get<T>(name)
    throw new Error('service "' + name + '" is not registered')
  }

  /** Report whether a service is currently registered. */
  has(name: string): boolean {
    try {
      this.get(name)
      return true
    } catch {
      return false
    }
  }

  /**
   * Register a reversible effect.
   *
   * The body may return a disposer, an iterable of disposers, a promise of a
   * disposer, or an async iterable of disposers. Everything it produces is
   * unwound when the effect is disposed or when the owning plugin unloads.
   *
   * @param body - The effect body.
   * @param label - A diagnostic label.
   * @returns A disposer that unwinds the effect.
   */
  effect(body: () => Effect, label = 'anonymous'): Disposable {
    const owner = this.currentFiber()
    const collected: Disposable[] = []
    const register = (disposer: Disposable) => {
      collected.push(disposer)
      owner.add(disposer, label)
    }
    let result: Effect
    try {
      result = body()
    } catch (error) {
      owner.fail(error)
      throw error
    }
    if (typeof result === 'function') {
      register(result as Disposable)
    } else if (result && typeof (result as any).then === 'function') {
      void Promise.resolve(result as Promise<Disposable>).then((disposer) => register(disposer))
    } else if (result && typeof (result as any)[Symbol.asyncIterator] === 'function') {
      void (async () => {
        for await (const disposer of result as AsyncIterable<Disposable>) register(disposer)
      })()
    } else if (result && typeof (result as any)[Symbol.iterator] === 'function') {
      for (const disposer of result as Iterable<Disposable>) register(disposer)
    } else {
      throw new TypeError('ctx.effect() expects a disposer, an iterable, or a promise of one')
    }
    let disposed = false
    return () => {
      if (disposed) return
      disposed = true
      for (const disposer of collected.splice(0).reverse()) disposer()
    }
  }

  /**
   * Register an event listener owned by the current plugin.
   *
   * @param name - The event name.
   * @param listener - The listener.
   * @param options - Registration options.
   * @returns A disposer that removes the listener.
   */
  on(name: string | symbol, listener: (...args: any[]) => any, options?: { prepend?: boolean; global?: boolean }): Disposable {
    return this.effect(() => this.events.register(name, listener, options), 'ctx.on(' + String(name) + ')')
  }

  /** Run every listener synchronously without awaiting them. */
  emit(...args: any[]): void {
    this.events.emit(...args)
  }

  /** Run every listener concurrently and wait for all of them. */
  parallel(...args: any[]): Promise<void> {
    return this.events.parallel(...args)
  }

  /** Run listeners in order until one returns a bail value. */
  serial(...args: any[]): Promise<any> {
    return this.events.serial(...args)
  }

  /** Run listeners synchronously until one returns a bail value. */
  bail(...args: any[]): any {
    return this.events.bail(...args)
  }

  /** Compose listeners around a final next callback. */
  waterfall(...args: any[]): any {
    return this.events.waterfall(...args)
  }

  /**
   * Mount a plugin.
   *
   * The plugin activates as soon as every service it declares through
   * 'inject' is registered. Unloading it reverses every registration it made.
   *
   * @param plugin - A function, class or object plugin.
   * @param config - The plugin configuration.
   * @returns The plugin fiber.
   */
  plugin<P extends Plugin>(plugin: P, config?: unknown): Fiber {
    const name = this.pluginName(plugin)
    const fiber = new Fiber(name)
    const required = this.requiredServices(plugin)
    const record: PendingPlugin = { fiber, plugin, config, required }
    this.pending.push(record)
    this.owned.push(fiber)
    this.checkPending()
    return fiber
  }

  /**
   * Run a callback once the requested services are available.
   *
   * @param deps - The services to wait for.
   * @param callback - The plugin body.
   * @returns The plugin fiber.
   */
  inject(deps: Inject, callback: (ctx: Context, config?: unknown) => unknown): Fiber {
    const plugin: PluginObject = {
      inject: deps,
      apply: (ctx, config) => callback(ctx, config),
    }
    return this.plugin(plugin)
  }

  /**
   * Create a child context with extra metadata.
   *
   * @param meta - Values to expose on the child context.
   * @returns The child context.
   */
  extend(meta: Record<string, unknown> = {}): Context {
    const child = new Context(this)
    Object.assign(child, meta)
    return child
  }

  /**
   * Create a child context with an independent scope for one service.
   *
   * Inside the returned context, reads and writes of that service resolve
   * against the new scope instead of the shared store.
   *
   * @param name - The service name to isolate.
   * @param label - The scope label; a fresh one is created by default.
   * @returns The child context.
   */
  isolate(name: string, label: symbol = Symbol(name)): Context {
    const child = new Context(this)
    child.isolated.set(name, label)
    return child
  }

  /**
   * Attach intercept metadata to a service for plugins below this context.
   *
   * @param name - The service name.
   * @param metadata - The metadata to merge.
   * @returns The child context.
   */
  intercept(name: string, metadata: unknown): Context {
    const child = new Context(this)
    child.intercepts.set(name, metadata)
    return child
  }

  /** Read the intercept metadata registered for a service. */
  getIntercept<T = unknown>(name: string): T | undefined {
    if (this.intercepts.has(name)) return this.intercepts.get(name) as T
    return this.parent?.getIntercept<T>(name)
  }

  /** Unload every plugin mounted below this context. */
  async dispose(): Promise<void> {
    const fibers = this.owned.splice(0).reverse()
    for (const fiber of fibers) await fiber.dispose()
    await this.rootFiber.dispose()
  }

  /** The fiber that owns registrations made right now. */
  private currentFiber(): Fiber {
    return this.stack.length ? this.stack[this.stack.length - 1] : this.rootFiber
  }

  /** Find the isolation that applies to a service name, if any. */
  private findIsolation(name: string): { label: symbol; scopes: Map<symbol, Map<string, unknown>> } | null {
    if (this.isolated.has(name)) return { label: this.isolated.get(name)!, scopes: this.scopes }
    return this.parent?.findIsolation(name) ?? null
  }

  /** Read the declared service dependencies of a plugin. */
  private requiredServices(plugin: Plugin): string[] {
    const declaration = (plugin as PluginObject).inject
    if (!declaration) return []
    if (Array.isArray(declaration)) return declaration
    return Object.keys(declaration)
  }

  /** Read the display name of a plugin. */
  private pluginName(plugin: Plugin): string {
    const named = plugin as PluginObject
    if (named.name) return named.name
    if (typeof plugin === 'function') return plugin.name || 'anonymous-plugin'
    return 'anonymous-plugin'
  }

  /** Report whether a plugin shape is a class rather than a function. */
  private isClass(plugin: Plugin): boolean {
    if (typeof plugin !== 'function') return false
    const prototype = (plugin as any).prototype
    if (!prototype) return false
    const members = Object.getOwnPropertyNames(prototype).filter((name) => name !== 'constructor')
    return members.length > 0
  }

  /** Activate every pending plugin whose dependencies are satisfied. */
  private checkPending(): void {
    for (const record of this.pending.slice()) {
      if (record.fiber.state !== 'pending') continue
      if (!record.required.every((name) => this.has(name))) continue
      this.pending.splice(this.pending.indexOf(record), 1)
      this.activate(record)
    }
  }

  /** Run a plugin body inside its own fiber. */
  private activate(record: PendingPlugin): void {
    const { fiber, plugin, config } = record
    const child = new Context(this)
    child.stack.push(fiber)
    try {
      let result: unknown
      if (this.isClass(plugin)) {
        result = new (plugin as new (ctx: Context, config?: unknown) => unknown)(child, config)
      } else if (typeof plugin !== 'function' && typeof (plugin as any).apply === 'function') {
        result = (plugin as PluginObject).apply(child, config)
      } else {
        result = (plugin as (ctx: Context, config?: unknown) => unknown)(child, config)
      }
      if (result && typeof (result as any).then === 'function') {
        void Promise.resolve(result).then((value) => {
          this.adoptResult(fiber, value)
          fiber.activate()
        }, (error) => fiber.fail(error))
        return
      }
      this.adoptResult(fiber, result)
      fiber.activate()
    } catch (error) {
      fiber.fail(error)
    }
  }

  /** Treat a plugin return value as an effect owned by the fiber. */
  private adoptResult(fiber: Fiber, result: unknown): void {
    if (!result) return
    if (typeof result === 'function') {
      fiber.add(result as Disposable)
      return
    }
    if (typeof (result as any)[Symbol.asyncIterator] === 'function') {
      void (async () => {
        for await (const disposer of result as AsyncIterable<Disposable>) fiber.add(disposer)
      })()
      return
    }
    if (typeof (result as any)[Symbol.iterator] === 'function') {
      for (const disposer of result as Iterable<Disposable>) fiber.add(disposer)
    }
  }
}

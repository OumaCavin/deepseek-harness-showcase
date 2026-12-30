/**
 * Base class for services that expose a named API on the context.
 *
 * A service claims a stable name such as 'tools' or 'llm'. Other plugins then
 * find the capability by name instead of importing a concrete implementation.
 */

import type { Context } from './context.ts'

/**
 * Base class for a context service.
 *
 * @typeParam T - The intercept metadata type of the service.
 */
export abstract class Service<T = never> {
  /** The default service name, overridden by subclasses. */
  static readonly provide?: string

  /** The name this instance is registered under. */
  name!: string

  /** The context this service belongs to. */
  ctx!: Context

  /**
   * Register the service under a stable name.
   *
   * @param ctx - The context to register in.
   * @param name - The service name.
   */
  constructor(ctx: Context, name: string) {
    this.ctx = ctx
    this.name = name ?? (this.constructor as typeof Service).provide ?? 'anonymous-service'
    ctx.provide(this.name, this)
  }
}

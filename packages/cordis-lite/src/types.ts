/**
 * Core value types shared by the kernel.
 *
 * The shapes mirror the Cordis contract that DeepSeek Harness depends on, so
 * code written against this package reads like code written against the real
 * framework.
 */

/** A teardown callback. Calling it twice must be harmless. */
export type Disposable<T = any> = () => T

/** Effect body shapes accepted by 'ctx.effect()'. */
export type SyncEffect<T = any> = Disposable<T> | Iterable<Disposable<T>, void, void>

/** Asynchronous effect body shapes accepted by 'ctx.effect()'. */
export type AsyncEffect<T = any> = Promise<Disposable<T>> | AsyncIterable<Disposable<T>, void, void>

/** Every accepted effect body shape. */
export type Effect<T = any> = SyncEffect<T> | AsyncEffect<T>

/**
 * Event dispatch strategy.
 *
 * - 'emit' runs listeners synchronously without awaiting them.
 * - 'parallel' awaits every listener together.
 * - 'serial' awaits listeners in registration order until one bails.
 * - 'bail' stops at the first synchronous bail value.
 * - 'waterfall' composes listeners around a final 'next' callback.
 */
export type DispatchMode = 'emit' | 'parallel' | 'serial' | 'bail' | 'waterfall'

/**
 * Decide whether a listener result should stop a bail-style dispatch.
 *
 * @param value - The value returned by a listener.
 * @returns 'true' unless the value is 'null', 'false', or 'undefined'.
 */
export function isBailed(value: unknown): boolean {
  return value !== null && value !== false && value !== undefined
}

/** A plain record with unknown values. */
export interface Dict {
  [key: string]: unknown
}

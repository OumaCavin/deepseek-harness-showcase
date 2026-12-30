/**
 * A compact Cordis-style kernel.
 *
 * The package exists to make one idea demonstrable: a runtime is a tree of
 * plugins, and every registration a plugin makes can be unwound. DeepSeek
 * Harness builds the same idea on the full Cordis framework.
 */

export { Context, Fiber } from './context.ts'
export type { FiberState, Inject, Plugin, PluginObject } from './context.ts'
export { EventsService } from './events.ts'
export type { EventOptions } from './events.ts'
export { LoggerService, LogSink } from './logger.ts'
export type { Logger } from './logger.ts'
export { Service } from './service.ts'
export { isBailed } from './types.ts'
export type { Disposable, DispatchMode, Dict, Effect, SyncEffect, AsyncEffect } from './types.ts'

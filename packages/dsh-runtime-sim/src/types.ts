/**
 * Shared vocabulary of the runtime model.
 */

/**
 * The three event domains of the harness.
 *
 * - 'session' events are durable facts appended to the session log.
 * - 'agent' events carry live coordination about work in flight.
 * - 'capability' events attach policy to a seam without importing the loop.
 */
export type EventDomain = 'session' | 'agent' | 'capability'

/** Event dispatch strategy. */
export type DispatchMode = 'emit' | 'parallel' | 'serial' | 'bail' | 'waterfall'

/** A durable session event. */
export interface SessionEvent {
  /** The event name, for example 'turn/start'. */
  type: string
  /** The monotonic position of the event inside the log. */
  at: number
  /** The event payload. */
  data: Record<string, unknown>
}

/** One line of the runtime trace. */
export interface TraceEntry {
  /** The event name. */
  name: string
  /** The domain the event belongs to. */
  domain: EventDomain
  /** The dispatch mode of the event. */
  mode: DispatchMode
  /** Whether the event is durable and therefore replayable. */
  durable: boolean
  /** A short human readable summary. */
  detail: string
  /** The structured payload, when the event carries one. */
  payload?: Record<string, unknown>
}

/** The outcome of one turn. */
export interface TurnOutcome {
  /** The assistant text of the final step. */
  content: string
  /** The number of steps the turn consumed. */
  steps: number
  /** The number of tool calls the turn executed. */
  toolCalls: number
  /** Whether the turn was stopped by a terminal policy. */
  stopped: boolean
}

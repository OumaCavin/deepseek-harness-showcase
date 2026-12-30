/**
 * The append-only session log.
 *
 * The log is the source of the context the model sees. Every model request has
 * to be reconstructable from it, so a new model-visible input must become a
 * session event first.
 */

import type { ModelMessage, ToolCall } from './model-adapter.ts'
import type { SessionEvent } from './types.ts'

/**
 * An append-only log of durable session events.
 *
 * Events are never edited or removed. Derived views are computed from the log
 * on demand, which is what makes forks, resumes and transcripts consistent.
 */
export class SessionLog {
  private readonly events: SessionEvent[] = []
  private clock = 0

  /**
   * Append a durable event.
   *
   * @param type - The event name.
   * @param data - The event payload.
   * @returns The stored event.
   */
  append(type: string, data: Record<string, unknown> = {}): SessionEvent {
    const event: SessionEvent = { type, at: this.clock++, data }
    this.events.push(event)
    return event
  }

  /** Every event in the log, in append order. */
  list(): readonly SessionEvent[] {
    return this.events
  }

  /** The events of one type. */
  ofType(type: string): SessionEvent[] {
    return this.events.filter((event) => event.type === type)
  }

  /** The number of durable events. */
  get size(): number {
    return this.events.length
  }

  /**
   * Project the model-visible history from the log.
   *
   * A message only becomes model history when it is logged. Attempts that
   * failed, were retried or were cancelled stay out of the derived history.
   *
   * @returns The derived message list.
   */
  deriveMessages(): ModelMessage[] {
    const messages: ModelMessage[] = []
    for (const event of this.events) {
      switch (event.type) {
        case 'system/message':
          messages.push({ role: 'system', content: String(event.data.content ?? '') })
          break
        case 'user/message':
          messages.push({ role: 'user', content: String(event.data.content ?? '') })
          break
        case 'assistant/message':
          messages.push({
            role: 'assistant',
            content: String(event.data.content ?? ''),
            toolCalls: (event.data.toolCalls as ToolCall[] | undefined) ?? [],
          })
          break
        case 'tool/result':
          messages.push({
            role: 'tool',
            content: String(event.data.content ?? ''),
            toolCallId: String(event.data.toolCallId ?? ''),
          })
          break
        default:
          break
      }
    }
    return messages
  }

  /**
   * Render the log as newline-delimited JSON.
   *
   * @returns The JSONL representation of the log.
   */
  toJSONL(): string {
    return this.events.map((event) => JSON.stringify(event)).join('\n') + (this.events.length ? '\n' : '')
  }
}

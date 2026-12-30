/**
 * The core services of the runtime.
 *
 * Each service owns one capability and claims a stable name on the context,
 * which is what lets any plugin find it by name instead of importing a
 * concrete implementation.
 */

import { Service, type Context } from '@dsh-showcase/cordis-lite'
import { SessionLog } from './session-log.ts'
import type { ToolSchema } from './model-adapter.ts'

/** The durable session service. */
export class SessionService extends Service {
  /** The append-only log behind the service. */
  readonly log = new SessionLog()

  constructor(ctx: Context, name = 'sessions') {
    super(ctx, name)
  }

  /**
   * Append a durable event to the session log.
   *
   * @param type - The event name.
   * @param data - The event payload.
   * @returns The stored event.
   */
  append(type: string, data: Record<string, unknown> = {}) {
    return this.log.append(type, data)
  }

  /**
   * Broadcast a durable event to live listeners.
   *
   * @param ctx - The context to broadcast on.
   * @param type - The event name.
   * @param data - The event payload.
   */
  static broadcast(ctx: Context, type: string, data: Record<string, unknown> = {}): void {
    ctx.emit('session/event', { type, data })
  }
}

/** One section of the system prompt. */
export interface PromptSection {
  /** The section name, for example 'identity' or 'environment'. */
  name: string
  /** The rendered section text. */
  content: string
  /** Where the section comes from. */
  source: string
}

/** The system prompt assembly service. */
export class SystemPromptService extends Service {
  private readonly sections: PromptSection[] = []

  constructor(ctx: Context, name = 'systemPrompt') {
    super(ctx, name)
  }

  /**
   * Register a prompt section.
   *
   * @param section - The section to add.
   * @returns A disposer that removes the section.
   */
  add(section: PromptSection): () => void {
    this.sections.push(section)
    return () => {
      const index = this.sections.indexOf(section)
      if (index >= 0) this.sections.splice(index, 1)
    }
  }

  /**
   * Assemble the system prompt from the registered sections and tool schemas.
   *
   * @param tools - The schemas of the model-facing tools.
   * @returns The assembled prompt text.
   */
  assemble(tools: ToolSchema[]): string {
    const lines: string[] = []
    for (const section of this.sections) {
      lines.push('## ' + section.name + ' (' + section.source + ')')
      lines.push(section.content)
    }
    if (tools.length) {
      lines.push('## tools')
      for (const tool of tools) {
        lines.push('- ' + tool.name + ': ' + tool.description)
      }
    }
    return lines.join('\n\n')
  }
}

/** A registered agent. */
export interface AgentRecord {
  id: string
  sessionId: string
  status: 'idle' | 'running'
  turns: number
}

/** The live agent registry. */
export class AgentRegistry extends Service {
  private readonly agents = new Map<string, AgentRecord>()

  constructor(ctx: Context, name = 'agents') {
    super(ctx, name)
  }

  /**
   * Register an agent.
   *
   * @param record - The agent to register.
   * @returns A disposer that removes the agent.
   */
  register(record: AgentRecord): () => void {
    this.agents.set(record.id, record)
    return () => {
      this.agents.delete(record.id)
    }
  }

  /** Read an agent record. */
  get(id: string): AgentRecord | undefined {
    return this.agents.get(id)
  }

  /** Every registered agent. */
  list(): AgentRecord[] {
    return [...this.agents.values()]
  }
}

/** The outcome of an approval request. */
export type ApprovalDecision = 'allow' | 'deny'

/** The approval seam service. */
export class ApprovalService extends Service {
  /** Every request the service received. */
  readonly requests: { tool: string; reason: string; decision: ApprovalDecision }[] = []
  private readonly handlers: ((tool: string, reason: string) => ApprovalDecision | Promise<ApprovalDecision>)[] = []

  constructor(ctx: Context, name = 'approval') {
    super(ctx, name)
  }

  /**
   * Install the handler that answers approval requests.
   *
   * @param handler - The handler.
   * @returns A disposer that removes the handler.
   */
  onAsk(handler: (tool: string, reason: string) => ApprovalDecision | Promise<ApprovalDecision>): () => void {
    this.handlers.push(handler)
    return () => {
      const index = this.handlers.indexOf(handler)
      if (index >= 0) this.handlers.splice(index, 1)
    }
  }

  /**
   * Ask a human whether a tool may run.
   *
   * When no handler is installed, or the handler cannot answer, the request is
   * denied. A missing approver must never widen the permission set.
   *
   * @param tool - The tool name.
   * @param reason - Why the approval is needed.
   * @returns The decision.
   */
  async ask(tool: string, reason: string): Promise<ApprovalDecision> {
    const handler = this.handlers[0]
    const decision = handler ? await handler(tool, reason) : 'deny'
    this.requests.push({ tool, reason, decision })
    return decision
  }
}

/**
 * The agent loop.
 *
 * A step is one model request plus the tools it calls. A turn is zero or more
 * steps: it opens before its first input is claimed and closes once nothing is
 * owed.
 */

import { Service, type Context } from '@dsh-showcase/cordis-lite'
import type { ModelAdapter, ToolCall } from './model-adapter.ts'
import type { AgentRegistry, SessionService, SystemPromptService } from './services.ts'
import type { ToolRegistry } from './tools.ts'
import type { TraceEntry, TurnOutcome } from './types.ts'

/** The decision returned by the pre-step waterfall. */
export interface StepDecision {
  /** Set when the step must not run. */
  reject?: boolean
  /** The messages admitted into the step. */
  messages?: { role: 'user'; content: string }[]
  /** Whether the step starts a new request series. */
  startsRequestSeries?: boolean
}

/** The result of a single step. */
interface StepOutcome {
  assistantText: string
  calls: ToolCall[]
  failed: boolean
  rejected: boolean
}

/**
 * The default agent driver.
 *
 * The loop owns the model selection and the inbox state, and it is the only
 * component that writes model-visible input into the session log.
 */
export class AgentLoop extends Service {
  /** The trace of the events the loop produced. */
  readonly trace: TraceEntry[] = []
  /** The number of turns the loop ran. */
  turnCount = 0

  constructor(ctx: Context, name = 'agentLoop') {
    super(ctx, name)
  }

  /**
   * Run one turn for a piece of human input.
   *
   * @param input - The human message.
   * @returns The outcome of the turn.
   */
  async run(input: string): Promise<TurnOutcome> {
    const sessions = this.ctx.get<SessionService>('sessions')
    const agents = this.ctx.get<AgentRegistry>('agents')

    const agentId = 'agent-' + (this.turnCount + 1)
    agents.register({ id: agentId, sessionId: 'session-1', status: 'running', turns: 0 })

    this.turnCount++
    this.record({ name: 'turn/start', domain: 'session', mode: 'emit', durable: true, detail: 'The turn opens before its first input is claimed.' })
    sessions.append('turn/start', { turn: this.turnCount })
    this.broadcast('turn/start')
    this.ctx.emit('agent/status', { agentId, status: 'running' })

    const pending: { role: 'user'; content: string }[] = [{ role: 'user', content: input }]
    let steps = 0
    let toolCalls = 0
    let content = ''
    let stopped = false

    while (true) {
      steps++
      const outcome = await this.runStep(pending.splice(0), steps)
      if (outcome.rejected) {
        this.record({ name: 'turn/end', domain: 'session', mode: 'emit', durable: true, detail: 'A rejected claim closes the turn without a step.' })
        sessions.append('turn/end', { turn: this.turnCount, steps: 0 })
        this.broadcast('turn/end')
        this.ctx.emit('agent/status', { agentId, status: 'idle' })
        return { content: '', steps: 0, toolCalls: 0, stopped: true }
      }

      content = outcome.assistantText
      if (!outcome.calls.length) {
        sessions.append('step/end', { step: steps })
        this.broadcast('step/end')
        break
      }

      toolCalls += outcome.calls.length
      const tools = this.ctx.get<ToolRegistry>('tools')
      const results = await tools.execute(
        outcome.calls.map((call) => ({ id: call.id, name: call.name, arguments: call.arguments })),
        { agentId, approvalReason: 'the tool requested approval' },
      )
      const failed = results.some((result) => result.isError)
      sessions.append('step/end', { step: steps, toolCalls: outcome.calls.length, failed })
      this.broadcast('step/end')
      if (failed) break
    }

    const terminal = await this.ctx.events.serial('agent/turn-stopping', { agentId })
    this.record({ name: 'agent/turn-stopping', domain: 'agent', mode: 'serial', durable: false, detail: 'A serial terminal checkpoint that has no next().' })
    if (terminal) stopped = true

    sessions.append('turn/end', { turn: this.turnCount, steps })
    this.broadcast('turn/end')
    this.ctx.emit('agent/status', { agentId, status: 'idle' })

    return { content, steps, toolCalls, stopped }
  }

  /**
   * Run one step: assemble the prompt, admit the input and stream the answer.
   *
   * @param admitted - The claimed user messages.
   * @param step - The step number.
   * @returns The outcome of the step.
   */
  private async runStep(admitted: { role: 'user'; content: string }[], step: number): Promise<StepOutcome> {
    const sessions = this.ctx.get<SessionService>('sessions')
    const llm = this.ctx.get<ModelAdapter>('llm')
    const tools = this.ctx.get<ToolRegistry>('tools')
    const prompt = this.ctx.get<SystemPromptService>('systemPrompt')

    const schemas = tools.schemas()
    sessions.append('system/message', { content: prompt.assemble(schemas) })
    this.broadcast('system/message')

    const decision = (await this.ctx.waterfall('agent/pre-step', { messages: admitted }, () => ({ messages: admitted }))) as StepDecision
    this.record({ name: 'agent/pre-step', domain: 'agent', mode: 'waterfall', durable: false, detail: 'Listeners accept, rewrite or reject the claimed messages.' })
    if (decision?.reject) return { assistantText: '', calls: [], failed: false, rejected: true }

    const messages = decision?.messages ?? admitted
    sessions.append('step/start', { step })
    this.broadcast('step/start')
    this.record({ name: 'step/start', domain: 'session', mode: 'emit', durable: true, detail: 'A step is one model request plus the tools it calls.' })

    const request = { messages: sessions.log.deriveMessages(), tools: schemas }
    await this.ctx.waterfall('agent/request', request, () => request)
    this.record({ name: 'agent/request', domain: 'agent', mode: 'waterfall', durable: false, detail: 'Adjusts the controls of the request without changing the selection.' })

    const prepared = llm.prepareCall(request)

    for (const message of messages) {
      sessions.append('user/message', { content: message.content })
      this.broadcast('user/message')
    }
    sessions.append('request/header', { model: llm.name, tools: schemas.map((tool) => tool.name) })
    this.broadcast('request/header')

    const history = sessions.log.deriveMessages()
    let assistantText = ''
    const calls: ToolCall[] = []
    let failure: Error | undefined

    this.ctx.emit('agent/assistant-stream', { phase: 'start' })
    try {
      await this.ctx.waterfall('llm/stream', history, async () => {
        for await (const chunk of prepared()) {
          if (chunk.type === 'text') {
            assistantText += chunk.content
            this.ctx.emit('agent/assistant-stream', { phase: 'chunk', content: chunk.content })
          } else if (chunk.type === 'tool-call') {
            calls.push(chunk.call)
          }
        }
        return assistantText
      })
    } catch (error) {
      failure = error as Error
    }
    this.record({ name: 'llm/stream', domain: 'agent', mode: 'waterfall', durable: false, detail: 'The bound prepared call streams through the waterfall.' })

    await this.ctx.waterfall('agent/request-finish', { assistantText, failure }, () => undefined)
    this.record({ name: 'agent/request-finish', domain: 'agent', mode: 'waterfall', durable: false, detail: 'A listener may keep the outcome or ask for a retry.' })

    if (failure) {
      sessions.append('assistant/attempt', { reason: failure.message, content: assistantText })
      this.broadcast('assistant/attempt')
      this.ctx.emit('agent/assistant-stream', { phase: 'end', outcome: 'failed' })
      return { assistantText, calls, failed: true, rejected: false }
    }

    sessions.append('assistant/message', { content: assistantText, toolCalls: calls })
    this.broadcast('assistant/message')
    this.ctx.emit('agent/assistant-stream', { phase: 'end', outcome: 'committed' })
    return { assistantText, calls, failed: false, rejected: false }
  }

  /** Record one trace entry. */
  private record(entry: TraceEntry): void {
    this.trace.push(entry)
  }

  /** Broadcast a durable event to live listeners. */
  private broadcast(type: string, data: Record<string, unknown> = {}): void {
    this.ctx.emit('session/event', { type, data })
  }
}

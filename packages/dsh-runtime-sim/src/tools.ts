/**
 * The tool registry and the shared tool execution pipeline.
 *
 * 'ctx.tools.execute()' owns the raw batch, the scheduling, the cancellation
 * and the session logging of a tool call. The registry only supplies the
 * entries a call may run.
 */

import { Service, type Context } from '@dsh-showcase/cordis-lite'
import type { ToolSchema } from './model-adapter.ts'

/** The outcome of a tool call. */
export interface ToolResult {
  /** The model facing content of the result. */
  content: string
  /** Whether the result describes a failure. */
  isError?: boolean
  /** Structured metadata for the UI. */
  metadata?: Record<string, unknown>
}

/** The definition of a model-facing tool. */
export interface ToolDefinition {
  /** The tool name as the model sees it. */
  name: string
  /** The tool description as the model sees it. */
  description: string
  /** The parameter schema of the tool. */
  parameters: unknown
  /** Whether the tool needs a one-shot approval before it runs. */
  requiresApproval?: boolean
  /**
   * Run the tool.
   *
   * @param args - The parsed arguments.
   * @param ctx - The context the tool runs in.
   * @returns The tool result.
   */
  execute(args: Record<string, unknown>, ctx: Context): Promise<ToolResult>
  /**
   * Install the execution prepared content before the post-execute waterfall.
   *
   * @param args - The parsed arguments.
   * @returns The prepared content.
   */
  projectContent?(args: Record<string, unknown>): { content: string }
  /**
   * Enforce the last content-only invariant of the result.
   *
   * @param result - The result to finalize.
   * @returns The finalized result.
   */
  finalizeContent?(result: ToolResult): ToolResult
}

/** A tool call requested by the model. */
export interface ToolCallRequest {
  id: string
  name: string
  arguments: Record<string, unknown>
}

/** The decision of a guard. */
export type GuardDecision = 'allow' | 'deny'

/** A registered monotonic guard. */
export interface ToolGuard {
  name: string
  check(call: ToolCallRequest): GuardDecision | Promise<GuardDecision>
}

/** The pipeline decisions that a hook may return. */
export type PreExecuteDecision = 'allow' | 'deny' | 'ask'

/** Options accepted by 'ctx.tools.execute()'. */
export interface ExecuteOptions {
  /** The agent the calls belong to. */
  agentId?: string
  /** The reason passed to the approval seam. */
  approvalReason?: string
}

/**
 * The scoped tool registry and the guarded execution pipeline.
 */
export class ToolRegistry extends Service {
  private readonly definitions = new Map<string, ToolDefinition>()
  private readonly guards: ToolGuard[] = []

  constructor(ctx: Context, name = 'tools') {
    super(ctx, name)
  }

  /**
   * Register a tool.
   *
   * @param definition - The tool definition.
   * @returns A disposer that removes the tool.
   */
  register(definition: ToolDefinition): () => void {
    this.definitions.set(definition.name, definition)
    return () => {
      if (this.definitions.get(definition.name) === definition) this.definitions.delete(definition.name)
    }
  }

  /**
   * Register a monotonic guard.
   *
   * Guards cannot be reordered by the generic hooks. Once one of them denies a
   * call, the call stays denied.
   *
   * @param guard - The guard to register.
   * @returns A disposer that removes the guard.
   */
  registerGuard(guard: ToolGuard): () => void {
    this.guards.push(guard)
    return () => {
      const index = this.guards.indexOf(guard)
      if (index >= 0) this.guards.splice(index, 1)
    }
  }

  /** Every registered tool. */
  list(): ToolDefinition[] {
    return [...this.definitions.values()]
  }

  /** The schemas of every registered tool. */
  schemas(): ToolSchema[] {
    return this.list().map((tool) => ({
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    }))
  }

  /**
   * Execute a batch of tool calls.
   *
   * The pipeline order is fixed: the pre-execute waterfall runs first, the
   * monotonic guards run next, the approval seam resolves a pending ask, the
   * execute waterfall wraps the tool body, and the post-execute waterfall
   * runs after the prepared content is installed.
   *
   * @param calls - The tool calls to run.
   * @param options - Execution options.
   * @returns The results, in call order.
   */
  async execute(calls: ToolCallRequest[], options: ExecuteOptions = {}): Promise<ToolResult[]> {
    const results: ToolResult[] = []
    for (const call of calls) {
      results.push(await this.executeOne(call, options))
    }
    return results
  }

  /** Execute one tool call through the full pipeline. */
  private async executeOne(call: ToolCallRequest, options: ExecuteOptions): Promise<ToolResult> {
    const definition = this.definitions.get(call.name)
    const sessions = this.ctx.get<any>('sessions')

    sessions.append('tool/call', { id: call.id, tool: call.name, arguments: call.arguments })
    this.ctx.emit('session/event', { type: 'tool/call', data: { id: call.id, tool: call.name } })

    let decision: PreExecuteDecision = 'allow'
    const pre = this.ctx.waterfall('tools/pre-execute', call, () => 'allow')
    if (pre === 'deny' || pre === 'ask') decision = pre as PreExecuteDecision

    if (decision === 'allow' && definition?.requiresApproval) {
      decision = 'ask'
    }

    if (decision === 'ask') {
      const approval = this.ctx.get<any>('approval')
      const answer = await approval.ask(call.name, options.approvalReason ?? 'the tool requested approval')
      decision = answer === 'allow' ? 'allow' : 'deny'
      this.ctx.emit('tools/approval', { tool: call.name, decision: answer })
    }

    if (decision === 'allow') {
      for (const guard of this.guards) {
        const outcome = await guard.check(call)
        if (outcome === 'deny') {
          decision = 'deny'
          break
        }
      }
    }

    if (decision === 'deny') {
      const denied: ToolResult = { content: 'The tool call was denied before execution.', isError: true }
      return this.settle(call, definition, denied, options)
    }

    if (!definition) {
      const missing: ToolResult = { content: 'Unknown tool: ' + call.name, isError: true }
      return this.settle(call, undefined, missing, options)
    }

    let result: ToolResult
    try {
      result = await this.ctx.waterfall('tools/execute', call, async () => definition.execute(call.arguments, this.ctx))
    } catch (error) {
      result = { content: 'Tool execution failed: ' + (error as Error).message, isError: true }
    }

    if (definition.projectContent) {
      const prepared = definition.projectContent(call.arguments)
      result = { ...result, content: prepared.content + '\n' + result.content }
    }

    const post = await this.ctx.waterfall('tools/post-execute', call, async () => result)
    if (post && typeof post === 'object') result = post as ToolResult

    if (definition.finalizeContent) result = definition.finalizeContent(result)

    return this.settle(call, definition, result, options)
  }

  /** Publish the authoritative outcome and record it in the session log. */
  private settle(
    call: ToolCallRequest,
    definition: ToolDefinition | undefined,
    result: ToolResult,
    options: ExecuteOptions,
  ): ToolResult {
    this.ctx.emit('tools/result', { id: call.id, tool: call.name, result })
    const sessions = this.ctx.get<any>('sessions')
    sessions.append('tool/result', {
      id: call.id,
      tool: call.name,
      toolCallId: call.id,
      content: result.content,
      isError: Boolean(result.isError),
      agentId: options.agentId,
    })
    this.ctx.emit('session/event', { type: 'tool/result', data: { id: call.id, tool: call.name } })
    if (definition?.name) {
      this.ctx.emit('tool/settled', { tool: definition.name, isError: Boolean(result.isError) })
    }
    return result
  }
}

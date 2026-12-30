/**
 * Booting a runtime.
 *
 * A running harness is a plugin tree composed at boot from ordered layers.
 * The runtime here composes one layer at a time so that the explorer can show
 * exactly which plugin contributed which service, listener and effect.
 */

import { Context, type Plugin } from '@dsh-showcase/cordis-lite'
import { AgentLoop } from './agent-loop.ts'
import { defaultTools } from './default-tools.ts'
import { createScriptedAdapter, type ModelAdapter, type ScriptedExchange } from './model-adapter.ts'
import {
  AgentRegistry,
  ApprovalService,
  SessionService,
  SystemPromptService,
} from './services.ts'
import { ToolRegistry, type ToolDefinition } from './tools.ts'
import type { TraceEntry } from './types.ts'

/** A recorded plugin contribution. */
export interface PluginContribution {
  /** The plugin name. */
  name: string
  /** The services the plugin registered. */
  services: string[]
  /** The events the plugin listens to. */
  listeners: string[]
  /** The labels of the reversible effects the plugin owns. */
  effects: string[]
}

/** The runtime trace. */
export interface RuntimeTrace {
  /** Every recorded entry. */
  entries: TraceEntry[]
}

/** Options accepted by 'createRuntime()'. */
export interface RuntimeOptions {
  /** The model adapter of the 'llm' seam. */
  model?: ModelAdapter
  /** The scripted exchanges used by the default adapter. */
  script?: ScriptedExchange[]
  /** The tools registered in the 'tools' seam. */
  tools?: ToolDefinition[]
  /** Extra plugins mounted below the runtime. */
  plugins?: Plugin[]
  /** The prompt sections assembled into the system prompt. */
  sections?: { name: string; content: string; source: string }[]
  /** The decision returned by the approval seam. */
  approval?: 'allow' | 'deny'
}

/** A booted runtime. */
export interface Runtime {
  /** The root context of the runtime. */
  ctx: Context
  /** The agent loop service. */
  loop: AgentLoop
  /** The durable session log. */
  log: SessionService['log']
  /** The trace of the events the runtime produced. */
  trace: TraceEntry[]
  /** The plugin contributions, in mount order. */
  contributions: PluginContribution[]
  /** Run one turn. */
  run(input: string): Promise<import('./types.ts').TurnOutcome>
  /** Unload every plugin. */
  dispose(): Promise<void>
}

/**
 * Boot a runtime from a plugin tree.
 *
 * @param options - Runtime options.
 * @returns The booted runtime.
 */
export async function createRuntime(options: RuntimeOptions = {}): Promise<Runtime> {
  const ctx = Context.create()
  const contributions: PluginContribution[] = []

  const record = (name: string): PluginContribution => {
    const contribution: PluginContribution = { name, services: [], listeners: [], effects: [] }
    contributions.push(contribution)
    return contribution
  }

  const sessionContribution = record('dsh-session')
  const promptContribution = record('dsh-system-prompt')
  const modelContribution = record('dsh-model-adapter')
  const toolContribution = record('dsh-tools')
  const approvalContribution = record('dsh-user-approval')
  const agentContribution = record('dsh-agents')
  const loopContribution = record('dsh-agent-loop')

  const sessions = new SessionService(ctx)
  sessionContribution.services.push('sessions')
  const prompt = new SystemPromptService(ctx)
  promptContribution.services.push('systemPrompt')
  const model = options.model ?? createScriptedAdapter(options.script ?? defaultScript())
  ctx.provide('llm', model)
  modelContribution.services.push('llm')
  const tools = new ToolRegistry(ctx)
  toolContribution.services.push('tools')
  const approval = new ApprovalService(ctx)
  approvalContribution.services.push('approval')
  const agents = new AgentRegistry(ctx)
  agentContribution.services.push('agents')
  const loop = new AgentLoop(ctx)
  loopContribution.services.push('agentLoop')

  for (const section of options.sections ?? defaultSections()) prompt.add(section)

  approval.onAsk(() => options.approval ?? 'allow')

  for (const tool of options.tools ?? defaultTools()) tools.register(tool)

  if (options.plugins?.length) {
    for (const plugin of options.plugins) {
      const fiber = ctx.plugin(plugin)
      await fiber.ready
      const contribution = record(fiber.name)
      contribution.effects.push(...fiber.effectLabels)
    }
  }

  return {
    ctx,
    loop,
    log: sessions.log,
    trace: loop.trace,
    contributions,
    run: (input: string) => loop.run(input),
    dispose: () => ctx.dispose(),
  }
}

/** The default prompt sections of the runtime. */
export function defaultSections(): { name: string; content: string; source: string }[] {
  return [
    {
      name: 'identity',
      content: 'You are the runtime explorer of the DeepSeek Harness showcase.',
      source: 'dsh-system-prompt',
    },
    {
      name: 'environment',
      content: 'Every capability you use is a plugin mounted on a shared context.',
      source: 'dsh-system-prompt',
    },
  ]
}

/** The default scripted exchange of the runtime. */
export function defaultScript(): ScriptedExchange[] {
  return [
    {
      content: 'I will inspect the workspace first.',
      toolCalls: [{ id: 'call-1', name: 'read_file', arguments: { path: 'README.md' } }],
    },
    {
      content: 'The workspace is described. The harness composes every capability from plugins.',
    },
  ]
}

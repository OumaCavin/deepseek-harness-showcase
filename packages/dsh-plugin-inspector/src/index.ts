/**
 * The harness inspector plugin.
 *
 * The plugin is written against the same contract a real DeepSeek Harness
 * plugin uses: a module that declares the services it needs through 'inject'
 * and installs its behaviour inside 'apply(ctx, config)'. Every registration
 * is reversible, so unloading the plugin removes it from the runtime.
 */

import type { Context, PluginObject } from '@dsh-showcase/cordis-lite'

/** One observed tool call. */
export interface ObservedToolCall {
  /** The tool call identifier. */
  id: string
  /** The tool name. */
  tool: string
  /** Whether the call failed. */
  isError: boolean
}

/** A snapshot of what the plugin observed. */
export interface InspectorSnapshot {
  /** The number of durable session events observed. */
  sessionEvents: number
  /** The durable event names observed, in order. */
  sessionEventNames: string[]
  /** The last agent status observed. */
  agentStatus: string
  /** Every tool call observed. */
  toolCalls: ObservedToolCall[]
  /** The number of active listeners the plugin owns. */
  listeners: number
}

/** The service published by the plugin. */
export interface InspectorService {
  /** Read the current snapshot. */
  snapshot(): InspectorSnapshot
  /** Forget every observation. */
  reset(): void
}

/** The configuration of the plugin. */
export interface InspectorConfig {
  /** The maximum number of observed tool calls kept in the snapshot. */
  maxToolCalls?: number
}

/**
 * Build the inspector plugin.
 *
 * @param config - The plugin configuration.
 * @returns The plugin object.
 */
export function createHarnessInspector(config: InspectorConfig = {}): PluginObject {
  const maxToolCalls = config.maxToolCalls ?? 32
  const sessionEventNames: string[] = []
  const toolCalls: ObservedToolCall[] = []
  let agentStatus = 'idle'

  return {
    name: 'harness-inspector',
    inject: ['sessions', 'tools', 'agents'],
    apply(ctx: Context, pluginConfig?: unknown) {
      const options: InspectorConfig = { ...config, ...(pluginConfig as InspectorConfig | undefined) }
      const limit = options.maxToolCalls ?? maxToolCalls

      const service: InspectorService = {
        snapshot: () => ({
          sessionEvents: sessionEventNames.length,
          sessionEventNames: [...sessionEventNames],
          agentStatus,
          toolCalls: [...toolCalls],
          listeners: 3,
        }),
        reset: () => {
          sessionEventNames.length = 0
          toolCalls.length = 0
          agentStatus = 'idle'
        },
      }

      ctx.provide('inspector', service)

      ctx.on('session/event', (event: { type?: string }) => {
        if (event?.type) sessionEventNames.push(event.type)
      })
      ctx.on('agent/status', (status: { status?: string }) => {
        if (status?.status) agentStatus = status.status
      })
      ctx.on('tools/result', (result: { id?: string; tool?: string; result?: { isError?: boolean } }) => {
        toolCalls.push({
          id: String(result?.id ?? ''),
          tool: String(result?.tool ?? ''),
          isError: Boolean(result?.result?.isError),
        })
        while (toolCalls.length > limit) toolCalls.shift()
      })

      return () => {
        service.reset()
      }
    },
  }
}

/** The default inspector plugin instance. */
export const harnessInspector: PluginObject = createHarnessInspector()

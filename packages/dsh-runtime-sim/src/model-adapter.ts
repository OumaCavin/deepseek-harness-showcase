/**
 * The model adapter seam.
 *
 * A model provider is a plugin that registers an adapter on 'ctx.llm'. The
 * harness never talks to a vendor SDK directly; it prepares a call and then
 * streams the bound attempt.
 */

/** One message of the model-visible history. */
export interface ModelMessage {
  role: 'system' | 'user' | 'assistant' | 'tool'
  content: string
  toolCallId?: string
  toolCalls?: ToolCall[]
}

/** A tool call requested by the model. */
export interface ToolCall {
  id: string
  name: string
  arguments: Record<string, unknown>
}

/** The schema of a model-facing tool. */
export interface ToolSchema {
  name: string
  description: string
  parameters: unknown
}

/** A prepared model request. */
export interface ModelRequest {
  messages: ModelMessage[]
  tools: ToolSchema[]
  signal?: AbortSignal
}

/** A chunk of a streamed assistant response. */
export type ModelChunk =
  | { type: 'text'; content: string }
  | { type: 'tool-call'; call: ToolCall }
  | { type: 'done'; finishReason: 'stop' | 'tool-use' | 'length' }

/** A prepared call that can be streamed once. */
export interface PreparedCall {
  (signal?: AbortSignal): AsyncIterable<ModelChunk>
}

/** The service contract of the model seam. */
export interface ModelAdapter {
  /** The adapter name, used in diagnostics. */
  readonly name: string
  /**
   * Bind a request to a callable attempt.
   *
   * @param request - The model-visible request.
   * @returns The prepared call.
   */
  prepareCall(request: ModelRequest): PreparedCall
}

/** One scripted exchange of the deterministic adapter. */
export interface ScriptedExchange {
  /** The assistant text of the exchange. */
  content?: string
  /** The tool calls the model requests. */
  toolCalls?: ToolCall[]
}

/**
 * Build a deterministic model adapter from a fixed script.
 *
 * The adapter is intentionally boring: it replays prepared exchanges so that
 * the whole runtime can be exercised in tests and in the browser without a
 * network call or an API key.
 *
 * @param exchanges - The exchanges to replay, in order.
 * @param name - The adapter name.
 * @returns The model adapter.
 */
export function createScriptedAdapter(exchanges: ScriptedExchange[], name = 'scripted-model'): ModelAdapter {
  let cursor = 0
  return {
    name,
    prepareCall(request: ModelRequest) {
      const exchange = exchanges[Math.min(cursor, exchanges.length - 1)] ?? { content: '' }
      cursor++
      return async function* stream() {
        if (exchange.content) {
          for (const word of exchange.content.split(/(?<=\\s)/)) {
            yield { type: 'text', content: word }
          }
        }
        for (const call of exchange.toolCalls ?? []) {
          yield { type: 'tool-call', call }
        }
        yield { type: 'done', finishReason: exchange.toolCalls?.length ? 'tool-use' : 'stop' }
      }
    },
  }
}

/**
 * Build a model adapter that fails the given attempt.
 *
 * The harness keeps a failed attempt as an 'assistant/attempt' record instead
 * of model history, which is exactly what this adapter demonstrates.
 *
 * @param message - The failure message.
 * @returns The model adapter.
 */
export function createFailingAdapter(message = 'model request failed'): ModelAdapter {
  return {
    name: 'failing-model',
    prepareCall() {
      return async function* stream() {
        yield { type: 'text', content: '' }
        throw new Error(message)
      }
    },
  }
}

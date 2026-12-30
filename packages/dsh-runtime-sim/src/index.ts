/**
 * A deterministic model of the DeepSeek Harness runtime.
 *
 * The package reproduces the documented behaviour of the agent loop: the turn
 * and step lifecycle, the three event domains, the tool execution pipeline and
 * the append-only session log. It is a teaching model, not a reimplementation
 * of the product, and every deviation is called out in the documentation.
 */

export { AgentLoop } from './agent-loop.ts'
export type { StepDecision } from './agent-loop.ts'
export { ToolRegistry } from './tools.ts'
export type {
  ExecuteOptions,
  GuardDecision,
  PreExecuteDecision,
  ToolCallRequest,
  ToolDefinition,
  ToolGuard,
  ToolResult,
} from './tools.ts'
export {
  AgentRegistry,
  ApprovalService,
  SessionService,
  SystemPromptService,
} from './services.ts'
export type { AgentRecord, ApprovalDecision, PromptSection } from './services.ts'
export { SessionLog } from './session-log.ts'
export { DEFAULT_WORKSPACE, defaultTools } from './default-tools.ts'
export {
  createFailingAdapter,
  createScriptedAdapter,
} from './model-adapter.ts'
export type {
  ModelAdapter,
  ModelChunk,
  ModelMessage,
  ModelRequest,
  PreparedCall,
  ScriptedExchange,
  ToolCall,
  ToolSchema,
} from './model-adapter.ts'
export { createRuntime } from './runtime.ts'
export type { Runtime, RuntimeOptions, RuntimeTrace } from './runtime.ts'
export type { EventDomain, DispatchMode, SessionEvent, TraceEntry, TurnOutcome } from './types.ts'

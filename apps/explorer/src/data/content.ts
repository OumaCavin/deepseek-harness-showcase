/** One glossary entry. */
export interface GlossaryEntry {
  /** The term. */
  term: string
  /** The definition. */
  definition: string
  /** The domain the term belongs to. */
  group: string
}

/** The glossary of the showcase. */
export const glossary: GlossaryEntry[] = [
  {
    term: 'Plugin',
    group: 'Composition',
    definition:
      'A unit of capability. A plugin claims services, registers listeners and installs effects on a shared context. Every capability of the harness, from the model adapter to the user interface, is a plugin.',
  },
  {
    term: 'Context',
    group: 'Composition',
    definition:
      'A repository of services. A plugin finds a capability by name such as tools or llm instead of importing a concrete implementation, which is what keeps the tree replaceable.',
  },
  {
    term: 'Effect',
    group: 'Composition',
    definition:
      'A reversible context transformation. Every registration carries its own inverse, so unloading a plugin restores the context to the state it had before the plugin was mounted.',
  },
  {
    term: 'Injection',
    group: 'Composition',
    definition:
      'The dependency declaration of a plugin. A plugin that names required services waits until those services exist, so load order is expressed through requirements instead of manual sequencing.',
  },
  {
    term: 'Profile',
    group: 'Composition',
    definition:
      'A named composition stored in the harness home. It lists the bundles it stacks, the out-of-tree plugins it installs and the user patch file that sits on top of the stack.',
  },
  {
    term: 'Bundle',
    group: 'Composition',
    definition:
      'A distribution format for configuration rows and the code they mount. Whatever a bundle inserts stays patchable by the layers above it.',
  },
  {
    term: 'Service definition',
    group: 'Seams',
    definition:
      'The abstract class or registry that owns a capability key. It is never a TypeScript interface, because the runtime resolves the implementation by name.',
  },
  {
    term: 'Service provider',
    group: 'Seams',
    definition:
      'A concrete implementation of a service definition. Several providers can satisfy the same contract, and swapping one changes the behaviour of every consumer.',
  },
  {
    term: 'Consumer',
    group: 'Seams',
    definition:
      'A plugin that injects a capability, most often a model facing tool. The seam is the complete capability, so one role alone is never called a seam.',
  },
  {
    term: 'Turn',
    group: 'Lifecycle',
    definition:
      'One drain of admitted input in a session. A turn opens before its first input is claimed and closes once nothing is owed. A turn may contain several steps.',
  },
  {
    term: 'Step',
    group: 'Lifecycle',
    definition:
      'One model request plus the tool executions caused by its response. A step is the unit that the prompt assembly and the tool step belong to.',
  },
  {
    term: 'Session event',
    group: 'Events',
    definition:
      'A durable fact appended to the session log and broadcast through the session event channel. Use one when the fact has to survive a reload.',
  },
  {
    term: 'Agent event',
    group: 'Events',
    definition:
      'A live event that carries the running agent: inbox, step, status, request and continuation. Use one to observe or intercept work in flight.',
  },
  {
    term: 'Capability event',
    group: 'Events',
    definition:
      'An event that attaches policy or an adapter to a seam without importing the agent loop. The filesystem write intent event is the canonical example.',
  },
  {
    term: 'Waterfall',
    group: 'Events',
    definition:
      'Around middleware. A listener receives the arguments and a next callback. Delegating continues the chain, returning without calling next vetoes it.',
  },
  {
    term: 'Monotonic guard',
    group: 'Tools',
    definition:
      'A registered check that may deny a tool call but never reorders one. Once a guard denies, the call stays denied even if a later hook would allow it.',
  },
  {
    term: 'Approval seam',
    group: 'Tools',
    definition:
      'A one-shot question asked before a guarded tool runs. An absent or unanswerable approver means deny, so a missing human can never widen the permission set.',
  },
  {
    term: 'Tool step',
    group: 'Tools',
    definition:
      'The set of tool entries a step is allowed to call, captured when the step starts. Retries keep the same tool step, so a retry cannot quietly gain a new capability.',
  },
]

/** One package of the workspace. */
export interface PackageEntry {
  /** The package name. */
  name: string
  /** The role of the package. */
  role: string
  /** The files the package owns. */
  owns: string
}

/** The packages of the workspace. */
export const packages: PackageEntry[] = [
  {
    name: '@dsh-showcase/cordis-lite',
    role: 'The kernel: contexts, services, the event bus, plugin fibers and reversible effects.',
    owns: 'packages/cordis-lite',
  },
  {
    name: '@dsh-showcase/dsh-runtime-sim',
    role: 'The runtime model: the agent loop, the turn and step lifecycle, the tool pipeline and the session log.',
    owns: 'packages/dsh-runtime-sim',
  },
  {
    name: '@dsh-showcase/dsh-plugin-inspector',
    role: 'A real plugin written against the public plugin contract, publishing a live runtime snapshot.',
    owns: 'packages/dsh-plugin-inspector',
  },
  {
    name: '@dsh-showcase/explorer',
    role: 'The deployed web application that makes the architecture explorable.',
    owns: 'apps/explorer',
  },
]

/** One code sample. */
export interface Snippet {
  /** The sample title. */
  title: string
  /** The file the sample belongs to. */
  fileName: string
  /** The language of the sample. */
  language: string
  /** A short explanation. */
  summary: string
  /** The sample source. */
  code: string
}

/** The authoring samples. */
export const snippets: Snippet[] = [
  {
    title: 'A plugin declares what it needs and what it does',
    fileName: 'packages/dsh-plugin-inspector/src/index.ts',
    language: 'ts',
    summary:
      'A plugin names the services it requires through inject and installs its behaviour inside apply. Every registration it makes is reversible.',
    code: `export const harnessInspector = {
  name: 'harness-inspector',
  inject: ['sessions', 'tools', 'agents'],
  apply(ctx: Context, config?: InspectorConfig) {
    const service: InspectorService = {
      snapshot: () => ({ /* the observed runtime */ }),
      reset: () => { /* forget every observation */ },
    }

    ctx.provide('inspector', service)

    ctx.on('session/event', (event) => { /* observe durable facts */ })
    ctx.on('agent/status', (status) => { /* observe live status */ })
    ctx.on('tools/result', (result) => { /* observe tool outcomes */ })

    return () => service.reset()
  },
}`,
  },
  {
    title: 'A tool joins the shared execution pipeline',
    fileName: 'packages/dsh-runtime-sim/src/default-tools.ts',
    language: 'ts',
    summary:
      'A tool definition contributes a schema to the prompt and a body to the shared pipeline. The pipeline owns the order, not the tool.',
    code: `export const readFile: ToolDefinition = {
  name: 'read_file',
  description: 'Read a file from the workspace.',
  parameters: {
    type: 'object',
    properties: { path: { type: 'string' } },
    required: ['path'],
  },
  requiresApproval: true,
  async execute(args, ctx) {
    const content = await readPath(String(args.path))
    return { content, metadata: { path: String(args.path) } }
  },
  finalizeContent(result) {
    return { ...result, content: result.content.trimEnd() }
  },
}`,
  },
  {
    title: 'A policy hook vetoes a tool call',
    fileName: 'apps/explorer/src/components/Labs.tsx',
    language: 'ts',
    summary:
      'A waterfall listener that returns without calling next stops the chain. This is how a policy plugin refuses work without touching the tool.',
    code: `runtime.ctx.on('tools/pre-execute', (call) => {
  if (isForbidden(call)) return 'deny'
  return next()
})`,
  },
  {
    title: 'A model provider is just another plugin',
    fileName: 'packages/dsh-runtime-sim/src/model-adapter.ts',
    language: 'ts',
    summary:
      'The model seam is an adapter that prepares a call and streams it. Replacing it changes the provider without touching the loop.',
    code: `export function createScriptedAdapter(exchanges: ScriptedExchange[]): ModelAdapter {
  let cursor = 0
  return {
    name: 'scripted-model',
    prepareCall(request) {
      const exchange = exchanges[Math.min(cursor, exchanges.length - 1)]
      cursor++
      return async function* stream() {
        yield { type: 'text', content: exchange.content }
        yield { type: 'done', finishReason: 'stop' }
      }
    },
  }
}`,
  },
]

/** The headline numbers of the showcase. */
export const headlineStats = [
  { value: '15', label: 'Mermaid system diagrams' },
  { value: '5', label: 'Event dispatch modes' },
  { value: '3', label: 'Event domains' },
  { value: '27', label: 'Automated tests' },
]

/** The key insights the showcase teaches. */
export const insights = [
  {
    title: 'The plugin tree is the architecture',
    body: 'There is no privileged core to patch. Extending the harness means mounting a plugin beside the others, and every registration unwinds when that plugin unloads.',
  },
  {
    title: 'A turn is not a step',
    body: 'A step is one model request plus the tools it calls. A turn is zero or more steps, and it closes only once nothing is owed. One user message can therefore cost several model requests.',
  },
  {
    title: 'Model visible means logged',
    body: 'Every model request has to be reconstructable from the session log. A new model visible input must become a durable session event before it can reach the model.',
  },
  {
    title: 'A seam needs all three roles',
    body: 'A definition, a provider and a consumer. That is why swapping one provider changes the behaviour of every consumer: the seam is the only coupling point.',
  },
]

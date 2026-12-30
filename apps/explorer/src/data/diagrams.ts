import d01 from '../../../../docs/diagrams/01-system-context.mmd?raw'
import d02 from '../../../../docs/diagrams/02-container-diagram.mmd?raw'
import d03 from '../../../../docs/diagrams/03-plugin-kernel.mmd?raw'
import d04 from '../../../../docs/diagrams/04-plugin-lifecycle-sequence.mmd?raw'
import d05 from '../../../../docs/diagrams/05-event-dispatch-modes.mmd?raw'
import d06 from '../../../../docs/diagrams/06-turn-lifecycle-sequence.mmd?raw'
import d07 from '../../../../docs/diagrams/07-tool-execution-pipeline.mmd?raw'
import d08 from '../../../../docs/diagrams/08-capability-seams.mmd?raw'
import d09 from '../../../../docs/diagrams/09-event-domains.mmd?raw'
import d10 from '../../../../docs/diagrams/10-profile-boot-layers.mmd?raw'
import d11 from '../../../../docs/diagrams/11-showcase-component-graph.mmd?raw'
import d12 from '../../../../docs/diagrams/12-ci-cd-pipeline.mmd?raw'
import d13 from '../../../../docs/diagrams/13-deployment-architecture.mmd?raw'
import d14 from '../../../../docs/diagrams/14-session-log-derivation.mmd?raw'
import d15 from '../../../../docs/diagrams/15-runtime-data-model.mmd?raw'

/** One diagram of the gallery. */
export interface DiagramEntry {
  /** The stable identifier of the diagram. */
  id: string
  /** The title shown in the gallery. */
  title: string
  /** A one line summary of what the diagram shows. */
  summary: string
  /** The file the diagram lives in. */
  file: string
  /** The raw Mermaid source. */
  source: string
}

/** Every diagram of the gallery, in reading order. */
export const diagrams: DiagramEntry[] = [
  {
    id: 'system-context',
    title: 'System context',
    summary: 'How the deployed explorer, the repository and the upstream harness relate to each other.',
    file: 'docs/diagrams/01-system-context.mmd',
    source: d01,
  },
  {
    id: 'container-diagram',
    title: 'Container diagram',
    summary: 'The workspace packages, the web application and the delivery pipeline.',
    file: 'docs/diagrams/02-container-diagram.mmd',
    source: d02,
  },
  {
    id: 'plugin-kernel',
    title: 'Plugin kernel',
    summary: 'The classes of the kernel: contexts, services, the event bus and plugin fibers.',
    file: 'docs/diagrams/03-plugin-kernel.mmd',
    source: d03,
  },
  {
    id: 'plugin-lifecycle',
    title: 'Plugin lifecycle',
    summary: 'How a plugin waits for its dependencies, activates and unwinds on unload.',
    file: 'docs/diagrams/04-plugin-lifecycle-sequence.mmd',
    source: d04,
  },
  {
    id: 'dispatch-modes',
    title: 'Event dispatch modes',
    summary: 'The five dispatch modes and when each one is the right tool.',
    file: 'docs/diagrams/05-event-dispatch-modes.mmd',
    source: d05,
  },
  {
    id: 'turn-lifecycle',
    title: 'Turn lifecycle',
    summary: 'The turn and step lifecycle from the human message to the committed answer.',
    file: 'docs/diagrams/06-turn-lifecycle-sequence.mmd',
    source: d06,
  },
  {
    id: 'tool-pipeline',
    title: 'Tool execution pipeline',
    summary: 'The fixed order of the shared tool invocation pipeline.',
    file: 'docs/diagrams/07-tool-execution-pipeline.mmd',
    source: d07,
  },
  {
    id: 'capability-seams',
    title: 'Capability seams',
    summary: 'The definition, provider and consumer triad that makes a capability swappable.',
    file: 'docs/diagrams/08-capability-seams.mmd',
    source: d08,
  },
  {
    id: 'event-domains',
    title: 'Event domains',
    summary: 'Durable session events, live agent events and capability events.',
    file: 'docs/diagrams/09-event-domains.mmd',
    source: d09,
  },
  {
    id: 'profile-boot',
    title: 'Profile boot layers',
    summary: 'The ordered patch layers that compose a running plugin tree.',
    file: 'docs/diagrams/10-profile-boot-layers.mmd',
    source: d10,
  },
  {
    id: 'component-graph',
    title: 'Component graph',
    summary: 'The dependency graph of the showcase workspace.',
    file: 'docs/diagrams/11-showcase-component-graph.mmd',
    source: d11,
  },
  {
    id: 'ci-cd',
    title: 'Continuous integration and delivery',
    summary: 'The checks that guard a push and the deployment that follows them.',
    file: 'docs/diagrams/12-ci-cd-pipeline.mmd',
    source: d12,
  },
  {
    id: 'deployment',
    title: 'Deployment architecture',
    summary: 'How the static bundle reaches a visitor.',
    file: 'docs/diagrams/13-deployment-architecture.mmd',
    source: d13,
  },
  {
    id: 'session-log',
    title: 'Session log derivation',
    summary: 'How durable events become the model visible history.',
    file: 'docs/diagrams/14-session-log-derivation.mmd',
    source: d14,
  },
  {
    id: 'data-model',
    title: 'Runtime data model',
    summary: 'The entities of the runtime model and how they relate.',
    file: 'docs/diagrams/15-runtime-data-model.mmd',
    source: d15,
  },
]

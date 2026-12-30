<p align="center">
  <img src="docs/images/01-overview-hero.png" alt="The DeepSeek Harness Explorer" width="100%" />
</p>

<p align="center">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white" />
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" />
  <img alt="Mermaid" src="https://img.shields.io/badge/Mermaid-11-FF6A00?style=flat-square&logo=mermaid&logoColor=white" />
  <img alt="Node" src="https://img.shields.io/badge/Node-22-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white" />
  <img alt="Vitest" src="https://img.shields.io/badge/Vitest-3-6E9F3D?style=flat-square&logo=vitest&logoColor=white" />
  <img alt="Playwright" src="https://img.shields.io/badge/Playwright-1.65-2EAD33?style=flat-square&logo=playwright&logoColor=white" />
  <img alt="GitHub Actions" src="https://img.shields.io/badge/CI%2FCD-GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white" />
  <img alt="GitHub Pages" src="https://img.shields.io/badge/Deployed-GitHub_Pages-159957?style=flat-square&logo=githubpages&logoColor=white" />
  <img alt="License" src="https://img.shields.io/badge/License-MIT-8A8A8A?style=flat-square" />
</p>

<h1 align="center">DeepSeek Harness Showcase</h1>

<p align="center">
  <strong>Everything is a plugin. This repository proves it by running one.</strong>
</p>

<p align="center">
  <a href="https://oumacavin.github.io/deepseek-harness-showcase/"><img alt="Live demo" src="https://img.shields.io/badge/Explore_the_live_explorer-22D3EE?style=for-the-badge" /></a>
  <a href="#deployments"><img alt="Deployments" src="https://img.shields.io/badge/Deployment-GitHub_Pages-159957?style=for-the-badge" /></a>
  <a href="#architecture"><img alt="Architecture" src="https://img.shields.io/badge/Architecture-15_Mermaid_diagrams-8B5CF6?style=for-the-badge" /></a>
</p>

---

## Deployments

| Target | Address | How it is produced |
| --- | --- | --- |
| **GitHub Pages (live)** | [oumacavin.github.io/deepseek-harness-showcase](https://oumacavin.github.io/deepseek-harness-showcase/) | The `Deploy the explorer` workflow publishes the static bundle on every push to `main`. |
| **Container** | `http://localhost:8080` | `docker compose up --build` serves the same bundle from nginx. |
| **Local development** | `http://localhost:5173` | `npm run dev` starts the Vite development server with hot reload. |
| **Upstream documentation** | [deepseek-harness.github.io](https://deepseek-harness.github.io/deepseek-harness/) | The official documentation of the project this showcase studies. |

## What this repository is

The live deployment is verified end to end: `scripts/capture-live-deployment.mjs` opens the
published site in a real browser, runs a turn through the simulator and stores the result as
`docs/images/12-live-deployment.png`.


The [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (`dsh`) is an open source agent
harness built on an *everything-is-a-plugin* architecture. Models, tools, sessions, sandboxes, storage,
loops and the user interface are all plugins mounted on a shared context, and every registration a
plugin makes unwinds when it is unloaded.

Reading about that is easy. Demonstrating it is not. This repository turns the architecture into
something you can run:

| Package | What it demonstrates |
| --- | --- |
| [`packages/cordis-lite`](packages/cordis-lite) | A Cordis-style kernel: contexts, a service registry, a typed event bus with five dispatch modes, plugin fibers with dependency injection, and reversible effects. |
| [`packages/dsh-runtime-sim`](packages/dsh-runtime-sim) | The runtime model: the agent loop, the turn and step lifecycle, the three event domains, the shared tool execution pipeline, and the append-only session log. |
| [`packages/dsh-plugin-inspector`](packages/dsh-plugin-inspector) | A real plugin written against the public plugin contract. It observes the runtime and disappears when it is unloaded. |
| [`apps/explorer`](apps/explorer) | The deployed web application. Every interactive lab executes the real packages in your browser. |

The application is a static single page application. There is no server side runtime, no data store
and no API key to configure.

## Screenshots

<details open>
<summary><strong>The deployed explorer</strong></summary>

<p align="center">
  <img src="docs/images/12-live-deployment.png" alt="The live deployment running in a browser" width="100%" />
</p>

<p align="center">
  <img src="docs/images/02-kernel-dispatch-playground.png" alt="The dispatch playground" width="100%" />
</p>

<p align="center">
  <img src="docs/images/04-runtime-turn-timeline.png" alt="The turn timeline" width="100%" />
</p>

<p align="center">
  <img src="docs/images/05-runtime-tool-pipeline.png" alt="The tool execution pipeline" width="100%" />
</p>

</details>

<details>
<summary><strong>Diagrams, authoring and reference</strong></summary>

<p align="center">
  <img src="docs/images/06-diagrams-gallery.png" alt="The diagram gallery" width="100%" />
</p>

<p align="center">
  <img src="docs/images/07-authoring-samples.png" alt="The authoring samples" width="100%" />
</p>

<p align="center">
  <img src="docs/images/09-delivery-pipeline.png" alt="The delivery pipeline" width="100%" />
</p>

</details>

<details>
<summary><strong>Responsive layout and the light theme</strong></summary>

<p align="center">
  <img src="docs/images/10-mobile-overview.png" alt="The mobile layout" width="320" />
  <img src="docs/images/11-light-theme.png" alt="The light theme" width="800" />
</p>

</details>

## Architecture

The diagrams below are embedded from the raw Mermaid files in [`docs/diagrams`](docs/diagrams).
Each `.mmd` file holds pure Mermaid source, so GitHub renders it directly and the explorer renders
the exact same bytes.

<!-- BEGIN SYNCED DIAGRAMS -->

### System context

```mermaid
flowchart LR
  reader["Reader"]
  browser["Web browser"]
  explorer["DeepSeek Harness Explorer<br/>static single page app"]
  pages["GitHub Pages<br/>oumacavin.github.io/deepseek-harness-showcase"]
  repo["GitHub repository<br/>OumaCavin/deepseek-harness-showcase"]
  actions["GitHub Actions<br/>lint, typecheck, test, build"]
  harness["DeepSeek Harness<br/>upstream dsh runtime"]

  reader --> browser
  browser --> pages
  pages --> explorer
  explorer --> repo
  actions --> repo
  actions --> pages
  explorer -. "models the behaviour of" .-> harness
  repo -. "documents the architecture of" .-> harness
```

### The plugin kernel

```mermaid
classDiagram
  class Context {
    +provide(name, value) Disposable
    +get(name) T
    +effect(body, label) Disposable
    +on(event, listener) Disposable
    +emit(event, ...args) void
    +waterfall(event, ...args) any
    +parallel(event, ...args) Promise
    +serial(event, ...args) Promise
    +bail(event, ...args) any
    +plugin(plugin, config) Fiber
    +isolate(name, label) Context
    +extend(meta) Context
    +intercept(name, metadata) Context
  }

  class Service {
    +name string
    +ctx Context
  }

  class EventsService {
    +on(event, listener) Disposable
    +register(event, listener) Disposable
    +emit(event, ...args) void
    +waterfall(event, ...args) any
  }

  class Fiber {
    +name string
    +state FiberState
    +effectLabels string[]
    +ready Promise
    +dispose() Promise
  }

  class LoggerService {
    +info(...args)
    +warn(...args)
    +error(...args)
    +child(name) Logger
  }

  Context *-- EventsService
  Context *-- LoggerService
  Context "1" --> "*" Fiber : owns
  Service --> Context : registers into
  Fiber --> Context : activates in
```

### The turn lifecycle

```mermaid
sequenceDiagram
  participant User
  participant Agent
  participant Driver as Agent loop
  participant Hooks as Hook listeners
  participant Prompt as System prompt
  participant LLM as Model adapter
  participant Tools as Tool registry
  participant Session as Session log
  participant UI as Client

  User->>Agent: followup(content)
  Agent-->>UI: agent/inbox/inserted
  Agent->>Driver: queued work wakes the driver
  Driver-->>UI: agent/status running
  Driver->>Session: turn/start
  Note over Driver,Session: claim the next step input plus one queued message
  Driver->>Prompt: assemble sections and tool schemas
  Driver->>Hooks: agent/pre-step waterfall
  Hooks-->>Driver: reject or enter(messages)
  alt the step is rejected
    Driver->>Session: turn/end
  else the step is entered
    Driver->>Session: step/start
    Driver->>Hooks: agent/request waterfall
    Driver->>LLM: prepareCall(config, signal)
    Driver->>Session: system/message
    Driver->>Session: user/message
    Driver->>Session: request/header
    Note over Driver,Session: derive and freeze the history from the log
    Driver->>LLM: llm/stream waterfall
    LLM-->>Driver: text chunks and tool calls
    Driver-->>UI: agent/assistant-stream chunks
    Driver->>Hooks: agent/request-finish waterfall
    Hooks-->>Driver: keep or retry
    Driver->>Session: assistant/message
    Driver-->>UI: agent/assistant-stream end
    loop for every requested tool call
      Driver->>Session: tool/call
      Driver->>Tools: execute the batch
      Tools->>Session: tool/result
    end
    Driver->>Session: step/end
    opt tools owe another request
      Driver->>Driver: claim the next step input
      Driver->>Hooks: agent/pre-step waterfall
    end
    Driver->>Hooks: agent/turn-stopping serial checkpoint
    Driver->>Session: turn/end
    Driver-->>UI: agent/status idle
  end
```

### The tool execution pipeline

```mermaid
flowchart TD
  model["The assistant message contains a tool call"]
  executor["ctx.tools.execute()<br/>raw batch, agent, tool step, optional logging"]
  call["Session event: tool/call<br/>logged before execution"]
  pre["tools/pre-execute waterfall<br/>hooks, permission, sandbox"]
  approval["ctx.approval one-shot prompt<br/>absent or unanswerable means deny"]
  guards["Registered monotonic guards<br/>deny or abstain, identity protected"]
  denied["Denied or approval refused<br/>the tool body never runs"]
  around["tools/execute waterfall<br/>timeout, retry and metrics around dispatch"]
  body["The registered tool body"]
  fsgate["fs/write-intent or fs/edit-intent<br/>tool file system mutations only"]
  owned["Tool owned session events<br/>todo/write, fs/observed, hook/invoked"]
  project["ToolDefinition.projectContent<br/>execution prepared text and images"]
  post["tools/post-execute waterfall<br/>accept, block, replace, add context"]
  normalized["Pipeline normalization<br/>a snapshot failure becomes isError"]
  finalize["ToolDefinition.finalizeContent<br/>the last content only invariant"]
  final["tools/result notification<br/>the frozen authoritative outcome"]
  result["Session event: tool/result<br/>one model facing outcome"]
  context["Active batch additional contexts<br/>an ordered first in first out queue"]

  model --> executor --> call
  call --> pre
  pre -->|deny| denied
  pre -->|ask| approval
  approval -->|allowed once| guards
  approval -->|rejected or unavailable| denied
  pre -->|allow| guards
  guards -->|allow| around
  guards -->|deny| denied
  guards -.->|throw| normalized
  pre -.->|throw| normalized
  approval -.->|throw| normalized
  denied --> project
  around --> body
  body --> fsgate
  fsgate --> body
  body --> owned
  body --> around
  around --> project
  project --> post
  project -.->|throw| normalized
  around -.->|wrapper throws| normalized
  post -.->|throw| normalized
  post --> finalize
  normalized --> finalize
  finalize --> final
  final --> result
  result --> context
```

### Capability seams

```mermaid
flowchart LR
  subgraph seam["A capability seam"]
    definition["Service definition<br/>the abstract class or registry that owns the ctx key"]
    provider["Service provider<br/>one or more concrete implementations"]
    consumer["Consumer<br/>a model facing tool or another service"]
  end

  definition -->|declares the contract| provider
  provider -->|implements| definition
  consumer -->|injects by name| definition
  definition -->|resolves to| provider

  shell["ctx.shell"] --> definition
  local["dsh-bash-local"] --> provider
  sandbox["dsh-bash-sandbox"] --> provider
  tool["dsh-tool-bash"] --> consumer

  filesystem["ctx.fs"] --> definition
  fsprovider["A remote or local file system provider"] --> provider

  note["One provider swap changes the whole product<br/>because the seam is the only coupling point"]
  definition -.-> note
  provider -.-> note
```

### Continuous integration and delivery

```mermaid
flowchart LR
  push["A push or a pull request"]
  trigger["GitHub Actions trigger"]

  subgraph ci["Continuous integration"]
    install["Install the workspace<br/>npm ci"]
    lint["Lint<br/>typecheck, repository hygiene, commit history"]
    test["Unit tests<br/>kernel, runtime model, plugin"]
    build["Production build<br/>vite build"]
    artifact["Upload the Pages artifact"]
  end

  subgraph deploy["Deployment"]
    gate["Deploy the Pages artifact<br/>actions/deploy-pages"]
    live["The published site<br/>oumacavin.github.io/deepseek-harness-showcase"]
  end

  push --> trigger --> ci
  install --> lint --> test --> build --> artifact
  artifact --> gate --> live
  build --> e2e["End to end suite<br/>Playwright against the production build"]
  e2e --> gate
  lint -->|a failing check| fail["The pipeline stops before deployment"]
  test -->|a failing check| fail
```

<!-- END SYNCED DIAGRAMS -->

### The complete diagram set

Every diagram has its own raw file. They are generated diagrams and hand written diagrams, and all
of them are pure Mermaid without a markdown wrapper.

| # | Diagram | File |
| --- | --- | --- |
| 1 | System context | [`docs/diagrams/01-system-context.mmd`](docs/diagrams/01-system-context.mmd) |
| 2 | Container diagram | [`docs/diagrams/02-container-diagram.mmd`](docs/diagrams/02-container-diagram.mmd) |
| 3 | Plugin kernel | [`docs/diagrams/03-plugin-kernel.mmd`](docs/diagrams/03-plugin-kernel.mmd) |
| 4 | Plugin lifecycle | [`docs/diagrams/04-plugin-lifecycle-sequence.mmd`](docs/diagrams/04-plugin-lifecycle-sequence.mmd) |
| 5 | Event dispatch modes | [`docs/diagrams/05-event-dispatch-modes.mmd`](docs/diagrams/05-event-dispatch-modes.mmd) |
| 6 | Turn lifecycle | [`docs/diagrams/06-turn-lifecycle-sequence.mmd`](docs/diagrams/06-turn-lifecycle-sequence.mmd) |
| 7 | Tool execution pipeline | [`docs/diagrams/07-tool-execution-pipeline.mmd`](docs/diagrams/07-tool-execution-pipeline.mmd) |
| 8 | Capability seams | [`docs/diagrams/08-capability-seams.mmd`](docs/diagrams/08-capability-seams.mmd) |
| 9 | Event domains | [`docs/diagrams/09-event-domains.mmd`](docs/diagrams/09-event-domains.mmd) |
| 10 | Profile boot layers | [`docs/diagrams/10-profile-boot-layers.mmd`](docs/diagrams/10-profile-boot-layers.mmd) |
| 11 | Component graph | [`docs/diagrams/11-showcase-component-graph.mmd`](docs/diagrams/11-showcase-component-graph.mmd) |
| 12 | Continuous integration and delivery | [`docs/diagrams/12-ci-cd-pipeline.mmd`](docs/diagrams/12-ci-cd-pipeline.mmd) |
| 13 | Deployment architecture | [`docs/diagrams/13-deployment-architecture.mmd`](docs/diagrams/13-deployment-architecture.mmd) |
| 14 | Session log derivation | [`docs/diagrams/14-session-log-derivation.mmd`](docs/diagrams/14-session-log-derivation.mmd) |
| 15 | Runtime data model | [`docs/diagrams/15-runtime-data-model.mmd`](docs/diagrams/15-runtime-data-model.mmd) |

## The five ideas worth taking away

1. **The plugin tree is the architecture.** There is no privileged core to patch. Extending the
   harness means mounting a plugin beside the others, and every registration unwinds on unload.
2. **A turn is not a step.** A step is one model request plus the tools it calls. A turn is zero or
   more steps and closes only once nothing is owed, so one user message can cost several requests.
3. **Model visible means logged.** Every model request has to be reconstructable from the session
   log, so a new model visible input becomes a durable session event first.
4. **A seam needs all three roles.** A service definition, a service provider and a consumer. That
   is why swapping one provider changes the behaviour of every consumer.
5. **Absence is a decision.** An approval seam with no human to answer means deny. A missing
   approver must never widen the permission set.

## Quick start

```sh
git clone https://github.com/OumaCavin/deepseek-harness-showcase.git
cd deepseek-harness-showcase
npm install
npm run verify     # typecheck, hygiene audit, commit audit, tests and the production build
npm run dev        # http://localhost:5173
```

### The container deployment

```sh
docker compose up --build
# the explorer is served on http://localhost:8080
```

## Repository layout

```text
apps/explorer            the deployed web application
packages/cordis-lite      the kernel: context, service, events, effects
packages/dsh-runtime-sim  the runtime model: agent loop, tools, session log
packages/dsh-plugin-inspector  a real plugin
docs/diagrams             fifteen raw Mermaid diagrams
docs/images               the screenshots used in this readme
scripts                   the audits and the screenshot capture
e2e                       the Playwright suite
```

## Continuous integration and delivery

Two workflows guard the repository.

| Workflow | Trigger | What it does |
| --- | --- | --- |
| [`ci.yml`](.github/workflows/ci.yml) | every push and pull request | audits the repository content, audits the commit history, typechecks, runs the unit tests, builds the bundle and runs the Playwright suite. |
| [`deploy-pages.yml`](.github/workflows/deploy-pages.yml) | every push to `main` | builds the bundle and publishes it to GitHub Pages. |

### The repository contract

The contract is enforced by scripts, not by convention.

| Rule | Enforcement |
| --- | --- |
| Every commit is authored by `OumaCavin <cavin.otieno012@gmail.com>`. | `npm run check:history` |
| Every commit subject uses `<type>(<scope>): <description>`. | `npm run check:history` |
| No file contains an assistant or vendor signature. | `npm run check:hygiene` |
| No file contains Chinese language characters. | `npm run check:hygiene` |
| The diagrams embedded in this readme match the diagram files. | `npm run check:diagrams` |

```sh
npm run lint            # typecheck + both audits
npm run check:diagrams  # the readme is in sync with docs/diagrams
npm test                # the unit tests
npm run capture:screenshots  # refresh the images in docs/images
```

## A note on scope

The upstream harness is a large TypeScript monorepo that pins its own Node release and package
manager. This repository models the **documented architecture** instead of vendoring the upstream
source, so that the whole thing builds in a browser and stays testable in seconds. It is a teaching
model, not a reimplementation of the product, and it is not affiliated with or endorsed by DeepSeek
AI.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before you open a pull request. The short version: one
logical change per pull request, conventional commit subjects, and a passing `npm run verify`.

## License

[MIT](LICENSE). Copyright (c) 2026 Cavin Otieno.

The DeepSeek Harness project is developed by DeepSeek AI and is licensed separately under the MIT
license as well.

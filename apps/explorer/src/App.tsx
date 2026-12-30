import { useMemo, useState } from 'react'
import {
  ArrowRight,
  Boxes,
  Copy,
  Check,
  ExternalLink,
  FileCode2,
  Layers,
  Network,
  Search,
  TerminalSquare,
} from 'lucide-react'
import { DEPLOYMENT_URL, Footer, NavBar, REPOSITORY_URL, UPSTREAM_URL } from './components/Chrome.tsx'
import { MermaidDiagram } from './components/MermaidDiagram.tsx'
import { CodeBlock } from './components/CodeBlock.tsx'
import { DispatchPlayground, PipelineLab, PluginTreeView, TurnSimulator } from './components/Labs.tsx'
import { diagrams } from './data/diagrams.ts'
import { glossary, headlineStats, insights, packages, snippets } from './data/content.ts'

function Section({
  id,
  eyebrow,
  title,
  description,
  children,
}: {
  id: string
  eyebrow: string
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <section id={id} className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">{eyebrow}</p>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">{title}</h2>
        <p className="mt-3 text-base leading-relaxed text-slate-400">{description}</p>
      </div>
      <div className="mt-10">{children}</div>
    </section>
  )
}

function Overview() {
  return (
    <>
      <div className="relative overflow-hidden">
        <div className="grid-veil pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-20 sm:px-6 sm:pb-24 sm:pt-28">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-300">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                An independent study of the DeepSeek Harness architecture
              </span>
              <h1 className="mt-6 text-4xl font-semibold leading-[1.1] tracking-tight text-slate-50 sm:text-6xl">
                Everything is a plugin.
                <span className="block bg-gradient-to-r from-cyan-300 via-sky-300 to-indigo-300 bg-clip-text text-transparent">
                  Here is what that actually means.
                </span>
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
                DeepSeek Harness builds an agent runtime out of interchangeable plugins on the Cordis
                kernel. This project reverses that idea into a working demonstration: a kernel you can
                run, a runtime you can replay, a plugin you can unload, and the system diagrams that
                explain how the pieces fit.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href={DEPLOYMENT_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-400"
                >
                  Open the deployed explorer
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href={REPOSITORY_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-cyan-500/60 hover:text-cyan-300"
                >
                  <FileCode2 className="h-4 w-4" />
                  Browse the source
                </a>
                <a
                  href={UPSTREAM_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-800 px-5 py-2.5 text-sm text-slate-400 transition-colors hover:text-slate-200"
                >
                  The upstream project
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            <div className="panel rounded-2xl p-5 sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">At a glance</p>
              <dl className="mt-4 grid grid-cols-2 gap-3">
                {headlineStats.map((stat) => (
                  <div key={stat.label} className="rounded-xl border border-slate-800/70 bg-slate-950/50 px-4 py-3">
                    <dt className="text-2xl font-semibold text-cyan-300">{stat.value}</dt>
                    <dd className="mt-1 text-xs leading-snug text-slate-400">{stat.label}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 space-y-2 text-xs text-slate-500">
                <p>
                  <span className="text-slate-300">Kernel</span> — a Cordis-style context, service
                  registry, typed event bus and reversible effects.
                </p>
                <p>
                  <span className="text-slate-300">Runtime</span> — the agent loop, the turn and step
                  lifecycle and the shared tool execution pipeline.
                </p>
                <p>
                  <span className="text-slate-300">Plugin</span> — a real plugin that observes the
                  runtime and disappears when it is unloaded.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-16 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {insights.map((insight) => (
              <article key={insight.title} className="panel rounded-2xl p-5">
                <h3 className="text-sm font-semibold text-slate-100">{insight.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{insight.body}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

function DiagramGallery() {
  const [active, setActive] = useState(diagrams[0].id)
  const [copied, setCopied] = useState(false)
  const current = useMemo(() => diagrams.find((diagram) => diagram.id === active) ?? diagrams[0], [active])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(current.source)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.32fr)_minmax(0,1fr)]">
      <div className="panel max-h-[32rem] overflow-y-auto rounded-2xl p-2">
        {diagrams.map((diagram) => (
          <button
            key={diagram.id}
            type="button"
            onClick={() => setActive(diagram.id)}
            className={
              'block w-full rounded-xl px-3 py-2.5 text-left transition-colors ' +
              (diagram.id === active
                ? 'bg-cyan-400/10 text-cyan-200 ring-1 ring-cyan-400/30'
                : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200')
            }
          >
            <span className="block text-sm font-medium">{diagram.title}</span>
            <span className="mt-0.5 block text-xs leading-snug text-slate-500">{diagram.summary}</span>
          </button>
        ))}
      </div>

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs text-slate-500">{current.file}</p>
          <button
            type="button"
            onClick={copy}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700/70 px-3 py-1.5 text-xs text-slate-300 transition-colors hover:border-cyan-500/60 hover:text-cyan-300"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy the Mermaid source'}
          </button>
        </div>
        <MermaidDiagram source={current.source} title={current.title} />
      </div>
    </div>
  )
}

function Glossary() {
  const [query, setQuery] = useState('')
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return glossary
    return glossary.filter(
      (entry) =>
        entry.term.toLowerCase().includes(needle) ||
        entry.definition.toLowerCase().includes(needle) ||
        entry.group.toLowerCase().includes(needle),
    )
  }, [query])

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.75fr)]">
      <div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search the vocabulary of the harness"
            aria-label="Search the glossary"
            className="w-full rounded-xl border border-slate-800 bg-slate-950/60 py-2.5 pl-9 pr-3 text-sm text-slate-200 placeholder:text-slate-600 focus:border-cyan-500/60 focus:outline-none"
          />
        </div>
        <dl className="mt-4 space-y-2">
          {filtered.map((entry) => (
            <div key={entry.term} className="panel rounded-xl px-4 py-3">
              <dt className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-slate-100">{entry.term}</span>
                <span className="rounded-full border border-slate-700/70 px-2 py-0.5 text-[10px] uppercase tracking-wide text-slate-500">
                  {entry.group}
                </span>
              </dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-slate-400">{entry.definition}</dd>
            </div>
          ))}
          {filtered.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-700/70 px-4 py-8 text-center text-sm text-slate-500">
              No entry matches that search.
            </p>
          ) : null}
        </dl>
      </div>

      <div className="panel rounded-2xl p-5">
        <h3 className="text-base font-semibold text-slate-100">The workspace packages</h3>
        <ul className="mt-4 space-y-3">
          {packages.map((entry) => (
            <li key={entry.name} className="rounded-xl border border-slate-800/70 bg-slate-950/40 px-3 py-2.5">
              <p className="font-mono text-xs text-cyan-300">{entry.name}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-400">{entry.role}</p>
              <p className="mt-1 font-mono text-[11px] text-slate-600">{entry.owns}</p>
            </li>
          ))}
        </ul>
        <div className="mt-5 rounded-xl border border-slate-800/70 bg-slate-950/40 p-4 text-sm leading-relaxed text-slate-400">
          <p className="flex items-center gap-2 font-medium text-slate-200">
            <Network className="h-4 w-4 text-cyan-400" />
            How this connects to the upstream project
          </p>
          <p className="mt-2">
            The upstream harness is a large TypeScript monorepo that requires a specific Node
            release and its own package manager. This showcase models the documented architecture
            instead of vendoring it, so it stays readable, buildable in a browser and testable in
            seconds.
          </p>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <div className="app-shell min-h-screen">
      <NavBar />
      <main>
        <div id="overview">
          <Overview />
        </div>

        <div className="border-t border-slate-800/50 bg-slate-950/30">
          <Section
            id="kernel"
            eyebrow="The kernel"
            title="A context, five dispatch modes and reversible effects"
            description="Cordis gives a plugin three powers: claim a service by name, observe or wrap an event, and install an effect that unwinds on unload. The playground below runs the real kernel, not a recording."
          >
            <div className="grid gap-6">
              <DispatchPlayground />
              <div className="grid gap-6 xl:grid-cols-2">
                <MermaidDiagram source={diagrams[2].source} title="The plugin kernel" />
                <MermaidDiagram source={diagrams[4].source} title="The five dispatch modes" />
              </div>
            </div>
          </Section>
        </div>

        <div className="border-t border-slate-800/50">
          <Section
            id="runtime"
            eyebrow="The runtime"
            title="A turn is a sequence of events, not a single request"
            description="The agent loop owns the durable session log and the live extension points. Replay a turn, then change the policy and watch the tool pipeline react."
          >
            <div className="grid gap-8">
              <PluginTreeView />
              <TurnSimulator />
              <PipelineLab />
              <div className="grid gap-6 xl:grid-cols-2">
                <MermaidDiagram source={diagrams[5].source} title="The turn lifecycle" />
                <MermaidDiagram source={diagrams[6].source} title="The tool execution pipeline" />
              </div>
            </div>
          </Section>
        </div>

        <div className="border-t border-slate-800/50 bg-slate-950/30">
          <Section
            id="diagrams"
            eyebrow="System design"
            title="Every diagram, rendered from the same source"
            description="Each diagram lives in the repository as a raw Mermaid file, so GitHub renders it directly and the explorer renders the exact same source."
          >
            <DiagramGallery />
          </Section>
        </div>

        <div className="border-t border-slate-800/50">
          <Section
            id="authoring"
            eyebrow="Authoring"
            title="Writing a plugin is a small, honest contract"
            description="Declare the services you need, install your behaviour, and let the kernel unwind it. The samples below are the real files in this repository."
          >
            <div className="grid gap-6 lg:grid-cols-2">
              {snippets.map((snippet) => (
                <div key={snippet.title} className="grid gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100">{snippet.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-400">{snippet.summary}</p>
                  </div>
                  <CodeBlock code={snippet.code} language={snippet.language} fileName={snippet.fileName} />
                </div>
              ))}
            </div>
          </Section>
        </div>

        <div className="border-t border-slate-800/50 bg-slate-950/30">
          <Section
            id="reference"
            eyebrow="Reference"
            title="The vocabulary and the packages"
            description="The terms the upstream documentation uses, and the packages in this repository that demonstrate them."
          >
            <Glossary />
          </Section>
        </div>

        <div className="border-t border-slate-800/50">
          <Section
            id="deployment"
            eyebrow="Delivery"
            title="One push, one pipeline, one live site"
            description="Continuous integration checks the types, the repository hygiene and the commit history, then the deployment workflow publishes the static bundle to GitHub Pages."
          >
            <div className="grid gap-6 xl:grid-cols-2">
              <MermaidDiagram source={diagrams[11].source} title="Continuous integration and delivery" />
              <MermaidDiagram source={diagrams[12].source} title="Deployment architecture" />
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                { icon: TerminalSquare, title: 'One command', body: 'npm run verify runs the typecheck, the hygiene audit, the commit audit, the tests and the production build.' },
                { icon: Layers, title: 'Two pipelines', body: 'The continuous integration workflow guards the branch, the deployment workflow publishes the artifact to Pages.' },
                { icon: Boxes, title: 'Static by design', body: 'There is no server side runtime, so the deployed site has no data store and no failure mode beyond a missing file.' },
              ].map((card) => (
                <div key={card.title} className="panel rounded-2xl p-5">
                  <card.icon className="h-5 w-5 text-cyan-400" />
                  <h3 className="mt-3 text-sm font-semibold text-slate-100">{card.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{card.body}</p>
                </div>
              ))}
            </div>
          </Section>
        </div>
      </main>
      <Footer />
    </div>
  )
}

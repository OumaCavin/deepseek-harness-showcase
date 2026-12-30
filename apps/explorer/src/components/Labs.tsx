import { useCallback, useEffect, useMemo, useState } from 'react'
import { Play, RotateCcw, SkipForward, Sparkles, Check, X, ShieldAlert, Terminal } from 'lucide-react'
import { Context } from '@dsh-showcase/cordis-lite'
import { createRuntime, type Runtime } from '@dsh-showcase/dsh-runtime-sim'
import { createHarnessInspector, type InspectorService } from '@dsh-showcase/dsh-plugin-inspector'
import type { EventDomain, TraceEntry } from '@dsh-showcase/dsh-runtime-sim'

const MODES = ['emit', 'waterfall', 'parallel', 'serial', 'bail'] as const

type Mode = (typeof MODES)[number]

interface DispatchResult {
  mode: Mode
  lines: string[]
  outcome: string
}

/** Run a live dispatch on a real context and collect what happened. */
async function runDispatch(mode: Mode, veto: boolean): Promise<DispatchResult> {
  const ctx = Context.create()
  const lines: string[] = []

  ctx.on('tools/pre-execute', (call: { tool?: string }, next?: () => unknown) => {
    lines.push('listener one runs first')
    if (mode === 'waterfall' && call?.tool === 'bash') {
      lines.push('listener one vetoes the chain')
      return 'denied'
    }
    if (mode === 'bail') return 'bailed'
    if (typeof next === 'function') return next()
    return 'allow'
  })

  ctx.on('tools/pre-execute', (_call: unknown, next?: () => unknown) => {
    lines.push('listener two runs second')
    if (typeof next === 'function') return next()
    return 'allow'
  })

  ctx.on('tools/pre-execute', (_call: unknown, next?: () => unknown) => {
    lines.push('listener three runs last')
    if (typeof next === 'function') return next()
    return 'allow'
  })

  const payload = { tool: veto ? 'bash' : 'read_file', arguments: { path: 'README.md' } }
  let outcome = ''

  if (mode === 'emit') {
    ctx.emit('tools/pre-execute', payload)
    outcome = 'every listener ran, the return value is ignored'
  } else if (mode === 'waterfall') {
    const result = ctx.waterfall('tools/pre-execute', payload, () => {
      lines.push('the body runs')
      return 'executed'
    })
    outcome = 'the outermost listener returned: ' + String(result)
  } else if (mode === 'parallel') {
    outcome = 'every listener was awaited'
    await ctx.parallel('tools/pre-execute', payload)
  } else if (mode === 'serial') {
    outcome = 'listeners run in order until one bails'
    await ctx.serial('tools/pre-execute', payload)
  } else {
    const result = ctx.bail('tools/pre-execute', payload)
    outcome = 'the first bail value wins: ' + String(result)
  }

  return { mode, lines, outcome }
}

/** The dispatch mode playground. */
export function DispatchPlayground() {
  const [mode, setMode] = useState<Mode>('waterfall')
  const [veto, setVeto] = useState(false)
  const [result, setResult] = useState<DispatchResult | null>(null)
  const [running, setRunning] = useState(false)

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="panel rounded-2xl p-5">
        <h3 className="text-base font-semibold text-slate-100">Dispatch a real event</h3>
        <p className="mt-1 text-sm text-slate-400">
          Three listeners are registered on a live context. Pick a dispatch mode and watch what the
          kernel actually does.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {MODES.map((candidate) => (
            <button
              key={candidate}
              type="button"
              onClick={() => setMode(candidate)}
              className={
                'rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ' +
                (mode === candidate
                  ? 'border-cyan-400/70 bg-cyan-400/10 text-cyan-300'
                  : 'border-slate-700/70 text-slate-400 hover:border-slate-500 hover:text-slate-200')
              }
            >
              {candidate}
            </button>
          ))}
        </div>
        <label className="mt-4 flex items-start gap-3 rounded-lg border border-slate-800 bg-slate-950/40 p-3">
          <input
            type="checkbox"
            checked={veto}
            onChange={(event) => setVeto(event.target.checked)}
            className="mt-0.5 h-4 w-4 accent-cyan-400"
          />
          <span>
            <span className="block text-sm text-slate-200">Let the first listener veto the call</span>
            <span className="block text-xs text-slate-500">
              In waterfall mode a listener that returns without calling next stops the whole chain.
            </span>
          </span>
        </label>

        <button
          type="button"
          disabled={running}
          onClick={async () => {
            setRunning(true)
            setResult(await runDispatch(mode, veto))
            setRunning(false)
          }}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-400 disabled:opacity-60"
        >
          <Play className="h-4 w-4" />
          Dispatch
        </button>
      </div>

      <div className="panel rounded-2xl p-5">
        <h3 className="text-base font-semibold text-slate-100">What happened</h3>
        {result ? (
          <>
            <ol className="mt-4 space-y-2">
              {result.lines.map((line, index) => (
                <li key={line + index} className="flex items-start gap-2 text-sm text-slate-300">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-slate-700 text-[10px] text-slate-500">
                    {index + 1}
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-cyan-300">
              {result.outcome}
            </p>
          </>
        ) : (
          <p className="mt-4 text-sm text-slate-500">Dispatch an event to see the execution order.</p>
        )}
      </div>
    </div>
  )
}

interface TimelineItem extends Omit<TraceEntry, 'mode'> {
  /** The dispatch mode of the event. */
  mode: string
  /** The position of the item in the timeline. */
  index: number
}

const DOMAIN_STYLE: Record<EventDomain, string> = {
  session: 'border-indigo-400/50 bg-indigo-400/10 text-indigo-200',
  agent: 'border-cyan-400/50 bg-cyan-400/10 text-cyan-200',
  capability: 'border-amber-400/50 bg-amber-400/10 text-amber-200',
}

/** Classify an event name into a domain and a dispatch mode. */
function classify(name: string): { domain: EventDomain; mode: string; durable: boolean } {
  if (name.startsWith('agent/')) {
    let mode = 'waterfall'
    if (name === 'agent/turn-stopping') mode = 'serial'
    else if (name === 'agent/assistant-stream' || name === 'agent/status' || name.startsWith('agent/inbox/')) mode = 'emit'
    return { domain: 'agent', mode, durable: false }
  }
  if (name.startsWith('tools/') || name.startsWith('fs/') || name.startsWith('telemetry/')) {
    const mode = name.includes('execute') ? 'waterfall' : 'emit'
    return { domain: 'capability', mode, durable: false }
  }
  return { domain: 'session', mode: 'emit', durable: true }
}

/** The turn simulator. */
export function TurnSimulator() {
  const [timeline, setTimeline] = useState<TimelineItem[]>([])
  const [cursor, setCursor] = useState(0)
  const [running, setRunning] = useState(false)
  const [answer, setAnswer] = useState('')
  const [snapshot, setSnapshot] = useState<ReturnType<InspectorService['snapshot']> | null>(null)

  const run = useCallback(async () => {
    setRunning(true)
    setCursor(0)
    setAnswer('')
    const runtime: Runtime = await createRuntime({ plugins: [createHarnessInspector()] })
    const collected: TimelineItem[] = []

    const original = runtime.ctx.emit.bind(runtime.ctx)
    runtime.ctx.emit = ((name: string, ...args: unknown[]) => {
      if (name === 'session/event') {
        const payload = args[0] as { type?: string }
        const type = String(payload?.type ?? 'session/event')
        collected.push({ index: collected.length, name: type, domain: 'session', mode: 'emit', durable: true, detail: 'A durable fact appended to the session log.' })
      } else {
        const info = classify(name)
        collected.push({ index: collected.length, name, domain: info.domain, mode: info.mode, durable: false, detail: 'A live extension point.' })
      }
      return original(name, ...args)
    }) as typeof runtime.ctx.emit

    const outcome = await runtime.run('Describe the workspace and explain how the harness is composed.')
    setAnswer(outcome.content)
    // The snapshot is read before the runtime unloads, because unloading the
    // plugin resets the observations it collected.
    setSnapshot(runtime.ctx.get<InspectorService>('inspector').snapshot())
    setTimeline(collected)
    setCursor(collected.length)
    setRunning(false)
    await runtime.dispose()
  }, [])

  useEffect(() => {
    if (!timeline.length || cursor >= timeline.length) return
    const timer = setTimeout(() => setCursor((value) => value + 1), 320)
    return () => clearTimeout(timer)
  }, [cursor, timeline.length])

  const visible = timeline.slice(0, cursor)

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="panel rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-slate-100">Turn timeline</h3>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={run}
              disabled={running}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-3.5 py-1.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-400 disabled:opacity-60"
            >
              {running ? <RotateCcw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              Run a turn
            </button>
            <button
              type="button"
              onClick={() => setCursor((value) => Math.min(value + 1, timeline.length))}
              disabled={cursor >= timeline.length}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3.5 py-1.5 text-sm text-slate-300 transition-colors hover:border-cyan-500/60 disabled:opacity-50"
            >
              <SkipForward className="h-4 w-4" />
              Step
            </button>
            <button
              type="button"
              onClick={() => setCursor(timeline.length)}
              disabled={cursor >= timeline.length}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3.5 py-1.5 text-sm text-slate-300 transition-colors hover:border-cyan-500/60 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              Reveal all
            </button>
          </div>
        </div>

        <div className="mt-4 max-h-96 space-y-1.5 overflow-y-auto pr-1">
          {visible.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-700/70 px-4 py-8 text-center text-sm text-slate-500">
              Run a turn to replay the real event sequence.
            </p>
          ) : null}
          {visible.map((item) => (
            <div
              key={item.index}
              className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800/70 bg-slate-950/50 px-3 py-2"
            >
              <span className="w-6 shrink-0 text-right font-mono text-[11px] text-slate-600">{item.index + 1}</span>
              <span className="font-mono text-xs text-slate-200">{item.name}</span>
              <span className={'rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wide ' + DOMAIN_STYLE[item.domain]}>
                {item.domain}
              </span>
              <span className="rounded-full border border-slate-700/70 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                {item.mode}
              </span>
              {item.durable ? (
                <span className="ml-auto text-[10px] uppercase tracking-wide text-slate-500">durable</span>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-4">
        <div className="panel rounded-2xl p-5">
          <h3 className="text-base font-semibold text-slate-100">Final answer</h3>
          <p className="mt-2 min-h-16 text-sm leading-relaxed text-slate-300">
            {answer || 'The answer of the simulated turn appears here.'}
          </p>
        </div>
        <div className="panel rounded-2xl p-5">
          <h3 className="text-base font-semibold text-slate-100">What the plugin observed</h3>
          {snapshot ? (
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-400">Durable events</dt>
                <dd className="font-mono text-slate-200">{snapshot.sessionEvents}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-400">Tool calls</dt>
                <dd className="font-mono text-slate-200">{snapshot.toolCalls.length}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-400">Last agent status</dt>
                <dd className="font-mono text-slate-200">{snapshot.agentStatus}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-3 text-sm text-slate-500">The inspector plugin publishes this snapshot after a turn.</p>
          )}
        </div>
      </div>
    </div>
  )
}

interface PipelineStage {
  name: string
  outcome: 'passed' | 'denied' | 'skipped'
  detail: string
}

/** The tool pipeline laboratory. */
export function PipelineLab() {
  const [approval, setApproval] = useState<'allow' | 'deny'>('allow')
  const [veto, setVeto] = useState(false)
  const [stages, setStages] = useState<PipelineStage[]>([])
  const [result, setResult] = useState('')

  const run = useCallback(async () => {
    const collected: PipelineStage[] = []
    const runtime = await createRuntime({ approval })
    runtime.ctx.on('tools/pre-execute', (call: { tool?: string }, next?: () => unknown) => {
      if (veto) {
        collected.push({ name: 'tools/pre-execute', outcome: 'denied', detail: 'A policy listener vetoed the call before the tool body.' })
        return 'deny'
      }
      collected.push({ name: 'tools/pre-execute', outcome: 'passed', detail: 'The pre-execute waterfall allowed the call.' })
      return typeof next === 'function' ? next() : 'allow'
    })
    runtime.ctx.on('tools/approval', (answer: { decision?: string }) => {
      collected.push({
        name: 'ctx.approval',
        outcome: answer.decision === 'allow' ? 'passed' : 'denied',
        detail: 'The one-shot approval prompt returned ' + String(answer.decision) + '.',
      })
    })
    runtime.ctx.on('tools/execute', (_call: unknown, next?: () => unknown) => {
      collected.push({ name: 'tools/execute', outcome: 'passed', detail: 'The around dispatch wrapper invoked the tool body.' })
      return typeof next === 'function' ? next() : undefined
    })
    runtime.ctx.on('tools/post-execute', (_call: unknown, next?: () => unknown) => {
      collected.push({ name: 'tools/post-execute', outcome: 'passed', detail: 'The post-execute waterfall accepted the result.' })
      return typeof next === 'function' ? next() : undefined
    })
    runtime.ctx.on('tools/result', (outcome: { result?: { content?: string; isError?: boolean } }) => {
      collected.push({
        name: 'tools/result',
        outcome: outcome.result?.isError ? 'denied' : 'passed',
        detail: 'The authoritative outcome was published to live listeners.',
      })
      setResult(String(outcome.result?.content ?? ''))
    })

    await runtime.run('Read the workspace file.')
    setStages(collected)
    await runtime.dispose()
  }, [approval, veto])

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
      <div className="panel rounded-2xl p-5">
        <h3 className="text-base font-semibold text-slate-100">Configure the policy</h3>
        <p className="mt-1 text-sm text-slate-400">
          The pipeline order never changes. The policy decides how far a call travels through it.
        </p>

        <div className="mt-4 space-y-3">
          <label className="flex items-start gap-3 rounded-lg border border-slate-800 bg-slate-950/40 p-3">
            <input
              type="checkbox"
              checked={veto}
              onChange={(event) => setVeto(event.target.checked)}
              className="mt-0.5 h-4 w-4 accent-cyan-400"
            />
            <span>
              <span className="block text-sm text-slate-200">Veto in the pre-execute waterfall</span>
              <span className="block text-xs text-slate-500">The listener returns without calling next, so the chain stops.</span>
            </span>
          </label>
          <label className="flex items-start gap-3 rounded-lg border border-slate-800 bg-slate-950/40 p-3">
            <input
              type="checkbox"
              checked={approval === 'allow'}
              onChange={(event) => setApproval(event.target.checked ? 'allow' : 'deny')}
              className="mt-0.5 h-4 w-4 accent-cyan-400"
            />
            <span>
              <span className="block text-sm text-slate-200">The human approves the call</span>
              <span className="block text-xs text-slate-500">An absent or unanswerable approver always means deny.</span>
            </span>
          </label>
        </div>

        <button
          type="button"
          onClick={run}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-400"
        >
          <Terminal className="h-4 w-4" />
          Run the pipeline
        </button>
      </div>

      <div className="panel rounded-2xl p-5">
        <h3 className="text-base font-semibold text-slate-100">Pipeline stages</h3>
        {stages.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Run the pipeline to see the stages the call visited.</p>
        ) : (
          <ol className="mt-3 space-y-2">
            {stages.map((stage, index) => (
              <li key={stage.name + index} className="flex items-start gap-3 rounded-lg border border-slate-800/70 bg-slate-950/40 px-3 py-2">
                {stage.outcome === 'passed' ? (
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <X className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                )}
                <div>
                  <p className="font-mono text-xs text-slate-200">{stage.name}</p>
                  <p className="text-xs text-slate-500">{stage.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
        {result ? (
          <div className="mt-4 rounded-lg border border-amber-400/30 bg-amber-400/5 px-3 py-2">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-amber-300">
              <ShieldAlert className="h-3.5 w-3.5" />
              The model facing outcome
            </div>
            <p className="mt-1 whitespace-pre-wrap text-sm text-slate-300">{result}</p>
          </div>
        ) : null}
      </div>
    </div>
  )
}

/** The plugin tree overview. */
export function PluginTreeView() {
  const [rows, setRows] = useState<{ name: string; services: string[] }[]>([])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const runtime = await createRuntime({ plugins: [createHarnessInspector()] })
      if (!cancelled) {
        setRows(runtime.contributions.map((contribution) => ({ name: contribution.name, services: contribution.services })))
      }
      await runtime.dispose()
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="panel rounded-2xl p-5">
      <h3 className="text-base font-semibold text-slate-100">The booted plugin tree</h3>
      <p className="mt-1 text-sm text-slate-400">
        These are the plugins a real runtime mounts, and the services each one contributes.
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.name} className="rounded-xl border border-slate-800/70 bg-slate-950/40 px-3 py-2.5">
            <p className="font-mono text-xs text-cyan-300">{row.name}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {row.services.length ? (
                row.services.map((service) => (
                  <span key={service} className="rounded-full border border-slate-700/70 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                    ctx.{service}
                  </span>
                ))
              ) : (
                <span className="text-[11px] text-slate-600">no service, listeners only</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

import { useEffect, useId, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { initializeMermaid, renderMermaid } from '../lib/mermaid.ts'

interface MermaidDiagramProps {
  source: string
  title?: string
}

/**
 * Render a Mermaid diagram.
 *
 * The component renders the diagram into an isolated SVG and falls back to
 * the raw source when the parser rejects it, so a broken diagram is visible
 * instead of silently disappearing.
 */
export function MermaidDiagram({ source, title }: MermaidDiagramProps) {
  const reactId = useId()
  const [svg, setSvg] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    const dark = document.body.dataset.theme !== 'light'
    initializeMermaid(dark)
    const id = 'mermaid-' + reactId.replace(/[^a-zA-Z0-9]/g, '')
    renderMermaid(source, id)
      .then((markup) => {
        if (!cancelled) {
          setSvg(markup)
          setError('')
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause))
      })
    return () => {
      cancelled = true
    }
  }, [source, reactId])

  if (error) {
    return (
      <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4">
        <div className="flex items-center gap-2 text-amber-300">
          <AlertTriangle className="h-4 w-4" />
          <span className="text-sm font-medium">The diagram could not be rendered</span>
        </div>
        <pre className="mt-2 overflow-x-auto text-xs text-amber-200/80">{error}</pre>
      </div>
    )
  }

  if (!svg) {
    return (
      <div className="grid h-48 place-items-center rounded-xl border border-slate-800/70 bg-slate-950/40 text-sm text-slate-500">
        Rendering the diagram…
      </div>
    )
  }

  return (
    <figure className="panel rounded-2xl p-3 sm:p-5">
      {title ? <figcaption className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-500">{title}</figcaption> : null}
      <div className="mermaid-host" dangerouslySetInnerHTML={{ __html: svg }} />
    </figure>
  )
}

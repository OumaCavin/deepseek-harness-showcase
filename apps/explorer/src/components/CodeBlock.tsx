interface CodeBlockProps {
  code: string
  language?: string
  fileName?: string
}

/** A copyable code block. */
export function CodeBlock({ code, language = 'ts', fileName }: CodeBlockProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-800/80 bg-slate-950/80">
      <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-2">
        <span className="font-mono text-xs text-slate-400">{fileName ?? language}</span>
        <span className="rounded-full border border-slate-700/70 px-2 py-0.5 text-[10px] uppercase tracking-wider text-slate-500">
          {language}
        </span>
      </div>
      <pre className="overflow-x-auto px-4 py-3 text-[13px] leading-relaxed">
        <code className="font-mono text-slate-200">{code}</code>
      </pre>
    </div>
  )
}

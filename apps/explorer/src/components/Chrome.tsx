import { useEffect, useState } from 'react'
import { Github, Menu, Moon, Sun, X } from 'lucide-react'

/** The sections of the single page application. */
export const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'kernel', label: 'Kernel' },
  { id: 'runtime', label: 'Runtime' },
  { id: 'diagrams', label: 'Diagrams' },
  { id: 'authoring', label: 'Authoring' },
  { id: 'reference', label: 'Reference' },
]

/** The link to the repository. */
export const REPOSITORY_URL = 'https://github.com/OumaCavin/deepseek-harness-showcase'

/** The link to the deployed site. */
export const DEPLOYMENT_URL = 'https://oumacavin.github.io/deepseek-harness-showcase/'

/** The link to the upstream project. */
export const UPSTREAM_URL = 'https://github.com/deepseek-ai/deepseek-harness'

/** Read the active color scheme from the document. */
function readTheme(): 'dark' | 'light' {
  if (typeof document === 'undefined') return 'dark'
  return document.body.dataset.theme === 'light' ? 'light' : 'dark'
}

/** The sticky navigation bar. */
export function NavBar() {
  const [theme, setTheme] = useState<'dark' | 'light'>(readTheme)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('overview')

  useEffect(() => {
    const update = () => {
      const offset = 140
      let current = SECTIONS[0].id
      for (const section of SECTIONS) {
        const element = document.getElementById(section.id)
        if (element && element.getBoundingClientRect().top <= offset) current = section.id
      }
      setActive(current)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.body.dataset.theme = next
    setTheme(next)
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/60 bg-slate-950/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <a href="#overview" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-cyan-400 to-indigo-500 text-slate-950">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M4 7h16M4 12h10M4 17h13" strokeLinecap="round" />
            </svg>
          </span>
          <span className="hidden sm:inline">Harness Explorer</span>
        </a>

        <nav className="ml-4 hidden items-center gap-1 lg:flex">
          {SECTIONS.map((section) => (
            <a
              key={section.id}
              href={'#' + section.id}
              className={
                'rounded-lg px-3 py-1.5 text-sm transition-colors ' +
                (active === section.id
                  ? 'bg-slate-800/80 text-cyan-300'
                  : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-100')
              }
            >
              {section.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <a
            href={REPOSITORY_URL}
            target="_blank"
            rel="noreferrer"
            aria-label="Open the repository"
            className="hidden rounded-lg border border-slate-700/70 px-3 py-1.5 text-sm text-slate-300 transition-colors hover:border-cyan-500/60 hover:text-cyan-300 sm:inline-flex sm:items-center sm:gap-2"
          >
            <Github className="h-4 w-4" />
            Source
          </a>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle the color scheme"
            className="grid h-9 w-9 place-items-center rounded-lg border border-slate-700/70 text-slate-300 transition-colors hover:border-cyan-500/60 hover:text-cyan-300"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label="Toggle the navigation"
            aria-expanded={open}
            className="grid h-9 w-9 place-items-center rounded-lg border border-slate-700/70 text-slate-300 lg:hidden"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open ? (
        <nav className="border-t border-slate-800/60 bg-slate-950/95 px-4 py-3 lg:hidden">
          <div className="mx-auto grid max-w-7xl gap-1">
            {SECTIONS.map((section) => (
              <a
                key={section.id}
                href={'#' + section.id}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-slate-800/60"
              >
                {section.label}
              </a>
            ))}
            <a
              href={REPOSITORY_URL}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-slate-800/60"
            >
              Source repository
            </a>
          </div>
        </nav>
      ) : null}
    </header>
  )
}

/** The page footer. */
export function Footer() {
  return (
    <footer className="border-t border-slate-800/60 bg-slate-950/60">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-md">
            <p className="text-sm font-semibold text-slate-100">DeepSeek Harness Showcase</p>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              An independent, teaching model of the DeepSeek Harness plugin architecture. It is not
              affiliated with or endorsed by DeepSeek AI.
            </p>
          </div>
          <div className="grid gap-2 text-sm">
            <a href={REPOSITORY_URL} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-cyan-300">
              Repository
            </a>
            <a href={DEPLOYMENT_URL} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-cyan-300">
              Deployment
            </a>
            <a href={UPSTREAM_URL} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-cyan-300">
              Upstream project
            </a>
          </div>
        </div>
        <p className="mt-8 text-xs text-slate-500">
          Written and maintained by Cavin Otieno. Released under the MIT license.
        </p>
      </div>
    </footer>
  )
}

import mermaid from 'mermaid'

let activeTheme: 'dark' | 'default' | null = null

/**
 * Initialize Mermaid for the active color scheme.
 *
 * @param dark - Whether the dark color scheme is active.
 */
export function initializeMermaid(dark: boolean): void {
  const theme = dark ? 'dark' : 'default'
  if (activeTheme === theme) return
  activeTheme = theme
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme,
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
    flowchart: { curve: 'basis', htmlLabels: true },
    sequence: { actorMargin: 56, width: 170 },
    class: { padding: 12 },
  })
}

/**
 * Render a Mermaid diagram to SVG markup.
 *
 * @param code - The raw Mermaid source.
 * @param id - A unique identifier for the render pass.
 * @returns The SVG markup.
 * @throws When the source cannot be parsed.
 */
export async function renderMermaid(code: string, id: string): Promise<string> {
  const result = await mermaid.render(id, code)
  return result.svg
}

#!/usr/bin/env node
/**
 * Keep the diagrams embedded in the readme in sync with the diagram files.
 *
 * The raw Mermaid files under 'docs/diagrams' are the single source of truth.
 * The readme embeds a subset of them, and this script rewrites the embedded
 * block. Continuous integration runs the script in check mode, so a diagram
 * change without a readme update fails the pipeline.
 */

import { readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repositoryRoot = resolve(here, '..')
const diagramDirectory = resolve(repositoryRoot, 'docs/diagrams')
const readmePath = resolve(repositoryRoot, 'README.md')

const BEGIN_MARKER = '<!-- BEGIN SYNCED DIAGRAMS -->'
const END_MARKER = '<!-- END SYNCED DIAGRAMS -->'

/** The diagrams embedded in the readme, in reading order. */
const EMBEDDED = [
  { file: '01-system-context.mmd', title: 'System context' },
  { file: '03-plugin-kernel.mmd', title: 'The plugin kernel' },
  { file: '06-turn-lifecycle-sequence.mmd', title: 'The turn lifecycle' },
  { file: '07-tool-execution-pipeline.mmd', title: 'The tool execution pipeline' },
  { file: '08-capability-seams.mmd', title: 'Capability seams' },
  { file: '12-ci-cd-pipeline.mmd', title: 'Continuous integration and delivery' },
]

/** Build the embedded block. */
async function buildBlock() {
  const available = new Set(await readdir(diagramDirectory))
  const blocks = []
  for (const entry of EMBEDDED) {
    if (!available.has(entry.file)) continue
    const source = (await readFile(resolve(diagramDirectory, entry.file), 'utf8')).trimEnd()
    blocks.push('### ' + entry.title + '\n\n```mermaid\n' + source + '\n```\n')
  }
  return BEGIN_MARKER + '\n\n' + blocks.join('\n') + '\n' + END_MARKER
}

/** Run the synchronisation. */
async function main() {
  const readme = await readFile(readmePath, 'utf8')
  const begin = readme.indexOf(BEGIN_MARKER)
  const end = readme.indexOf(END_MARKER)
  if (begin < 0 || end < 0) {
    console.error('The readme does not contain the diagram markers.')
    process.exit(1)
  }
  const block = await buildBlock()
  const next = readme.slice(0, begin) + block + readme.slice(end + END_MARKER.length)
  if (process.argv.includes('--check')) {
    if (next !== readme) {
      console.error('The diagrams embedded in the readme are out of date. Run npm run sync:diagrams.')
      process.exit(1)
    }
    console.log('The diagrams embedded in the readme are up to date.')
    return
  }
  await writeFile(readmePath, next)
  console.log('The diagrams embedded in the readme are up to date.')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})

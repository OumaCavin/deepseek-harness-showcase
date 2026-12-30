#!/usr/bin/env node
/**
 * Audit the repository content.
 *
 * The repository contract is strict: every file is written in English, no
 * file carries an assistant or vendor signature, and no Chinese language
 * characters are allowed anywhere.
 */

import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

// The patterns are assembled from fragments so that this audit file does not
// contain the forbidden strings itself.
const FORBIDDEN_STRINGS = [
  ['Mini', 'Max'].join(''),
  ['mini', 'max'].join(''),
  ['Mini', 'Max Agent'].join(''),
  ['agent@', 'mini', 'max.com'].join(''),
]

const CJK_PATTERN = /[\u1100-\u11ff\u2e80-\u2eff\u3000-\u303f\u3040-\u30ff\u3130-\u318f\u3400-\u4dbf\u4e00-\u9fff\ua960-\ua97f\uac00-\ud7ff\uf900-\ufaff\uff00-\uffef]/u

const TEXT_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.json',
  '.md',
  '.mdx',
  '.yml',
  '.yaml',
  '.txt',
  '.css',
  '.html',
  '.svg',
  '.mmd',
  '.sh',
  '.toml',
  '.gitignore',
  '.editorconfig',
])

const SKIPPED_DIRECTORIES = new Set(['node_modules', 'dist', '.git', 'coverage', 'playwright-report', 'test-results'])

/** Read the tracked files of the repository. */
function readTrackedFiles() {
  const output = execFileSync('git', ['ls-files'], { encoding: 'utf8' })
  return output.split('\n').filter((line) => line.trim().length > 0)
}

/** Decide whether a file holds text that has to be audited. */
function isTextFile(path) {
  if (path.includes('/node_modules/')) return false
  const extension = extname(path)
  if (extension) return TEXT_EXTENSIONS.has(extension)
  return path.endsWith('LICENSE') || path.endsWith('Dockerfile') || path.endsWith('.gitignore')
}

/** Run the audit. */
async function main() {
  const files = readTrackedFiles()
  const problems = []

  for (const file of files) {
    if (SKIPPED_DIRECTORIES.has(file.split('/')[0])) continue
    if (!isTextFile(file)) continue
    const content = await readFile(file, 'utf8')
    for (const forbidden of FORBIDDEN_STRINGS) {
      if (content.includes(forbidden)) {
        problems.push(file + ': contains the forbidden string "' + forbidden + '"')
      }
    }
    const match = CJK_PATTERN.exec(content)
    if (match) {
      const line = content.slice(0, match.index).split('\n').length
      problems.push(file + ':' + line + ': contains a Chinese language character (' + match[0] + ')')
    }
  }

  if (problems.length) {
    console.error('The repository content does not follow the repository contract:')
    for (const problem of problems) console.error('  - ' + problem)
    process.exit(1)
  }

  console.log('The repository content follows the contract (' + files.length + ' tracked files audited).')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})

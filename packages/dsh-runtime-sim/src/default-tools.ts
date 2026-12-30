/**
 * The default tools of the runtime.
 *
 * The tools are deliberately harmless: they read a small in-memory workspace
 * so that the whole turn lifecycle can run without touching the file system.
 */

import type { Context } from '@dsh-showcase/cordis-lite'
import type { ToolDefinition, ToolResult } from './tools.ts'

/** The in-memory workspace the default tools read. */
export const DEFAULT_WORKSPACE: Record<string, string> = {
  'README.md': '# DeepSeek Harness Showcase\n\nEvery capability is a plugin.',
  'src/index.ts': 'export const answer = 42\n',
  'docs/architecture.md': '# Architecture\n\nThe plugin tree is the architecture.\n',
}

/**
 * Build the default tool set of the runtime.
 *
 * @returns The tool definitions.
 */
export function defaultTools(): ToolDefinition[] {
  const readFile: ToolDefinition = {
    name: 'read_file',
    description: 'Read a file from the workspace.',
    parameters: {
      type: 'object',
      properties: { path: { type: 'string' } },
      required: ['path'],
    },
    requiresApproval: true,
    async execute(args, _ctx: Context): Promise<ToolResult> {
      const path = String(args.path ?? '')
      const content = DEFAULT_WORKSPACE[path]
      if (content === undefined) {
        return { content: 'File not found: ' + path, isError: true }
      }
      return { content, metadata: { path, bytes: content.length } }
    },
    finalizeContent(result) {
      return { ...result, content: result.content.trimEnd() }
    },
  }

  const listFiles: ToolDefinition = {
    name: 'list_files',
    description: 'List the files of the workspace.',
    parameters: { type: 'object', properties: {} },
    async execute(): Promise<ToolResult> {
      return { content: Object.keys(DEFAULT_WORKSPACE).join('\n') }
    },
  }

  return [readFile, listFiles]
}

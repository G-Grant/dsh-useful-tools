/** Read-only git discovery: list existing linked worktrees for a directory. */

import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { realpath } from 'node:fs/promises'
import { resolve } from 'node:path'

export interface ExecResult {
  code: number
  stdout: string
  stderr: string
}

/** Injectable process seam; a non-zero exit is a normal result. */
export type Exec = (file: string, args: readonly string[], options: { cwd: string; timeoutMs?: number }) => Promise<ExecResult>

export const GIT_TIMEOUT_MS = 20_000

export const childProcessExec: Exec = (file, args, options) => new Promise((resolvePromise) => {
  execFile(file, args, {
    cwd: options.cwd,
    encoding: 'utf8',
    timeout: options.timeoutMs ?? GIT_TIMEOUT_MS,
    windowsHide: true,
    maxBuffer: 8 * 1024 * 1024,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  }, (error, stdout, stderr) => {
    resolvePromise({
      code: error === null ? 0 : typeof error.code === 'number' ? error.code : 1,
      stdout: stdout ?? '',
      stderr: stderr ?? '',
    })
  })
})

async function gitMaybe(exec: Exec, cwd: string, args: readonly string[]): Promise<string | undefined> {
  const result = await exec('git', args, { cwd })
  return result.code === 0 ? result.stdout : undefined
}

async function canon(path: string): Promise<string> {
  try {
    return await realpath(path)
  } catch {
    return resolve(path)
  }
}

export interface WorktreeRecord {
  path: string
  bare: boolean
  prunable: boolean
}

/** Parse `git worktree list --porcelain` blocks. */
export function parseWorktreeList(text: string): WorktreeRecord[] {
  const records: WorktreeRecord[] = []
  for (const block of text.split(/\r?\n\r?\n/)) {
    const lines = block.split(/\r?\n/).filter(line => line !== '')
    const head = lines.find(line => line.startsWith('worktree '))
    if (head === undefined) continue
    records.push({
      path: head.slice('worktree '.length),
      bare: lines.includes('bare'),
      prunable: lines.some(line => line === 'prunable' || line.startsWith('prunable ')),
    })
  }
  return records
}

async function probeRepo(exec: Exec, cwd: string): Promise<WorktreeRecord[] | undefined> {
  if (!existsSync(cwd)) return undefined
  const top = await gitMaybe(exec, cwd, ['rev-parse', '--show-toplevel'])
  if (top === undefined || top.trim() === '') return undefined
  const listing = await gitMaybe(exec, cwd, ['worktree', 'list', '--porcelain'])
  if (listing === undefined) return undefined
  const records = parseWorktreeList(listing)
  const first = records[0]
  return first === undefined || first.bare ? undefined : records
}

/**
 * List existing linked worktrees of every repository behind the given paths.
 * Worktrees created outside this plugin are included; missing, bare, prunable
 * and non-git directories are skipped.
 */
export async function listLinkedWorktrees(exec: Exec, paths: readonly string[]): Promise<string[]> {
  const worktrees: string[] = []
  const seenRepos = new Set<string>()
  const seenPaths = new Set<string>()
  for (const path of paths) {
    const records = await probeRepo(exec, path)
    if (records === undefined) continue
    const repoKey = await canon(records[0]!.path)
    if (seenRepos.has(repoKey)) continue
    seenRepos.add(repoKey)
    for (const record of records.slice(1)) {
      if (record.bare || record.prunable || !existsSync(record.path)) continue
      const key = await canon(record.path)
      if (seenPaths.has(key)) continue
      seenPaths.add(key)
      worktrees.push(record.path)
    }
  }
  return worktrees
}

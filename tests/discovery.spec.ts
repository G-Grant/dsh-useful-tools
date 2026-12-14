import { mkdirSync, realpathSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { childProcessExec, listLinkedWorktrees } from '../src/git.js'
import { registerWorktreeWorkspaces, type WorkspaceRegistrar } from '../src/discover-worktrees.js'
import { cleanupSandbox, makeRepo, sh } from './helpers.js'

afterAll(cleanupSandbox)

const exec = childProcessExec

describe('listLinkedWorktrees', () => {
  it('discovers all existing linked worktrees, including ones outside the plugin pool', async () => {
    const repo = makeRepo('discover')
    const pooled = join(repo, '.agents', 'worktrees', 'dsh-12345678-abcd')
    mkdirSync(dirname(pooled), { recursive: true })
    sh(repo, 'worktree', 'add', '-b', 'pooled-branch', pooled)

    const external = join(makeRepo('external-parent'), 'manual-checkout')
    sh(repo, 'worktree', 'add', '-b', 'external-branch', external)

    const gone = join(repo, '.agents', 'worktrees', 'dsh-gone')
    sh(repo, 'worktree', 'add', '-b', 'gone-branch', gone)
    rmSync(gone, { recursive: true, force: true })

    expect((await listLinkedWorktrees(exec, [repo])).sort()).toEqual([external, pooled].sort())
    expect((await listLinkedWorktrees(exec, [pooled, repo, '/definitely/not/here'])).sort()).toEqual([external, pooled].sort())
  })
})

describe('registerWorktreeWorkspaces', () => {
  it('registers missing worktrees once and leaves existing Workspaces alone', async () => {
    const repo = makeRepo('register')
    const pooled = join(repo, '.agents', 'worktrees', 'dsh-12345678-abcd')
    mkdirSync(dirname(pooled), { recursive: true })
    sh(repo, 'worktree', 'add', '-b', 'pooled-branch', pooled)
    const external = join(makeRepo('external-parent'), 'manual-checkout')
    sh(repo, 'worktree', 'add', '-b', 'external-branch', external)

    const paths = new Set([realpathSync(repo)])
    const created: string[] = []
    const registry: WorkspaceRegistrar = {
      list: () => [...paths].map(path => ({ path })),
      resolveByPath: async path => paths.has(realpathSync(path)) ? { path } : undefined,
      create: async path => {
        const canonical = realpathSync(path)
        paths.add(canonical)
        created.push(canonical)
        return { path: canonical }
      },
    }

    expect((await registerWorktreeWorkspaces(exec, registry)).sort()).toEqual([external, pooled].sort())
    expect((await registerWorktreeWorkspaces(exec, registry))).toEqual([])
    expect(created.sort()).toEqual([external, pooled].sort())
  })
})

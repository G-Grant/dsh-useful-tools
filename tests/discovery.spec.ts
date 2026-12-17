import { mkdirSync, realpathSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { childProcessExec, listLinkedWorktrees } from '../src/git.js'
import {
  reconcileWorkspaceSessions,
  registerCreatedWorktreeWorkspace,
  registerWorktreeWorkspaces,
  type SessionWorkspaceSource,
  type SessionWorkingDirectory,
  type WorkspaceRegistrar,
} from '../src/discover-worktrees.js'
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

  it('registers a Workspace from a committed Worktree creation record', async () => {
    const path = join(makeRepo('event'), 'checkout')
    const created: string[] = []
    const attached: string[] = []
    const workspace = { path, attachSession: async (sessionId: string) => attached.push(sessionId) }
    const registry: WorkspaceRegistrar = {
      list: () => [],
      resolveByPath: async candidate => created.includes(candidate) ? workspace : undefined,
      create: async candidate => {
        created.push(candidate)
        return workspace
      },
    }

    const session = { id: 'session-event' }
    expect(await registerCreatedWorktreeWorkspace(session, { type: 'plugin:worktree/created', data: { path } }, registry)).toBe(true)
    expect(await registerCreatedWorktreeWorkspace(session, { type: 'plugin:worktree/created', data: { path } }, registry)).toBe(false)
    expect(await registerCreatedWorktreeWorkspace(session, { type: 'turn/start', data: { path } }, registry)).toBe(false)
    expect(created).toEqual([path])
    expect(attached).toEqual(['session-event', 'session-event'])
  })

  it('reconciles existing Session cwd values into registered Workspaces', async () => {
    const repo = makeRepo('reconcile')
    const attached: string[] = []
    const registry: WorkspaceRegistrar = {
      list: () => [],
      resolveByPath: async path => path === repo ? { attachSession: async (id: string) => attached.push(id) } : undefined,
      create: async path => ({ path }),
    }
    const sessions: SessionWorkspaceSource = {
      list: () => [{ id: 'session-root' }, { id: 'session-missing' }],
    }
    const workingDirectory: SessionWorkingDirectory = {
      get: session => session.id === 'session-root' ? repo : join(repo, 'missing'),
    }

    await reconcileWorkspaceSessions(sessions, workingDirectory, registry)
    expect(attached).toEqual(['session-root'])
  })
})

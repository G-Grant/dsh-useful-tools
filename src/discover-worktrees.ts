/** Register existing project worktrees as Workspaces at host startup. */

import { listLinkedWorktrees, type Exec } from './git.js'

/** The subset of the host WorkspaceRegistry used here. */
export interface WorkspaceRegistrar {
  list(): readonly { path: string }[]
  resolveByPath(path: string): Promise<unknown>
  create(path: string): Promise<unknown>
}

interface WorkspaceWithSessionAttachment {
  attachSession(sessionId: string): Promise<void>
}

export interface SessionWorkspaceRecord {
  id: string
}

export interface SessionWorkspaceSource {
  list(): readonly SessionWorkspaceRecord[]
}

export interface SessionWorkingDirectory {
  get(session: SessionWorkspaceRecord): string
}

/** Register one canonical path when the host does not already know it. */
export async function registerWorkspacePath(path: string, registry: WorkspaceRegistrar): Promise<boolean> {
  if (path.length === 0 || await registry.resolveByPath(path) !== undefined) return false
  await registry.create(path)
  return true
}

/** Register the path carried by a Worktree creation record. */
export async function registerCreatedWorktreeWorkspace(
  session: unknown,
  event: unknown,
  registry: WorkspaceRegistrar,
): Promise<boolean> {
  const path = createdWorktreePath(event)
  const sessionId = sessionIdOf(session)
  if (path === undefined || sessionId === undefined) return false
  const existing = await registry.resolveByPath(path)
  const workspace = existing ?? await registry.create(path)
  if (isWorkspaceWithSessionAttachment(workspace)) await workspace.attachSession(sessionId)
  return existing === undefined
}

/** Attach every persisted or live Session whose cwd belongs to a registered Workspace. */
export async function reconcileWorkspaceSessions(
  sessions: SessionWorkspaceSource,
  workingDirectory: SessionWorkingDirectory,
  registry: WorkspaceRegistrar,
): Promise<void> {
  for (const session of sessions.list()) {
    try {
      const path = workingDirectory.get(session)
      const workspace = await registry.resolveByPath(path)
      if (isWorkspaceWithSessionAttachment(workspace)) await workspace.attachSession(session.id)
    } catch {
      // A stale or inaccessible Session cwd must not block the remaining memberships.
    }
  }
}

/**
 * Register every existing linked worktree of the registered Workspaces.
 * @returns the paths whose Workspace registration was newly created.
 */
export async function registerWorktreeWorkspaces(exec: Exec, registry: WorkspaceRegistrar): Promise<string[]> {
  const worktrees = await listLinkedWorktrees(exec, registry.list().map(workspace => workspace.path))
  const added: string[] = []
  for (const path of worktrees) {
    try {
      if (await registerWorkspacePath(path, registry)) added.push(path)
    } catch {
      // One disappearing or inaccessible worktree must not block the others.
    }
  }
  return added
}

function createdWorktreePath(event: unknown): string | undefined {
  if (typeof event !== 'object' || event === null || !('type' in event) || event.type !== 'plugin:worktree/created') return undefined
  if (!('data' in event) || typeof event.data !== 'object' || event.data === null || !('path' in event.data)) return undefined
  return typeof event.data.path === 'string' && event.data.path.length > 0 ? event.data.path : undefined
}

function sessionIdOf(session: unknown): string | undefined {
  if (typeof session !== 'object' || session === null || !('id' in session)) return undefined
  return typeof session.id === 'string' && session.id.length > 0 ? session.id : undefined
}

function isWorkspaceWithSessionAttachment(value: unknown): value is WorkspaceWithSessionAttachment {
  return typeof value === 'object' && value !== null
    && 'attachSession' in value && typeof value.attachSession === 'function'
}

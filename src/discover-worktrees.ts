/** Register existing project worktrees as Workspaces at host startup. */

import { listLinkedWorktrees, type Exec } from './git.js'

/** The subset of the host WorkspaceRegistry used here. */
export interface WorkspaceRegistrar {
  list(): readonly { path: string }[]
  resolveByPath(path: string): Promise<unknown>
  create(path: string): Promise<unknown>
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
      if (await registry.resolveByPath(path) !== undefined) continue
      await registry.create(path)
      added.push(path)
    } catch {
      // One disappearing or inaccessible worktree must not block the others.
    }
  }
  return added
}

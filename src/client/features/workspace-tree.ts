/** Use the host's built-in workspace tree so child worktree paths nest. */

interface WorkspaceViewRuntime {
  setGroupBy?(groupBy: 'workspace-tree'): void
}

/** Select the native tree grouping when the workspace view exposes its runtime. */
export function showWorktreesAsSubdirectories(ctx: unknown): void {
  try {
    const view = (ctx as { uiWorkspace?: { view?: WorkspaceViewRuntime } }).uiWorkspace?.view
    view?.setGroupBy?.('workspace-tree')
  } catch {
    // The private view runtime is optional; grouping then stays user-controlled.
  }
}

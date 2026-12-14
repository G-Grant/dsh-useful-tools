import { describe, expect, it, vi } from 'vitest'
import { showWorktreesAsSubdirectories } from '../src/client/features/workspace-tree.ts'

describe('showWorktreesAsSubdirectories', () => {
  it('selects the built-in workspace tree when the view runtime is available', () => {
    const setGroupBy = vi.fn()
    showWorktreesAsSubdirectories({ uiWorkspace: { view: { setGroupBy } } })
    expect(setGroupBy).toHaveBeenCalledOnce()
    expect(setGroupBy).toHaveBeenCalledWith('workspace-tree')
  })

  it('stays silent when the private view runtime is absent', () => {
    expect(() => showWorktreesAsSubdirectories({})).not.toThrow()
  })
})

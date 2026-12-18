/**
 * Host half: expose two live settings fields and import existing linked
 * worktrees as Workspaces once the host is ready.
 */

import type { Context, Volatile } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import type {} from '@deepseek-ai/dsh-settings'
import { childProcessExec } from './git.js'
import { installCurrentSessionChanges } from './current-session-changes.js'
import { registerWorktreeWorkspaces, type WorkspaceRegistrar } from './discover-worktrees.js'

export const name = 'dsh-useful-tools'
export const inject = []

export const THEME_IDS = ['none', 'inuyasha', 'great-wall', 'frost-archer'] as const
export type ThemeId = (typeof THEME_IDS)[number]
export interface Config {
  /** Active skin; absent means no skin. */
  qThemeId?: Volatile<ThemeId> | ThemeId
  /** Convert long pasted text into an attachment; absent = on. */
  pastedTextEnabled?: Volatile<boolean> | boolean
}

/** Schemastery resolves defaults and projects volatile fields into settings live. */
export const Config: z = z.object({
  qThemeId: z.union([
    ...THEME_IDS.map(id => z.const(id)),
  ]).default('none').volatile(),
  pastedTextEnabled: z.boolean().default(true).volatile(),
})

function readVolatile<T>(value: Volatile<T> | T | undefined): T | undefined {
  if (value === undefined) return undefined
  if (typeof value === 'object' && value !== null && 'get' in value && typeof (value as { get: unknown }).get === 'function') {
    return (value as Volatile<T>).get() as T
  }
  return value as T
}

/** Reject invalid field values before defaults can hide them. */
export function validateConfig(config: Config): void {
  const skin = readVolatile(config.qThemeId)
  if (skin !== undefined && !(THEME_IDS as readonly string[]).includes(skin)) {
    throw new Error(`UsefulToolsConfig: "qThemeId" must be one of ${THEME_IDS.join(', ')}`)
  }
  const enabled = readVolatile(config.pastedTextEnabled)
  if (enabled !== undefined && typeof enabled !== 'boolean') {
    throw new Error('UsefulToolsConfig: "pastedTextEnabled" must be a boolean')
  }
}

/**
 * Plugin apply: keep settings presentation native (no duplicate plugin card),
 * and register pre-existing linked worktrees as host Workspaces at startup.
 */
export function apply(ctx: Context, config: Config = {}): void {
  validateConfig(config)

  ctx.inject(['settings'], (settingsCtx) => {
    settingsCtx.effect(() => settingsCtx.settings.configure({ auto: false }, ctx.fiber), 'useful-tools: settings presentation policy')
  })

  // Only automatic discovery remains. No create/merge/remove/branch routes.
  ctx.inject(['workspaceRegistry'], (registryCtx) => {
    const registry = (registryCtx as unknown as { workspaceRegistry: WorkspaceRegistrar }).workspaceRegistry
    registryCtx.effect(() => {
      void registerWorktreeWorkspaces(childProcessExec, registry).catch(() => {
        // Startup discovery is best-effort and must not break the plugin.
      })
      return () => {}
    }, 'useful-tools: discover project worktrees')
  })

  installCurrentSessionChanges(ctx)
}

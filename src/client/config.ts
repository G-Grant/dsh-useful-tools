export const THEME_IDS = ['none', 'inuyasha', 'great-wall', 'frost-archer'] as const
export type ThemeId = (typeof THEME_IDS)[number]

/** Selected when the user wants the stock DSH look with no plugin skin. */
export const NO_THEME: ThemeId = 'none'

/** Settings owned by this plugin; booleans are on unless explicitly disabled. */
export interface SettingsValue {
  qThemeId?: ThemeId
  pastedTextEnabled?: boolean
}

export function isThemeId(value: unknown): value is ThemeId {
  return THEME_IDS.some(id => id === value)
}

export function themeIdOf(value: SettingsValue | undefined): ThemeId {
  return isThemeId(value?.qThemeId) ? value.qThemeId : NO_THEME
}

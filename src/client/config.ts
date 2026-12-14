export const THEME_IDS = ['snow', 'bloom', 'lake', 'bluefish'] as const
export type ThemeId = (typeof THEME_IDS)[number]

/** Settings owned by this plugin; booleans are on unless explicitly disabled. */
export interface SettingsValue {
  qThemeId?: ThemeId
  pastedTextEnabled?: boolean
}

export function isThemeId(value: unknown): value is ThemeId {
  return THEME_IDS.some(id => id === value)
}

export function themeIdOf(value: SettingsValue | undefined): ThemeId {
  return isThemeId(value?.qThemeId) ? value.qThemeId : 'snow'
}

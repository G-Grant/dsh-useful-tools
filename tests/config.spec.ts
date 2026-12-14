import { describe, expect, it } from 'vitest'
import { THEME_IDS, themeIdOf } from '../src/client/config.ts'
import { Config, THEME_IDS as HOST_THEME_IDS, validateConfig } from '../src/index.ts'

function resolved(value: unknown): unknown {
  return typeof value === 'object' && value !== null && 'get' in value && typeof value.get === 'function'
    ? value.get()
    : value
}

describe('theme settings', () => {
  it('offers the same skins on the host and client', () => {
    expect(HOST_THEME_IDS).toEqual(THEME_IDS)
    expect(THEME_IDS).not.toContain('ocean')
  })

  it('defaults to snow and falls back from a retired or unknown id', () => {
    expect(themeIdOf(undefined)).toBe('snow')
    expect(themeIdOf({ qThemeId: 'ocean' as never })).toBe('snow')
    expect(themeIdOf({ qThemeId: 'unknown' as never })).toBe('snow')
    for (const id of THEME_IDS) expect(themeIdOf({ qThemeId: id })).toBe(id)
  })

  it('accepts the retired profile value so it can migrate, and rejects unknown values', () => {
    expect(resolved(Config({ qThemeId: 'ocean' }).qThemeId)).toBe('ocean')
    expect(resolved(Config({}).qThemeId)).toBe('snow')
    expect(() => validateConfig({ qThemeId: 'ocean' })).not.toThrow()
    expect(() => validateConfig({ qThemeId: 'unknown' as never })).toThrow(/qThemeId/)
  })
})

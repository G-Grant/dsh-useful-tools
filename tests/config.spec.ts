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
    expect(THEME_IDS).toEqual(['none', 'inuyasha', 'great-wall', 'frost-archer'])
  })

  it('defaults to no skin and falls back from an unknown id', () => {
    expect(themeIdOf(undefined)).toBe('none')
    expect(themeIdOf({ qThemeId: 'unknown' as never })).toBe('none')
    expect(themeIdOf({ qThemeId: 'none' })).toBe('none')
    for (const id of THEME_IDS) expect(themeIdOf({ qThemeId: id })).toBe(id)
  })

  it('defaults the host field and rejects unknown values', () => {
    expect(resolved(Config({}).qThemeId)).toBe('none')
    expect(() => validateConfig({ qThemeId: 'unknown' as never })).toThrow(/qThemeId/)
  })
})

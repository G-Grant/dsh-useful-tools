import type { ConfigForm } from '@deepseek-ai/dsh-client-ui-settings/client'
import { BLUEFISH_COVER_DATA_URL, BLUEFISH_SCENE_DATA_URL } from './bluefish-art.ts'
import { themeIdOf, type SettingsValue, type ThemeId } from './config.ts'
import { ALPINE_LAKE_DATA_URL, POPPY_FIELD_DATA_URL, SNOW_FOREST_DATA_URL } from './unsplash-art.ts'
import sharedCss from './q-theme.css'
import bloomCss from './themes/bloom.css'
import bluefishCss from './themes/bluefish.css'
import lakeCss from './themes/lake.css'
import paletteCss from './themes/palette.css'

export interface ThemeSkin {
  readonly id: ThemeId
  readonly preview: string
  readonly art: string
  readonly sidebarArt?: string
  readonly css: string
}

/** Every selectable skin, in gallery order. Artwork doubles as its real preview. */
export const THEMES: readonly ThemeSkin[] = [
  {
    id: 'snow', preview: SNOW_FOREST_DATA_URL, art: SNOW_FOREST_DATA_URL,
    css: 'body[data-useful-tools-theme="snow"] { --ut-theme-art: url("__UT_THEME_SCENE__"); }',
  },
  {
    id: 'bloom', preview: POPPY_FIELD_DATA_URL, art: POPPY_FIELD_DATA_URL, css: bloomCss,
  },
  {
    id: 'lake', preview: ALPINE_LAKE_DATA_URL, art: ALPINE_LAKE_DATA_URL, css: lakeCss,
  },
  {
    id: 'bluefish', preview: BLUEFISH_COVER_DATA_URL, art: BLUEFISH_SCENE_DATA_URL,
    sidebarArt: BLUEFISH_COVER_DATA_URL, css: bluefishCss,
  },
]

const ATTRIBUTE = 'data-useful-tools-theme'

export function themeStyles(): string {
  const skins = THEMES.map(skin => skin.css
    .replaceAll('__UT_THEME_SCENE__', skin.art)
    .replaceAll('__UT_THEME_SIDEBAR__', skin.sidebarArt ?? skin.art))
  return [sharedCss, paletteCss, ...skins].join('\n')
}

/** Apply the persisted skin immediately and remove all plugin styling on disposal. */
export function installTheme(form: ConfigForm<SettingsValue>, target?: Document): () => void {
  const doc = target ?? (typeof document === 'undefined' ? undefined : document)
  if (!doc?.body || !doc.head) return () => {}
  const style = doc.createElement('style')
  style.dataset.plugin = 'dsh-useful-tools'
  style.textContent = themeStyles()
  doc.head.append(style)
  const sync = (): void => {
    const snapshot = form.getSnapshot()
    if (snapshot.status === 'ready') doc.body.setAttribute(ATTRIBUTE, themeIdOf(snapshot.value))
    else doc.body.removeAttribute(ATTRIBUTE)
  }
  const unsubscribe = form.subscribe(sync)
  sync()
  return () => {
    unsubscribe()
    style.remove()
    doc.body.removeAttribute(ATTRIBUTE)
  }
}

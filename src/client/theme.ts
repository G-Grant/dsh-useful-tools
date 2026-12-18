import type { ConfigForm } from '@deepseek-ai/dsh-client-ui-settings/client'
import { INUYASHA_ART_DATA_URL } from './inuyasha-art.ts'
import { GREAT_WALL_ART_DATA_URL } from './great-wall-art.ts'
import { FROST_ART_DATA_URL } from './frost-art.ts'
import { NO_THEME, themeIdOf, type SettingsValue, type ThemeId } from './config.ts'
import sharedCss from './q-theme.css'
import inuyashaCss from './themes/inuyasha.css'
import greatWallCss from './themes/great-wall.css'
import frostCss from './themes/frost-archer.css'
import paletteCss from './themes/palette.css'

export interface ThemeSkin {
  readonly id: ThemeId
  readonly preview: string
  readonly art: string
  readonly sidebarArt?: string
  readonly css: string
  /** Optional object-position for the gallery preview crop. */
  readonly previewPosition?: string
}

/** Every selectable skin, in gallery order. Artwork doubles as its real preview. */
export const THEMES: readonly ThemeSkin[] = [
  {
    id: 'inuyasha', preview: INUYASHA_ART_DATA_URL, art: INUYASHA_ART_DATA_URL, css: inuyashaCss,
  },
  {
    id: 'great-wall', preview: GREAT_WALL_ART_DATA_URL, art: GREAT_WALL_ART_DATA_URL, css: greatWallCss,
    previewPosition: 'center 52%',
  },
  {
    id: 'frost-archer', preview: FROST_ART_DATA_URL, art: FROST_ART_DATA_URL, css: frostCss,
    previewPosition: 'center 40%',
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
    const id = snapshot.status === 'ready' ? themeIdOf(snapshot.value) : undefined
    if (id === undefined || id === NO_THEME) doc.body.removeAttribute(ATTRIBUTE)
    else doc.body.setAttribute(ATTRIBUTE, id)
  }
  const unsubscribe = form.subscribe(sync)
  sync()
  return () => {
    unsubscribe()
    style.remove()
    doc.body.removeAttribute(ATTRIBUTE)
  }
}

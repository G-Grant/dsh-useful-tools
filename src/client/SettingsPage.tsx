import { useState, useSyncExternalStore } from 'react'
import type { ConfigForm } from '@deepseek-ai/dsh-client-ui-settings/client'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import { NO_THEME, themeIdOf, type SettingsValue, type ThemeId } from './config.ts'
import type { SettingsKey } from './locales.ts'
import { THEMES } from './theme.ts'
import css from './SettingsPage.module.css'

export type SettingsPageProps = PropsRuntime<'settings.section'> & PropsLocale<'useful-tools'> & {
  form: ConfigForm<SettingsValue>
}

interface SkinOption {
  readonly id: ThemeId
  readonly preview?: string | undefined
  readonly previewPosition?: string | undefined
}

export function SettingsPage({ form, t }: SettingsPageProps) {
  const snapshot = useSyncExternalStore(
    listener => form.subscribe(listener),
    () => form.getSnapshot(),
    () => form.getSnapshot(),
  )
  const [failed, setFailed] = useState(false)
  const ready = snapshot.status === 'ready'
  const editable = ready && snapshot.writable
  const active = themeIdOf(snapshot.value)
  const attachmentEnabled = snapshot.value?.pastedTextEnabled !== false
  const options: readonly SkinOption[] = [
    { id: NO_THEME },
    ...THEMES.map(skin => ({ id: skin.id, preview: skin.preview, previewPosition: skin.previewPosition })),
  ]

  const save = (field: keyof SettingsValue, value: SettingsValue[keyof SettingsValue]): void => {
    setFailed(false)
    void form.set(field, value).then(
      accepted => { if (!accepted) setFailed(true) },
      () => { setFailed(true) },
    )
  }

  return (
    <section className={css.page} aria-labelledby="useful-tools-settings-title">
      <h2 id="useful-tools-settings-title" className={css.title}>{t('settings.title')}</h2>
      {!ready && <p className={css.note} role="status">{t('settings.loading')}</p>}
      {ready && !snapshot.writable && <p className={css.note} role="status">{t('settings.readOnly')}</p>}

      <div className={css.toggleRow}>
        <div className={css.toggleText}>
          <h3 id="useful-tools-attachment-label" className={css.heading}>{t('settings.attachment')}</h3>
          <p className={css.hint}>{t('settings.attachmentHint')}</p>
        </div>
        <button
          type="button"
          role="switch"
          className={css.switch}
          aria-checked={attachmentEnabled}
          aria-labelledby="useful-tools-attachment-label"
          disabled={!editable}
          onClick={() => { save('pastedTextEnabled', !attachmentEnabled) }}
        >
          <span className={css.knob} />
        </button>
      </div>

      <div className={css.block}>
        <h3 className={css.heading}>{t('settings.themes')}</h3>
        <p className={css.hint}>{t('settings.themesHint')}</p>
        <div className={css.gallery} role="group" aria-label={t('settings.themes')}>
          {options.map(skin => {
            const selected = active === skin.id
            const name = t(`theme.${skin.id}` as SettingsKey)
            const description = t(`theme.${skin.id}.description` as SettingsKey)
            return (
              <button
                key={skin.id}
                type="button"
                className={`${css.skin} ${selected ? css.active : ''}`}
                aria-pressed={selected}
                disabled={!editable || selected}
                onClick={() => { save('qThemeId', skin.id) }}
              >
                <span className={css.previewWrap}>
                  {skin.preview === undefined
                    ? (
                      <span className={css.previewPlaceholder} aria-hidden="true">
                        <svg
                          viewBox="0 0 100 100"
                          width="56"
                          height="56"
                          aria-hidden="true"
                          style={{
                            position: 'absolute',
                            inset: 0,
                            margin: 'auto',
                            fill: 'none',
                            stroke: '#d93b3b',
                            strokeWidth: 7,
                            strokeLinecap: 'round',
                          }}
                        >
                          <circle cx="50" cy="50" r="27" />
                          <line x1="31" y1="69" x2="69" y2="31" />
                        </svg>
                      </span>
                    )
                    : (
                      <img
                        className={css.preview}
                        src={skin.preview}
                        alt=""
                        draggable={false}
                        style={skin.previewPosition !== undefined
                          ? { objectPosition: skin.previewPosition }
                          : undefined}
                      />
                    )}
                  {selected && <span className={css.badge}>{t('settings.selected')}</span>}
                </span>
                <span className={css.skinText} style={{ textAlign: 'center' }}>
                  <span className={css.skinName}>{name}</span>
                  <span className={css.skinDescription}>{description}</span>
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {failed && <p className={css.error} role="alert">{t('settings.saveFailed')}</p>}
    </section>
  )
}

import { useState, useSyncExternalStore } from 'react'
import type { ConfigForm } from '@deepseek-ai/dsh-client-ui-settings/client'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import { themeIdOf, type SettingsValue } from './config.ts'
import type { SettingsKey } from './locales.ts'
import { THEMES } from './theme.ts'
import css from './SettingsPage.module.css'

export type SettingsPageProps = PropsRuntime<'settings.section'> & PropsLocale<'useful-tools'> & {
  form: ConfigForm<SettingsValue>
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

      <div className={css.block}>
        <h3 className={css.heading}>{t('settings.themes')}</h3>
        <p className={css.hint}>{t('settings.themesHint')}</p>
        <div className={css.gallery} role="group" aria-label={t('settings.themes')}>
          {THEMES.map(skin => {
            const selected = active === skin.id
            const name = t(`theme.${skin.id}` as SettingsKey)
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
                  <img className={css.preview} src={skin.preview} alt="" draggable={false} />
                  {selected && <span className={css.badge}>{t('settings.selected')}</span>}
                </span>
                <span className={css.skinText}>
                  <span className={css.skinName}>{name}</span>
                  <span className={css.skinDescription}>{t(`theme.${skin.id}.description` as SettingsKey)}</span>
                </span>
              </button>
            )
          })}
        </div>
      </div>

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
      {failed && <p className={css.error} role="alert">{t('settings.saveFailed')}</p>}
    </section>
  )
}

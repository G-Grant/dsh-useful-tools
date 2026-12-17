/** Browser entry: one settings section, the skin installer and large-paste bridge. */

import type { Context as ClientContext } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import type {} from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-ui-workspace/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type { SettingsValue } from './config.ts'
import { installPastedText } from './features/pasted-text.tsx'
import { installSessionModelIcon } from './features/session-model-icon.tsx'
import { installThinkingPhrases } from './features/thinking-phrases.ts'
import { installWorkspaceExpandAll } from './features/workspace-expand-all.tsx'
import { showWorktreesAsSubdirectories } from './features/workspace-tree.ts'
import { en, zh, type SettingsKey } from './locales.ts'
import { SettingsPage } from './SettingsPage.tsx'
import { installTheme } from './theme.ts'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    'useful-tools': SettingsKey
  }
}

const NS = 'useful-tools'
const PLUGIN_ENTRY_ID = 'dsh-useful-tools'

export const inject = ['slots', 'uiWorkspace', 'workspaces', 'locale', 'configForms', 'sessions', 'inputTriggers']

export function apply(ctx: ClientContext): void {
  showWorktreesAsSubdirectories(ctx)
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'useful-tools: dictionaries')
  const form = ctx.configForms.get<SettingsValue>(PLUGIN_ENTRY_ID)

  ctx.effect(() => installTheme(form), 'useful-tools: theme skins')
  ctx.effect(() => installWorkspaceExpandAll(ctx), 'useful-tools: workspace expand buttons')
  installSessionModelIcon(ctx)
  ctx.effect(() => installThinkingPhrases(), 'useful-tools: thinking phrases')
  ctx.effect(() => installPastedText({
    ctx,
    readEnabled: () => form.getSnapshot().value?.pastedTextEnabled !== false,
    readThresholds: () => undefined,
    readFileNamePrefix: () => ctx.locale.getLocale().active.toLowerCase().startsWith('zh') ? '粘贴文本' : 'Pasted text',
  }), 'useful-tools: pasted text attachments')

  const translate = ctx.locale.bind(NS)
  ctx.slots.inject('settings.section', () => ctx.slots.register({
    name: 'settings.section',
    id: PLUGIN_ENTRY_ID,
    order: 80,
    label: () => translate('settings.title'),
    locale: NS,
    inject: () => ({ form }),
  }, SettingsPage))
}

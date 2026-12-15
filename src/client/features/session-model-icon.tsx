/** Sidebar conversation-row model badge: shows the vendor's logo before its title. */

import { useEffect, useSyncExternalStore } from 'react'
import type { Context } from '@deepseek-ai/cordis'
import type { ISessions } from '@deepseek-ai/dsh-api-session-controller/client'
import type {} from '@deepseek-ai/dsh-client-ui-workspace/client'
import type { PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import { MODEL_GLYPHS, type ModelGlyph } from './model-icons.ts'

interface ModelSelectionView {
  provider: string
  model: string
}

interface FamilyStyle {
  /** Key in MODEL_GLYPHS; absent falls back to a neutral letter chip. */
  glyph?: string
  color: string
  label?: string
}

const FAMILIES = {
  deepseek: { glyph: 'deepseek', color: '#4D6BFE' },
  openai: { glyph: 'openai', color: '#10A37F' },
  glm: { glyph: 'zhipu', color: '#3859FF' },
  qwen: { glyph: 'qwen', color: '#6950EF' },
  claude: { glyph: 'anthropic', color: '#D97757' },
  gemini: { glyph: 'gemini', color: '#4285F4' },
  meta: { glyph: 'meta', color: '#0866FF' },
} satisfies Record<string, FamilyStyle>

/** Map a provider/model pair to its vendor mark; an unknown model keeps a neutral first-letter chip. */
export function familyStyleOf(selection: ModelSelectionView | null): FamilyStyle | null {
  if (selection === null) return null
  const model = selection.model.toLowerCase()
  const both = `${model} ${selection.provider.toLowerCase()}`
  if (both.includes('deepseek')) return FAMILIES.deepseek
  if (model.startsWith('gpt') || /^o[1-9]/u.test(model) || both.includes('openai')) return FAMILIES.openai
  if (both.includes('glm') || both.includes('zhipu')) return FAMILIES.glm
  if (both.includes('qwen') || both.includes('tongyi')) return FAMILIES.qwen
  if (both.includes('claude') || both.includes('anthropic')) return FAMILIES.claude
  if (both.includes('gemini') || both.includes('gemma')) return FAMILIES.gemini
  if (both.includes('llama')) return FAMILIES.meta
  return { color: '#6B7280', label: model.charAt(0).toUpperCase() || '?' }
}

function VendorGlyph({ glyph, color }: { glyph: ModelGlyph; color: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={glyph.viewBox}
      width={15}
      height={15}
      fill={color}
      fillRule="evenodd"
      style={{ display: 'block', flex: 'none' }}
    >
      {glyph.paths.map((d, index) => <path key={index} d={d} />)}
    </svg>
  )
}

type ModelBadgeProps = PropsRuntime<'sidebar.session.row.leading'> & { sessions: ISessions }

function SessionModelBadge({ sessionId, sessions }: ModelBadgeProps) {
  const snapshot = useSyncExternalStore(
    listener => sessions.list.subscribe(listener),
    () => sessions.list.getSnapshot(),
    () => sessions.list.getSnapshot(),
  )
  const projection = snapshot.projectionsBySession[sessionId]
  const values = projection?.values as Record<string, unknown> | undefined
  const summaryValues = snapshot.byId[sessionId]?.projectionValues as Record<string, unknown> | undefined
  const view = (values?.modelSelection ?? summaryValues?.modelSelection) as
    | { next?: ModelSelectionView | null; lastUsed?: ModelSelectionView | null }
    | undefined
  const selection = view?.next ?? view?.lastUsed ?? null

  const projectionState = projection?.state
  useEffect(() => {
    if (projectionState === undefined || projectionState === 'idle') {
      void sessions.refreshProjections(sessionId).catch(() => {})
    }
  }, [sessions, sessionId, projectionState])

  const style = familyStyleOf(selection)
  if (style === null) return null
  const glyph = style.glyph === undefined ? undefined : MODEL_GLYPHS[style.glyph]
  return (
    <span
      title={selection === null ? undefined : `${selection.provider} / ${selection.model}`}
      style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}
    >
      {glyph === undefined
        ? (
            <span
              aria-hidden="true"
              style={{
                boxSizing: 'border-box',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 14,
                height: 14,
                borderRadius: 4,
                background: style.color,
                color: '#fff',
                fontSize: 9,
                fontWeight: 700,
                lineHeight: 1,
                fontFamily: 'ui-sans-serif, system-ui, sans-serif',
              }}
            >
              {style.label}
            </span>
          )
        : <VendorGlyph glyph={glyph} color={style.color} />}
    </span>
  )
}

/** Mount the model badge into every idle sidebar conversation row. */
export function installSessionModelIcon(ctx: Context): void {
  ctx.slots.inject('sidebar.session.row.leading', () => ctx.slots.register({
    name: 'sidebar.session.row.leading',
    id: 'useful-tools/model-badge',
    order: 50,
    inject: () => ({ sessions: ctx.sessions }),
  }, SessionModelBadge))
}

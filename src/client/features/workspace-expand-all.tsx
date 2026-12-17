/** Sidebar workspace header: one toggle button that expands or collapses every workspace group. */

import type { Context as ClientContext } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-api-workspace-controller/client'
import type {} from '@deepseek-ai/dsh-client-ui-workspace/client'
import { Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import { createRoot, type Root } from 'react-dom/client'

interface ExpandViewRuntime {
  setGroupExpanded?: (key: string, expanded: boolean) => void
}

const CONTAINER_ATTR = 'data-ut-ws-expand'
const STYLE_ATTR = 'dsh-useful-tools-ws-expand'
const UNGROUPED_KEY = ''
const EXPANDED_GROUP_ROW_SELECTOR = '[data-sidebar-list-area] [role="treeitem"][data-row-key^="workspace:"][aria-expanded="true"]'

// List glyph on the left + arrow on the right: up = expand all, down = collapse all.
const ICON_EXPAND = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3.5h5.5M2 8h5.5M2 12.5h5.5"/><path d="M11.5 13.5V3"/><path d="M8.75 5.75L11.5 3l2.75 2.75"/></svg>'
const ICON_COLLAPSE = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3.5h5.5M2 8h5.5M2 12.5h5.5"/><path d="M11.5 2.5V13"/><path d="M8.75 10.25L11.5 13l2.75-2.75"/></svg>'

const CSS = `[${CONTAINER_ATTR}]{display:contents;}[${CONTAINER_ATTR}][hidden]{display:none!important;}`

/** Install the header toggle; returns a cleanup that removes everything it added. */
export function installWorkspaceExpandAll(ctx: ClientContext, target?: Document): () => void {
  const doc = target ?? (typeof document === 'undefined' ? undefined : document)
  if (doc?.body === undefined || doc.head === null) return () => {}

  const view = (ctx.uiWorkspace as unknown as { view?: ExpandViewRuntime } | undefined)?.view
  const zh = ctx.locale.getLocale().active.toLowerCase().startsWith('zh')
  const labels = zh
    ? { expand: '全部展开', collapse: '全部折叠' }
    : { expand: 'Expand all', collapse: 'Collapse all' }

  const style = doc.createElement('style')
  style.dataset.plugin = STYLE_ATTR
  style.textContent = CSS
  doc.head.append(style)

  const workspaceIds = (): string[] => ctx.workspaces?.list.getSnapshot().items.map((item) => item.workspaceId) ?? []

  const setAll = (expanded: boolean): void => {
    if (typeof view?.setGroupExpanded !== 'function') return
    for (const id of [...workspaceIds(), UNGROUPED_KEY]) view.setGroupExpanded(id, expanded)
  }

  const shouldExpandAll = (): boolean => doc.querySelector(EXPANDED_GROUP_ROW_SELECTOR) === null
  const buttons = new Map<Element, { container: HTMLElement; root: Root }>()

  const ensureHeader = (header: Element): void => {
    const actions = [...header.children].reverse().find(
      (el) => el.getAttribute(CONTAINER_ATTR) === null && el.querySelector('button') !== null,
    )
    if (actions === undefined) return
    const reference = actions.querySelector('button')
    if (reference === null) return
    const hidden = header.querySelector('input') === null // rail mode: no search box

    let button = buttons.get(header)
    if (button === undefined) {
      const container = doc.createElement('span')
      container.setAttribute(CONTAINER_ATTR, '')
      button = { container, root: createRoot(container) }
      buttons.set(header, button)
    }
    if (button.container.nextElementSibling !== actions) actions.before(button.container)
    button.container.hidden = hidden

    const willExpand = shouldExpandAll()
    const label = willExpand ? labels.expand : labels.collapse
    button.root.render(
      <Tooltip label={label} side="bottom" delayMs={500} portal disabled={hidden}>
        <button
          type="button"
          className={reference.className}
          aria-label={label}
          onClick={() => setAll(shouldExpandAll())}
          dangerouslySetInnerHTML={{ __html: willExpand ? ICON_EXPAND : ICON_COLLAPSE }}
        />
      </Tooltip>,
    )
  }

  const scan = (): void => {
    for (const [header, button] of buttons) {
      if (doc.body.contains(header)) continue
      button.root.unmount()
      buttons.delete(header)
    }
    for (const header of doc.querySelectorAll('[data-sidebar-workspace-header]')) ensureHeader(header)
  }

  scan()
  let queued = false
  const observer = new MutationObserver(() => {
    if (queued) return
    queued = true
    queueMicrotask(() => {
      if (!queued) return
      queued = false
      scan()
    })
  })
  observer.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-expanded'] })

  return () => {
    observer.disconnect()
    queued = false
    style.remove()
    for (const { container, root } of buttons.values()) {
      root.unmount()
      container.remove()
    }
    buttons.clear()
  }
}

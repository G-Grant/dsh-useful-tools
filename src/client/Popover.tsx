/**
 * Anchored popover panel: portaled to the body, fixed-positioned under its
 * trigger, dismissed by outside pointer or Escape. The trigger element
 * (`anchorRef`) counts as inside, so clicking it toggles instead of reopening.
 *
 * Positioning is local on purpose: the shell's primitives no longer export an
 * anchor hook, so this measures the trigger and the panel itself and clamps the
 * result to the viewport (flipping above the trigger when below is too tight).
 */

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { MenuSurface, useDismissOnOutsidePointer } from '@deepseek-ai/dsh-client-ui-primitives'
import css from './ui.module.css'

/** Space kept between a panel and the viewport edge. */
const VIEWPORT_MARGIN = 8

/** Space kept between the trigger and the panel. */
const TRIGGER_GAP = 4

export interface PopoverProps {
  open: boolean
  anchorRef: RefObject<HTMLElement | null>
  onClose: () => void
  /** Localized accessible name of the panel. */
  label: string
  children: ReactNode
  /** Fixed panel width in px (default: content-driven within the CSS bounds). */
  width?: number
}

interface Placement {
  left: number
  top: number
}

/**
 * Place a fixed panel under a trigger, kept inside the viewport.
 * @param anchor - the trigger element.
 * @param panel - the panel element.
 * @returns the viewport coordinates to paint at.
 */
function placePanel(anchor: HTMLElement, panel: HTMLElement): Placement {
  const trigger = anchor.getBoundingClientRect()
  const box = panel.getBoundingClientRect()
  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight
  const maxLeft = Math.max(VIEWPORT_MARGIN, viewportWidth - box.width - VIEWPORT_MARGIN)
  const left = Math.min(Math.max(trigger.left, VIEWPORT_MARGIN), maxLeft)
  const below = trigger.bottom + TRIGGER_GAP
  const above = trigger.top - TRIGGER_GAP - box.height
  const fitsBelow = below + box.height <= viewportHeight - VIEWPORT_MARGIN
  const raw = fitsBelow || above < VIEWPORT_MARGIN ? below : above
  const maxTop = Math.max(VIEWPORT_MARGIN, viewportHeight - box.height - VIEWPORT_MARGIN)
  const top = Math.min(Math.max(raw, VIEWPORT_MARGIN), maxTop)
  return { left, top }
}

/**
 * Render a popover panel when open.
 * @param props - see {@link PopoverProps}.
 */
export function Popover({ open, anchorRef, onClose, label, children, width }: PopoverProps) {
  const panelRef = useRef<HTMLDivElement | null>(null)
  const [placement, setPlacement] = useState<Placement | null>(null)
  useDismissOnOutsidePointer(anchorRef, open, (next) => { if (!next) onClose() }, panelRef)

  useLayoutEffect(() => {
    if (!open) {
      setPlacement(null)
      return
    }
    const anchor = anchorRef.current
    const panel = panelRef.current
    if (anchor === null || panel === null) return
    const sync = (): void => { setPlacement(placePanel(anchor, panel)) }
    sync()
    window.addEventListener('resize', sync)
    window.addEventListener('scroll', sync, true)
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(sync)
    observer?.observe(anchor)
    observer?.observe(panel)
    return () => {
      window.removeEventListener('resize', sync)
      window.removeEventListener('scroll', sync, true)
      observer?.disconnect()
    }
  }, [open, anchorRef, width])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => { document.removeEventListener('keydown', onKey, true) }
  }, [open, onClose])

  if (!open) return null
  const style: CSSProperties = {
    ...(placement === null ? { left: 0, top: 0, visibility: 'hidden' } : placement),
    ...(width === undefined ? {} : { width }),
  }
  return createPortal(
    <MenuSurface ref={panelRef} role="dialog" aria-label={label} className={css['panel']} style={style}>
      {children}
    </MenuSurface>,
    document.body,
  )
}

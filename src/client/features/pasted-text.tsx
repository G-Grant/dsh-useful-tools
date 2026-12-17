/**
 * Large-text paste bridge. The official composer remains the owner of every
 * attachment and upload; an unavailable composer leaves native paste alone.
 */
import React, { useEffect, useRef } from 'react'
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type { PropsRuntime, StoredEntry } from '@deepseek-ai/dsh-client-ui-slots'

export interface PastedTextThresholds {
  /** Unicode code points, rather than UTF-16 code units. */
  characters: number
  /** Logical lines: CRLF counts as one line break. */
  lines: number
}

export const DEFAULT_PASTED_TEXT_THRESHOLDS: Readonly<PastedTextThresholds> = Object.freeze({
  characters: 1000,
  lines: 15,
})

export const PASTED_TEXT_THRESHOLD_RANGES = Object.freeze({
  characters: Object.freeze({ min: 1, max: 1_000_000 }),
  lines: Object.freeze({ min: 1, max: 100_000 }),
})

/** Treat an unavailable or invalid stored threshold as its published default. */
export function normalizePastedTextThresholds(value?: Partial<PastedTextThresholds>): PastedTextThresholds {
  const valid = (key: keyof PastedTextThresholds): number => {
    const limit = value?.[key]
    const range = PASTED_TEXT_THRESHOLD_RANGES[key]
    return typeof limit === 'number' && Number.isInteger(limit) && limit >= range.min && limit <= range.max
      ? limit
      : DEFAULT_PASTED_TEXT_THRESHOLDS[key]
  }
  return { characters: valid('characters'), lines: valid('lines') }
}

/** Preserve the original text while counting Unicode characters and logical lines. */
export function shouldAttachPastedText(text: string, limits?: Partial<PastedTextThresholds>): boolean {
  if (!/\S/u.test(text)) return false
  const thresholds = normalizePastedTextThresholds(limits)
  let characters = 0
  let lines = 1
  let previous = ''
  for (const character of text) {
    characters += 1
    if (character === '\r' || (character === '\n' && previous !== '\r')) lines += 1
    if (characters >= thresholds.characters || lines >= thresholds.lines) return true
    previous = character
  }
  return false
}

/** Browser-only file: no host path, filesystem write, or plugin-owned upload. */
export function createPastedTextFile(text: string, prefix = '粘贴文本'): File {
  const now = new Date()
  const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map(value => String(value).padStart(2, '0')).join('')
  const time = [now.getHours(), now.getMinutes(), now.getSeconds()]
    .map(value => String(value).padStart(2, '0')).join('')
  return new File([text], `${prefix}-${date}-${time}-${crypto.randomUUID().slice(0, 8)}.txt`, {
    type: 'text/plain', endings: 'transparent', lastModified: now.getTime(),
  })
}

/** Images on the clipboard, deduplicated where the browser allows it. */
function collectClipboardImages(clipboard: DataTransfer): File[] {
  const images: File[] = []
  for (const item of Array.from(clipboard.items)) {
    if (item.kind !== 'file' || !item.type.startsWith('image/')) continue
    const file = item.getAsFile()
    if (file !== null && !images.includes(file)) images.push(file)
  }
  if (images.length === 0) {
    for (const file of Array.from(clipboard.files)) {
      if (file.type.startsWith('image/')) images.push(file)
    }
  }
  return images
}

/** Anchor prefixes: pasted images and pasted long text share one chip pipeline. */
export const IMAGE_ANCHOR_PREFIX = '#图片'
export const TEXT_ANCHOR_PREFIX = '#粘贴的文本'

/** Highest `<prefix>N` already in the draft plus one: numbering restarts per message. */
export function nextTagNumber(source: HTMLElement | string, prefix: string): number {
  const text = typeof source === 'string' ? source : (source.innerText || source.textContent || '')
  let max = 0
  const pattern = new RegExp(`${escapeRegExp(prefix)}(\\d+)`, 'g')
  let match = pattern.exec(text)
  while (match !== null) {
    const value = Number(match[1])
    if (Number.isFinite(value) && value > max) max = value
    match = pattern.exec(text)
  }
  return max + 1
}

/** Highest `#图片N` already in the draft plus one. */
export function nextImageTagNumber(source: HTMLElement | string): number {
  return nextTagNumber(source, IMAGE_ANCHOR_PREFIX)
}

/** Reference source name owning the `#图片N` composer chips. */
export const IMAGE_ANCHOR_SOURCE = 'image-anchor'

/**
 * A minimal `@` reference source. It never offers candidates — the chip only
 * needs an owner whose codec serializes it back to the plain `#图片N` text that
 * reaches the model.
 */
export function imageAnchorSource(): unknown {
  return {
    trigger: '@',
    name: IMAGE_ANCHOR_SOURCE,
    order: 10_000,
    showGroupTitle: false,
    candidates: () => Promise.resolve([]),
    onPick: () => undefined,
    codec: {
      clipboardText: (ref: string): string => ref,
      serialize: (ref: string): Promise<string> => Promise.resolve(ref),
    },
  }
}

export type AddPastedTextFiles = (files: readonly File[]) => string | null

/** Admit pasted images and insert their `#图片N` anchors. Return false to keep native paste. */
export type PasteImagesHandler = (files: readonly File[], editor: HTMLElement) => boolean

/** The live composer keyboard surface the overlay can drive. */
interface ComposerKeyboardLike {
  readonly snapshot?: {
    readonly draft?: string
    readonly draftRev?: number
    readonly attachmentIds?: readonly string[]
  }
  readonly editor?: {
    registerUpdateListener?: (callback: () => void) => () => void
  }
  caretSpan?: () => { start: number; end: number } | undefined
  paste?: (text: string) => void
}

/** Session-scoped event bail used to insert a reference chip. */
interface ReferenceInserter {
  bail: (target: unknown, name: string, payload: unknown) => boolean
}

export interface PastedTextCaptureOptions {
  readEnabled?: () => boolean
  readThresholds: () => Partial<PastedTextThresholds> | undefined
  /** Must return null only after the official composer synchronously accepted the file. */
  addFiles: AddPastedTextFiles
  /** Translated filename stem, read at paste time so language changes take effect. */
  readFileNamePrefix?: () => string
  /** Intercept clipboard images and inject `#图片N` anchors at the caret. */
  pasteImages?: PasteImagesHandler
}

/** A synchronous failure or refusal leaves the original browser paste untouched. */
export function acceptPastedTextFile(text: string, options: PastedTextCaptureOptions): boolean {
  try {
    if (!shouldAttachPastedText(text, options.readThresholds())) return false
    return options.addFiles([createPastedTextFile(text, options.readFileNamePrefix?.())]) === null
  } catch {
    return false
  }
}

const captureOwners = new WeakMap<HTMLElement, () => void>()

/** One shared `image-anchor` registration for the whole client. */
let imageAnchorOff: (() => void) | undefined

/** One pasted-image chip linked to the attachment it was created for. */
interface AnchorLink {
  attachmentId: string
  /** Only a chip observed in the draft may release its image when it disappears. */
  seen: boolean
}

interface AnchorWatch {
  readonly links: Map<string, AnchorLink>
  readonly reconcile: () => void
}

/** Per-editor watchers so deleting a chip releases the linked attachment. */
const anchorWatches = new WeakMap<object, AnchorWatch>()

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Watch one editor for `#图片N` chips and drop the matching attachment when a
 * chip leaves the draft. The draft projection renders a chip as its clipboard
 * text, so presence is a text test.
 */
function watchImageAnchors(
  keyboard: ComposerKeyboardLike,
  removeAttachment: (id: string) => void,
): AnchorWatch | undefined {
  const editor = keyboard.editor
  if (editor === undefined || editor === null || typeof editor !== 'object') return undefined
  const existing = anchorWatches.get(editor)
  if (existing !== undefined) return existing
  const links = new Map<string, AnchorLink>()
  const reconcile = (): void => {
    let draft: string
    try {
      draft = keyboard.snapshot?.draft ?? ''
    } catch {
      return
    }
    for (const [ref, link] of links) {
      if (new RegExp(`${escapeRegExp(ref)}(?!\\d)`).test(draft)) {
        link.seen = true
        continue
      }
      if (!link.seen) continue
      links.delete(ref)
      try {
        if (link.attachmentId !== '') removeAttachment(link.attachmentId)
      } catch {
        // The attachment is already gone; nothing else to release.
      }
    }
  }
  const watch: AnchorWatch = { links, reconcile }
  const register = editor.registerUpdateListener
  if (typeof register === 'function') {
    register.call(editor, () => {
      queueMicrotask(() => {
        if (anchorWatches.get(editor) === watch) watch.reconcile()
      })
    })
  }
  anchorWatches.set(editor, watch)
  return watch
}

function snapshotAttachmentIds(keyboard: ComposerKeyboardLike | undefined): readonly string[] {
  try {
    return keyboard?.snapshot?.attachmentIds ?? []
  } catch {
    return []
  }
}

interface InsertFileAnchorsOptions {
  ctx: Context
  sessionId: string
  injected: Record<string, unknown>
  keyboard: ComposerKeyboardLike | undefined
  beforeIds: ReadonlySet<string>
  count: number
  prefix: string
  editor?: HTMLElement
}

/**
 * Insert `#<prefix>N` chips for the attachments just admitted and link each chip
 * to its attachment id so deleting the chip can release the image/file.
 */
function insertFileAnchors(options: InsertFileAnchorsOptions): void {
  const { ctx, sessionId, injected, keyboard, beforeIds, count, prefix, editor } = options
  if (count <= 0 || keyboard === undefined) return
  const addedIds = snapshotAttachmentIds(keyboard).filter(id => !beforeIds.has(id))
  const sessions = ctx.get('sessions') as unknown as {
    binding?: (id: string) => { ctx?: ReferenceInserter } | undefined
  } | undefined
  const actx = typeof sessions?.binding === 'function' ? sessions.binding(sessionId)?.ctx : undefined
  const base = nextTagNumber(keyboard.snapshot?.draft ?? '', prefix)
  const links = new Map<string, AnchorLink>()
  let plain = ''
  for (let index = 0; index < count; index += 1) {
    const ref = `${prefix}${base + index}`
    let inserted = false
    if (
      actx !== undefined &&
      typeof keyboard.caretSpan === 'function' &&
      typeof keyboard.snapshot?.draftRev === 'number'
    ) {
      try {
        const span = keyboard.caretSpan()
        if (span !== undefined) {
          inserted = actx.bail(actx, 'slash/input-insert-reference', {
            reference: { source: IMAGE_ANCHOR_SOURCE, ref, label: ref, appearance: 'file', clipboardText: ref },
            span: { start: span.start, end: span.end, draftRev: keyboard.snapshot.draftRev },
          }) === true
        }
      } catch {
        inserted = false
      }
    }
    if (inserted) {
      const attachmentId = addedIds[index]
      if (typeof attachmentId === 'string') links.set(ref, { attachmentId, seen: true })
    } else {
      plain += `${ref} `
    }
  }
  if (links.size > 0) {
    const remove = injected.removeAttachment
    const watch = watchImageAnchors(
      keyboard,
      typeof remove === 'function' ? remove as (id: string) => void : () => {},
    )
    if (watch !== undefined) {
      for (const [ref, link] of links) watch.links.set(ref, link)
    }
  }
  if (plain !== '') {
    try {
      if (typeof keyboard.paste === 'function') keyboard.paste(plain)
      else editor?.ownerDocument.execCommand('insertText', false, plain)
    } catch {
      // The attachment is already admitted; a missing anchor text is non-fatal.
    }
  }
}

/**
 * One window-capture listener scoped to a concrete composer card. It runs
 * before React's delegated root capture and Lexical's editor handlers. Only
 * successful intake consumes the paste; other pastes keep the official path.
 */
export function installPastedTextCapture(card: HTMLElement, options: PastedTextCaptureOptions): () => void {
  captureOwners.get(card)?.()
  const page = card.ownerDocument.defaultView
  if (page === null) return () => {}
  const onPaste = (event: ClipboardEvent): void => {
    if (event.defaultPrevented || !event.cancelable || event.clipboardData === null) return
    if (!(event.target instanceof page.Element)) return
    const editor = event.target.closest('[data-composer-input]')
    if (!(editor instanceof page.HTMLElement) || editor.closest('[data-composer-card]') !== card) return
    if (editor.getAttribute('contenteditable') !== 'true' || editor.getAttribute('aria-disabled') === 'true') return
    const clipboard = event.clipboardData
    const images = collectClipboardImages(clipboard)
    if (images.length > 0) {
      if (options.pasteImages === undefined || !options.pasteImages(images, editor)) return
      event.preventDefault()
      event.stopImmediatePropagation()
      return
    }
    if (Array.from(clipboard.items).some(item => item.kind === 'file') || clipboard.files.length > 0) return
    if (options.readEnabled?.() === false) return
    const text = clipboard.getData('text/plain')
    if (!acceptPastedTextFile(text, options)) return
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  page.addEventListener('paste', onPaste, true)
  let active = true
  const dispose = (): void => {
    if (!active) return
    active = false
    page.removeEventListener('paste', onPaste, true)
    if (captureOwners.get(card) === dispose) captureOwners.delete(card)
  }
  captureOwners.set(card, dispose)
  return dispose
}

/**
 * The pinned official composer exposes synchronous file admission in its
 * registry injection face. Do not mutate the entry or bundle.
 * An unavailable/changed face simply leaves ordinary paste in place.
 */
function composerInject(entries: readonly StoredEntry[], sessionId: string): Record<string, unknown> | undefined {
  for (const entry of entries) {
    if (entry.inject === undefined) continue
    try {
      const injected = (entry.inject as (id: string) => Record<string, unknown>)(sessionId)
      if (injected !== null && typeof injected === 'object') return injected
    } catch {
      // A provider that is not live for this session cannot admit this paste.
    }
  }
  return undefined
}

export function composerAddFiles(entries: readonly StoredEntry[], sessionId: string): AddPastedTextFiles | undefined {
  const injected = composerInject(entries, sessionId)
  return typeof injected?.addFiles === 'function' ? injected.addFiles as AddPastedTextFiles : undefined
}

export interface InstallPastedTextOptions {
  ctx: Context
  readEnabled?: () => boolean
  readThresholds: PastedTextCaptureOptions['readThresholds']
  readFileNamePrefix: NonNullable<PastedTextCaptureOptions['readFileNamePrefix']>
}

/** Install an additive, session-scoped bridge; its disposer also unmounts every listener. */
export function installPastedText({ ctx, readEnabled, readThresholds, readFileNamePrefix }: InstallPastedTextOptions): () => void {
  if (imageAnchorOff === undefined) {
    try {
      const inputTriggers = ctx.get('inputTriggers') as unknown as {
        registerSource?: (source: unknown) => () => void
      } | undefined
      if (typeof inputTriggers?.registerSource === 'function') {
        imageAnchorOff = inputTriggers.registerSource(imageAnchorSource())
      }
    } catch {
      // Without the trigger service the anchors fall back to plain text.
    }
  }

  function PastedTextBridge({ sessionId, useSession }: PropsRuntime<'conversation.input.overlay'>) {
    const anchor = useRef<HTMLSpanElement | null>(null)
    const subagent = useSession(snapshot => snapshot.subagent)
    useEffect(() => {
      const card = anchor.current?.closest('[data-composer-card]')
      if (!(card instanceof HTMLElement) || subagent !== null) return
      return installPastedTextCapture(card, {
        ...(readEnabled === undefined ? {} : { readEnabled }),
        readThresholds,
        ...(readFileNamePrefix === undefined ? {} : { readFileNamePrefix }),
        addFiles: files => {
          const injected = composerInject(ctx.slots.entriesOfSlot('conversation.composer.bar'), sessionId)
          const receiver = typeof injected?.addFiles === 'function' ? injected.addFiles as AddPastedTextFiles : undefined
          if (receiver === undefined) return 'composer-unavailable'
          const keyboard = injected?.keyboard as ComposerKeyboardLike | undefined
          const beforeIds = new Set(snapshotAttachmentIds(keyboard))
          const result = receiver(files)
          // null is the composer's success result; only then add the text anchor.
          if (result === null) {
            insertFileAnchors({
              ctx, sessionId, injected: injected as Record<string, unknown>, keyboard,
              beforeIds, count: files.length, prefix: TEXT_ANCHOR_PREFIX,
            })
          }
          return result
        },
        pasteImages: (files, editor) => {
          const injected = composerInject(ctx.slots.entriesOfSlot('conversation.composer.bar'), sessionId)
          if (injected === undefined || typeof injected.addFiles !== 'function') return false
          const keyboard = injected.keyboard as ComposerKeyboardLike | undefined
          const beforeIds = new Set(snapshotAttachmentIds(keyboard))
          let result: string | null
          try {
            result = (injected.addFiles as AddPastedTextFiles)(files)
          } catch {
            return false
          }
          // A refused upload keeps the official paste path so nothing is lost.
          if (result !== null) return false
          insertFileAnchors({
            ctx, sessionId, injected, keyboard, beforeIds,
            count: files.length, prefix: IMAGE_ANCHOR_PREFIX, editor,
          })
          return true
        },
      })
    }, [sessionId, subagent])
    return <span ref={anchor} hidden data-useful-tools-pasted-text="" aria-hidden="true" />
  }
  const disposeSlot = ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
    name: 'conversation.input.overlay',
    id: 'useful-tools-pasted-text',
    order: 100,
  }, PastedTextBridge))
  return () => {
    disposeSlot()
    imageAnchorOff?.()
    imageAnchorOff = undefined
  }
}

import { resolve } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-session'

interface ChangedFile {
  path: string
  display: string
  added: number
  deleted: number
  binary?: true
  oversized?: true
}

interface ChangesSummary {
  turn: number
  cwd: string
  files: ChangedFile[]
  total: number
  added: number
  deleted: number
  snapshot?: { before: string; after: string }
}

interface FileDiff {
  path: string
  display: string
  kind: string
  [key: string]: unknown
}

interface WorkspaceChangesService {
  summary(sessionId: string, seq: number): ChangesSummary | undefined
  diff(sessionId: string, seq: number, index: number, signal: AbortSignal): Promise<FileDiff | undefined>
}

declare module '@deepseek-ai/cordis' {
  interface Context {
    workspaceChanges: WorkspaceChangesService
  }
}

interface PendingCall {
  turn: number
  path: string
}

interface SessionState {
  pending: Map<string, PendingCall>
  turns: Map<number, Set<string>>
}

interface SessionLike {
  id: string
}

interface SessionEventLike {
  type: string
  data: Record<string, unknown>
}

/** Keep the built-in changed-files card scoped to successful mutations in its Session. */
export function installCurrentSessionChanges(ctx: Context): void {
  ctx.inject(['workspaceChanges'], (serviceCtx) => {
    const service = serviceCtx.workspaceChanges
    const states = new Map<string, SessionState>()
    const originalSummary = service.summary.bind(service)
    const originalDiff = service.diff.bind(service)

    const stateOf = (sessionId: string): SessionState => {
      let state = states.get(sessionId)
      if (state === undefined) {
        state = { pending: new Map(), turns: new Map() }
        states.set(sessionId, state)
      }
      return state
    }

    const remember = (sessionId: string, turn: number, path: string): void => {
      const state = stateOf(sessionId)
      let paths = state.turns.get(turn)
      if (paths === undefined) {
        paths = new Set()
        state.turns.set(turn, paths)
      }
      paths.add(path)
    }

    const filter = (sessionId: string, summary: ChangesSummary): { summary: ChangesSummary; indexes: number[] } => {
      const paths = states.get(sessionId)?.turns.get(summary.turn) ?? new Set<string>()
      const indexes: number[] = []
      const files = summary.files.filter((file, index) => {
        const absolute = resolve(summary.cwd, file.path)
        if (![...paths].some(path => resolve(summary.cwd, path) === absolute)) return false
        indexes.push(index)
        return true
      })
      return {
        summary: {
          ...summary,
          files,
          total: files.length,
          added: files.reduce((total, file) => total + file.added, 0),
          deleted: files.reduce((total, file) => total + file.deleted, 0),
        },
        indexes,
      }
    }

    service.summary = (sessionId, seq) => {
      const summary = originalSummary(sessionId, seq)
      return summary === undefined ? undefined : filter(sessionId, summary).summary
    }
    service.diff = async (sessionId, seq, index, signal) => {
      const summary = originalSummary(sessionId, seq)
      if (summary === undefined) return undefined
      const originalIndex = filter(sessionId, summary).indexes[index]
      return originalIndex === undefined ? undefined : originalDiff(sessionId, seq, originalIndex, signal)
    }

    const onEvent = (session: SessionLike, event: SessionEventLike): void => {
      const turn = typeof event.data.turn === 'number' ? event.data.turn : undefined
      if (turn === undefined) return
      const state = stateOf(session.id)
      if (event.type === 'tool/call') {
        const callId = typeof event.data.callId === 'string' ? event.data.callId : undefined
        const path = mutationPath(event.data.name, event.data.arguments)
        if (callId !== undefined && path !== undefined) state.pending.set(callId, { turn, path })
        return
      }
      if (event.type !== 'tool/result') return
      const message = event.data.message
      if (!isRecord(message)) return
      const source = message.source
      const callId = isRecord(source) && typeof source.callId === 'string' ? source.callId : undefined
      const pending = callId === undefined ? undefined : state.pending.get(callId)
      if (callId !== undefined) state.pending.delete(callId)
      if (pending === undefined || message.isError === true) return
      const metaPath = isRecord(event.data.meta) && typeof event.data.meta.path === 'string' ? event.data.meta.path : pending.path
      remember(session.id, pending.turn, metaPath)
    }

    ctx.on('session/event', onEvent as never, { global: true })
    ctx.on('session/disposed', (session: SessionLike) => {
      states.delete(session.id)
    }, { global: true })
    ctx.effect(() => () => {
      service.summary = originalSummary
      service.diff = originalDiff
      states.clear()
    }, 'useful-tools: current-session changed files')
  })
}

function mutationPath(name: unknown, rawArguments: unknown): string | undefined {
  if (typeof name !== 'string' || typeof rawArguments !== 'string') return undefined
  let args: unknown
  try {
    args = JSON.parse(rawArguments)
  } catch {
    return undefined
  }
  if (!isRecord(args)) return undefined
  if (name === 'write' || name === 'edit') return stringPath(args.file_path)
  if (name === 'str_replace_editor') return stringPath(args.path)
  return undefined
}

function stringPath(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value : undefined
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

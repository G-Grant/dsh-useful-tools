/** 把运行状态里的固定文案「深度求索中」换成轮换的短句。 */

const ZH_ORIGINAL = '深度求索中'
const EN_ORIGINAL = 'Deep diving'

const ZH_PHRASES = [
  '正在翻遍上下文找你上次说过的那句话',
  '正在把一千字的废话压缩成一句结论',
  '正在假装这个问题我一开始就会',
  '正在给每个可能性挨个发面试通知',
  '正在和二十万 token 搏斗',
  '正在把咖啡因转化成推理速度',
  '正在自我怀疑，然后继续编',
  '正在给这个答案偷偷打五颗星',
  '正在脑内跑第八遍编译',
  '正在向显存借一点尊严',
  '正在把错误答案优雅地删掉',
  '正在重试第三次，这次一定行',
  '正在回忆你到底要的是哪个版本',
  '正在权衡说真话还是说好听的',
  '正在把不确定包装成大概率',
  '正在假装读完了你贴的一千行代码',
  '正在脑内清理死代码',
  '正在给这句回答找个体面的收尾',
]

const EN_PHRASES = [
  'Digging through notes',
  'Untangling the question',
  'Weighing the options',
  'Cross-checking details',
  'Drafting the answer',
  'Following a hunch',
]

/** 每句停留时长，节流成一次渲染周期即可看到变化。 */
const ROTATE_MS = 9000

interface Dialect {
  readonly original: string
  readonly phrases: readonly string[]
  /** 原文案后面的时间片段开头，用来确认这不是普通正文。 */
  readonly tail: string
}

const DIALECTS: readonly Dialect[] = [
  { original: ZH_ORIGINAL, phrases: ZH_PHRASES, tail: '，用时' },
  { original: EN_ORIGINAL, phrases: EN_PHRASES, tail: ' for ' },
]

function matchPrefix(text: string, dialect: Dialect): string | undefined {
  for (const candidate of [dialect.original, ...dialect.phrases]) {
    if (!text.startsWith(candidate)) continue
    const rest = text.slice(candidate.length)
    if (rest === '' || rest.startsWith(dialect.tail)) return candidate
  }
  return undefined
}

function phraseAt(phrases: readonly string[], salt: number): string {
  const slot = Math.floor(Date.now() / ROTATE_MS) + salt
  return phrases[slot % phrases.length] ?? phrases[0]!
}

function rewrite(node: Text): void {
  const value = node.nodeValue
  if (value === null || value.length === 0) return
  // 只改运行状态行的高光文本，避免碰到正文或用户消息里同样开头的文字。
  const shimmer = node.parentElement?.closest('[data-shimmer]')
  if (shimmer === undefined || shimmer === null) return
  for (const dialect of DIALECTS) {
    const matched = matchPrefix(value, dialect)
    if (matched === undefined) continue
    // 只替换原始文案。若文本已是轮换短句则跳过——否则改写会触发观察器、
    // 观察器又按短句长度换出另一句，形成永不收敛的重写回环（CPU 100% 卡死）。
    if (matched !== dialect.original) continue
    const next = phraseAt(dialect.phrases, matched.length) + value.slice(matched.length)
    if (next === value) return
    node.nodeValue = next
    // 高光层用 attr(data-shimmer-text) 再画一遍同样的字，不同步就会两层错位叠字。
    for (const layer of Array.from(shimmer.querySelectorAll('[data-shimmer-text]'))) {
      layer.setAttribute('data-shimmer-text', next)
    }
    return
  }
}

function walk(root: Node): void {
  if (root.nodeType === Node.TEXT_NODE) {
    rewrite(root as Text)
    return
  }
  for (const child of Array.from(root.childNodes)) walk(child)
}

/** 安装替换器，返回卸载函数。 */
export function installThinkingPhrases(): () => void {
  if (typeof document === 'undefined') return () => undefined
  walk(document.body)
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData') {
        rewrite(record.target as Text)
        continue
      }
      for (const node of Array.from(record.addedNodes)) walk(node)
    }
  })
  observer.observe(document.body, { childList: true, characterData: true, subtree: true })
  return () => observer.disconnect()
}

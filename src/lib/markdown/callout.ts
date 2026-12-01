import type MarkdownIt from 'markdown-it'
import type { StateCore } from 'markdown-it'

export interface CalloutMeta {
  color: string
  label: string
  icon: string
}

export interface ParsedCalloutHeader {
  type: string
  fold: '+' | '-' | null
  title: string
}

const CALLOUT_HEADER_RE = /^\[!([a-zA-Z0-9_-]+)\]([+-])?(?:\s+(.*))?$/

const svg = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`

const ICONS = {
  note: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
  info: svg('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>'),
  todo: svg('<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>'),
  tip: svg('<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>'),
  success: svg('<path d="M20 6 9 17l-5-5"/>'),
  question: svg('<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>'),
  warning: svg('<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>'),
  danger: svg('<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>'),
  failure: svg('<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>'),
  example: svg('<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>'),
  quote: svg('<path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/>'),
}

const CALLOUT_ALIASES: Record<string, CalloutMeta> = {
  note: { color: '68, 138, 255', label: 'Note', icon: ICONS.note },
  abstract: { color: '0, 176, 255', label: 'Abstract', icon: ICONS.example },
  summary: { color: '0, 176, 255', label: 'Summary', icon: ICONS.example },
  tldr: { color: '0, 176, 255', label: 'TL;DR', icon: ICONS.example },
  info: { color: '0, 184, 212', label: 'Info', icon: ICONS.info },
  todo: { color: '83, 155, 245', label: 'Todo', icon: ICONS.todo },
  tip: { color: '0, 191, 165', label: 'Tip', icon: ICONS.tip },
  hint: { color: '0, 191, 165', label: 'Hint', icon: ICONS.tip },
  important: { color: '0, 191, 165', label: 'Important', icon: ICONS.tip },
  success: { color: '8, 185, 78', label: 'Success', icon: ICONS.success },
  check: { color: '8, 185, 78', label: 'Check', icon: ICONS.success },
  done: { color: '8, 185, 78', label: 'Done', icon: ICONS.success },
  question: { color: '236, 117, 0', label: 'Question', icon: ICONS.question },
  help: { color: '236, 117, 0', label: 'Help', icon: ICONS.question },
  faq: { color: '236, 117, 0', label: 'FAQ', icon: ICONS.question },
  warning: { color: '236, 117, 0', label: 'Warning', icon: ICONS.warning },
  caution: { color: '236, 117, 0', label: 'Caution', icon: ICONS.warning },
  attention: { color: '236, 117, 0', label: 'Attention', icon: ICONS.warning },
  failure: { color: '233, 49, 71', label: 'Failure', icon: ICONS.failure },
  fail: { color: '233, 49, 71', label: 'Fail', icon: ICONS.failure },
  missing: { color: '233, 49, 71', label: 'Missing', icon: ICONS.failure },
  danger: { color: '233, 49, 71', label: 'Danger', icon: ICONS.danger },
  error: { color: '233, 49, 71', label: 'Error', icon: ICONS.danger },
  bug: { color: '233, 49, 71', label: 'Bug', icon: ICONS.warning },
  example: { color: '120, 82, 238', label: 'Example', icon: ICONS.example },
  quote: { color: '158, 158, 158', label: 'Quote', icon: ICONS.quote },
  cite: { color: '158, 158, 158', label: 'Cite', icon: ICONS.quote },
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export const CALLOUT_PRESETS = [
  'note', 'info', 'todo', 'tip', 'success', 'question', 'warning', 'danger', 'bug', 'example', 'quote',
] as const

export function getCalloutMeta(type: string): CalloutMeta {
  const key = type.toLowerCase()
  return CALLOUT_ALIASES[key] ?? {
    color: '68, 138, 255',
    label: type.charAt(0).toUpperCase() + type.slice(1).toLowerCase(),
    icon: ICONS.note,
  }
}

export function parseCalloutHeader(raw: string): ParsedCalloutHeader | null {
  const m = raw.trim().match(CALLOUT_HEADER_RE)
  if (!m) return null
  const type = m[1].toLowerCase()
  const fold = (m[2] as '+' | '-' | undefined) ?? null
  const title = (m[3] ?? '').trim() || getCalloutMeta(type).label
  return { type, fold, title }
}

function findBlockquoteClose(tokens: StateCore['tokens'], openIdx: number): number {
  let depth = 0
  for (let i = openIdx; i < tokens.length; i++) {
    if (tokens[i].type === 'blockquote_open') depth++
    else if (tokens[i].type === 'blockquote_close') {
      depth--
      if (depth === 0) return i
    }
  }
  return -1
}

function buildCalloutOpenHtml(parsed: ParsedCalloutHeader): string {
  const meta = getCalloutMeta(parsed.type)
  const titleHtml = `<span class="callout-icon">${meta.icon}</span><span class="callout-title-inner">${escapeHtml(parsed.title)}</span>`
  const attrs = `class="callout" data-callout="${escapeHtml(parsed.type)}" style="--callout-color: ${meta.color}"`
  if (parsed.fold) {
    const openAttr = parsed.fold === '+' ? ' open' : ''
    return `<details ${attrs}${openAttr}><summary class="callout-title">${titleHtml}</summary><div class="callout-content">`
  }
  return `<div ${attrs}><div class="callout-title">${titleHtml}</div><div class="callout-content">`
}

export const calloutPlugin = (md: InstanceType<typeof MarkdownIt>) => {
  md.core.ruler.after('inline', 'callouts', (state: StateCore) => {
    const tokens = state.tokens
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].type !== 'blockquote_open') continue
      if (tokens[i + 1]?.type !== 'paragraph_open' || tokens[i + 2]?.type !== 'inline') continue

      const inline = tokens[i + 2]
      const first = inline.children?.[0]
      if (!first || first.type !== 'text') continue

      const parsed = parseCalloutHeader(first.content)
      if (!parsed) continue

      const closeIdx = findBlockquoteClose(tokens, i)
      if (closeIdx === -1) continue

      const openTok = new state.Token('html_block', '', 0)
      openTok.content = buildCalloutOpenHtml(parsed)
      const closeTok = new state.Token('html_block', '', 0)
      closeTok.content = parsed.fold ? '</div></details>' : '</div></div>'

      tokens[i] = openTok
      tokens[closeIdx] = closeTok

      // Hapus baris header [!TIPE] (termasuk softbreak/hardbreak setelahnya), atau hapus paragraf pembuka bila kosong
      const brIdx = inline.children!.findIndex((c) => c.type === 'softbreak' || c.type === 'hardbreak')
      if (brIdx !== -1) {
        inline.children!.splice(0, brIdx + 1)
      } else {
        inline.children!.length = 0
      }
      if (inline.children!.length === 0 && tokens[i + 3]?.type === 'paragraph_close') {
        tokens.splice(i + 1, 3)
      }
    }
  })
}

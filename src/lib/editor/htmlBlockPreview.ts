import { EditorView, Decoration, WidgetType, type DecorationSet } from '@codemirror/view'
import { StateField, type EditorState, type Extension, type Range } from '@codemirror/state'
import { syntaxTree } from '@codemirror/language'
import DOMPurify from 'dompurify'
import { resolveHtmlImageUrl } from '@/lib/markdown/image'
import { openTarget } from './livePreview'
import { sanitizeInlineStyle } from './inlineDecorations'
import { useVaultStore } from '@/stores/vault'

const ALLOWED_URI =
  /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|asset|blob):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i

function sanitizeHtmlBlock(rawHtml: string, vaultPath?: string, dataDir?: string): string {
  const withResolvedImages = rawHtml.replace(
    /(<img\b[^>]*\bsrc\s*=\s*["'])([^"']+)(["'][^>]*>)/gi,
    (_m, pre: string, src: string, post: string) => `${pre}${resolveHtmlImageUrl(src, vaultPath, dataDir)}${post}`,
  )
  const clean = DOMPurify.sanitize(withResolvedImages, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['align', 'target', 'loading'],
    FORBID_TAGS: ['style', 'link', 'iframe', 'object', 'embed', 'script'],
    ALLOWED_URI_REGEXP: ALLOWED_URI,
  }).trim()
  if (!clean) return ''

  const tpl = document.createElement('template')
  tpl.innerHTML = clean
  for (const el of tpl.content.querySelectorAll<HTMLElement>('[style]')) {
    const safe = sanitizeInlineStyle(el.getAttribute('style') ?? '')
    if (safe) el.setAttribute('style', safe)
    else el.removeAttribute('style')
  }
  return tpl.innerHTML.trim()
}

class HtmlBlockWidget extends WidgetType {
  constructor(
    readonly html: string,
    readonly from: number,
    readonly revealOnCursor: boolean,
  ) {
    super()
  }

  eq(other: HtmlBlockWidget): boolean {
    return this.html === other.html && this.revealOnCursor === other.revealOnCursor
  }

  toDOM(view: EditorView): HTMLElement {
    const wrap = document.createElement('div')
    wrap.className = 'cm-lp-html-block'
    wrap.style.whiteSpace = 'normal'
    wrap.style.position = 'relative'
    wrap.style.overflow = 'hidden'
    wrap.innerHTML = this.html

    for (const img of Array.from(wrap.querySelectorAll('img'))) {
      img.style.display = 'inline-block'
      img.style.verticalAlign = 'middle'
      img.style.margin = '2px'
      img.style.maxWidth = '100%'
      img.style.height = img.getAttribute('height') ? `${img.getAttribute('height')}px` : 'auto'
      img.addEventListener('error', () => {
        const label = img.getAttribute('alt')
        if (label) {
          const pill = document.createElement('span')
          pill.textContent = label
          pill.className = 'cm-lp-code'
          img.replaceWith(pill)
        } else {
          img.remove()
        }
      })
    }

    for (const anchor of Array.from(wrap.querySelectorAll('a'))) {
      anchor.addEventListener('click', (e: MouseEvent) => {
        const href = anchor.getAttribute('href')
        if (!href) return
        e.preventDefault()
        e.stopPropagation()
        if (!this.revealOnCursor || e.ctrlKey || e.metaKey) {
          openTarget(href)
        }
      })
    }

    if (this.revealOnCursor) {
      wrap.addEventListener('mousedown', (e) => {
        if ((e.target as HTMLElement).closest('a')) return
        e.preventDefault()
        view.dispatch({ selection: { anchor: this.from } })
        view.focus()
      })
    }

    return wrap
  }

  ignoreEvent(): boolean {
    return false
  }
}

function build(state: EditorState, opts: { revealOnCursor: boolean }): DecorationSet {
  const out: Range<Decoration>[] = []
  const vault = useVaultStore().current
  const vaultPath = vault?.path
  const dataDir = vault?.dataDir

  const cursorLines = new Set<number>()
  if (opts.revealOnCursor) {
    for (const r of state.selection.ranges) {
      const a = state.doc.lineAt(r.from).number
      const b = state.doc.lineAt(r.to).number
      for (let l = a; l <= b; l++) cursorLines.add(l)
    }
  }

  const touchesCursor = (from: number, to: number): boolean => {
    if (!opts.revealOnCursor) return false
    const a = state.doc.lineAt(from).number
    const b = state.doc.lineAt(to).number
    for (let l = a; l <= b; l++) if (cursorLines.has(l)) return true
    return false
  }

  syntaxTree(state).iterate({
    enter: (ref) => {
      if (ref.name !== 'HTMLBlock') return
      if (touchesCursor(ref.from, ref.to)) return false

      const raw = state.sliceDoc(ref.from, ref.to)
      const clean = sanitizeHtmlBlock(raw, vaultPath, dataDir)
      if (!clean) return false

      out.push(
        Decoration.replace({
          widget: new HtmlBlockWidget(clean, ref.from, opts.revealOnCursor),
          block: true,
        }).range(ref.from, ref.to),
      )
      return false
    },
  })

  return Decoration.set(out, true)
}

export function htmlBlockPreview(opts: { revealOnCursor: boolean }): Extension {
  return StateField.define<DecorationSet>({
    create: (state) => build(state, opts),
    update: (deco, tr) =>
      tr.docChanged || tr.selection || syntaxTree(tr.state) !== syntaxTree(tr.startState)
        ? build(tr.state, opts)
        : deco,
    provide: (f) => EditorView.decorations.from(f),
  })
}

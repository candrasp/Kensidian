import {
  EditorView,
  ViewPlugin,
  Decoration,
  WidgetType,
  type DecorationSet,
  type ViewUpdate,
} from '@codemirror/view'
import type { EditorState, Range } from '@codemirror/state'
import { syntaxTree } from '@codemirror/language'
import type { SyntaxNode } from '@lezer/common'
import { isImageFile, resolveImageUrl } from '@/lib/markdown/image'
import { extractNoteExcerpt } from '@/lib/markdown/excerpt'
import { renderMarkdown } from '@/lib/markdown/render'
import { ipc } from '@/lib/ipc'
import { useTabsStore } from '@/stores/tabs'
import { useVaultStore } from '@/stores/vault'

const CODE_NODES = new Set(['InlineCode', 'FencedCode', 'CodeBlock', 'CodeText'])
const AUDIO_EXT = /\.(mp3|wav|ogg|m4a|flac|aac)$/i
const VIDEO_EXT = /\.(mp4|webm|mov|mkv)$/i
const PDF_EXT = /\.pdf$/i

function inCode(state: EditorState, pos: number): boolean {
  for (let n: SyntaxNode | null = syntaxTree(state).resolveInner(pos, 1); n; n = n.parent) {
    if (CODE_NODES.has(n.name)) return true
  }
  return false
}

function makePlaceholder(title: string, detail: string): HTMLElement {
  const box = document.createElement('div')
  box.className = 'my-1.5 rounded-sm border border-line bg-panel-alt px-3 py-2 text-xs text-fg-muted flex items-center justify-between gap-2'
  box.style.textIndent = '0'
  const left = document.createElement('span')
  left.className = 'font-medium text-fg truncate'
  left.textContent = title
  const right = document.createElement('span')
  right.className = 'text-fg-faint shrink-0'
  right.textContent = detail
  box.append(left, right)
  return box
}

class MediaEmbedWidget extends WidgetType {
  constructor(
    readonly kind: 'audio' | 'video' | 'pdf',
    readonly file: string,
    readonly url: string,
    readonly subPart: string,
  ) {
    super()
  }
  eq(o: MediaEmbedWidget) {
    return o.kind === this.kind && o.url === this.url && o.subPart === this.subPart
  }
  toDOM(view: EditorView) {
    const wrap = document.createElement('div')
    wrap.className = 'my-2 rounded-md border border-line bg-panel-alt p-2.5 text-xs text-fg'
    wrap.style.textIndent = '0'

    if (this.kind === 'pdf') {
      const page = this.subPart.match(/^page=(\d+)$/i)?.[1]
      const card = makePlaceholder(this.file, page ? `PDF • Halaman ${page}` : 'PDF')
      card.classList.remove('my-1.5')
      card.classList.add('cursor-pointer', 'hover:bg-hover')
      card.addEventListener('click', () => ipc.revealInFileManager(this.file).catch(() => {}))
      return card
    }

    const header = document.createElement('div')
    header.className = 'mb-1.5 text-fg-muted font-medium truncate'
    header.textContent = this.file
    wrap.appendChild(header)

    const media = document.createElement(this.kind)
    media.controls = true
    media.preload = 'metadata'
    media.src = this.url
    media.className = this.kind === 'video' ? 'w-full max-h-80 rounded-sm bg-black/20' : 'w-full'
    media.addEventListener('error', () => {
      wrap.replaceWith(makePlaceholder(this.file, 'Media tidak ditemukan'))
      view.requestMeasure()
    })
    wrap.appendChild(media)
    return wrap
  }
  ignoreEvent() {
    return true
  }
}

class NoteEmbedWidget extends WidgetType {
  constructor(
    readonly rawTarget: string,
    readonly notePath: string,
    readonly subPart: string,
    readonly activePath: string | null,
  ) {
    super()
  }
  eq(o: NoteEmbedWidget) {
    return o.notePath === this.notePath && o.subPart === this.subPart && o.activePath === this.activePath
  }
  toDOM(view: EditorView) {
    const wrap = document.createElement('div')
    wrap.className = 'my-2 rounded-md border-l-2 border-accent bg-panel-alt/60 border border-line/70 px-3 py-2 text-xs'
    wrap.style.textIndent = '0'

    const head = document.createElement('div')
    head.className = 'flex items-center justify-between gap-2 mb-1.5 text-fg-muted'
    const title = document.createElement('button')
    title.type = 'button'
    title.className = 'font-medium text-accent hover:underline cursor-pointer truncate text-left'
    title.textContent = this.rawTarget
    title.addEventListener('click', (e) => {
      e.preventDefault()
      e.stopPropagation()
      useTabsStore().openPath(this.notePath)
    })
    head.appendChild(title)
    wrap.appendChild(head)

    const body = document.createElement('div')
    body.className = 'view-content max-h-72 overflow-y-auto text-sm text-fg'
    if (this.notePath === this.activePath && !this.subPart) {
      body.textContent = 'Transklusi diri sendiri dibatasi untuk mencegah rekursi.'
      body.className = 'text-fg-faint italic'
      wrap.appendChild(body)
      return wrap
    }

    body.textContent = 'Memuat...'
    wrap.appendChild(body)

    const vault = useVaultStore().current
    ipc.noteRead(this.notePath)
      .then((res) => {
        const excerpt = extractNoteExcerpt(res.content, this.subPart)
        if (excerpt === null) {
          body.className = 'text-fg-faint italic'
          body.textContent = `Bagian "${this.subPart}" tidak ditemukan.`
        } else {
          body.innerHTML = renderMarkdown(excerpt, vault?.path, vault?.dataDir).html
        }
        view.requestMeasure()
      })
      .catch(() => {
        body.className = 'text-fg-faint italic'
        body.textContent = `Catatan "${this.rawTarget}" tidak ditemukan.`
        view.requestMeasure()
      })

    return wrap
  }
  ignoreEvent() {
    return true
  }
}

export function embedPreview(opts: { revealOnCursor: boolean }) {
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet
      constructor(view: EditorView) {
        this.decorations = this.build(view)
      }
      update(u: ViewUpdate) {
        const treeChanged = syntaxTree(u.state) !== syntaxTree(u.startState)
        if (u.docChanged || u.selectionSet || u.viewportChanged || treeChanged) {
          this.decorations = this.build(u.view)
        }
      }
      build(view: EditorView): DecorationSet {
        const ranges: Range<Decoration>[] = []
        const { state } = view
        const vault = useVaultStore().current
        const activePath = useTabsStore().activePath
        const cursorLines = new Set<number>()
        if (opts.revealOnCursor && !state.readOnly) {
          for (const r of state.selection.ranges) {
            const a = state.doc.lineAt(r.from).number
            const b = state.doc.lineAt(r.to).number
            for (let l = a; l <= b; l++) cursorLines.add(l)
          }
        }
        const revealed = (from: number, to: number) => {
          if (!opts.revealOnCursor || state.readOnly) return false
          const a = state.doc.lineAt(from).number
          const b = state.doc.lineAt(to).number
          for (let l = a; l <= b; l++) if (cursorLines.has(l)) return true
          return false
        }

        const re = /!\[\[([^\]\n]+)\]\]/g
        for (const { from, to } of view.visibleRanges) {
          const text = state.sliceDoc(from, to)
          let m: RegExpExecArray | null
          while ((m = re.exec(text)) !== null) {
            const s = from + m.index
            const e = s + m[0].length
            if (inCode(state, s) || revealed(s, e)) continue
            const targetPart = m[1].split('|')[0].trim()
            const hashIdx = targetPart.indexOf('#')
            const filePart = (hashIdx >= 0 ? targetPart.slice(0, hashIdx) : targetPart).trim()
            const subPart = (hashIdx >= 0 ? targetPart.slice(hashIdx + 1) : '').trim()
            if (isImageFile(filePart)) continue

            let widget: WidgetType
            if (AUDIO_EXT.test(filePart)) {
              widget = new MediaEmbedWidget('audio', filePart, resolveImageUrl(filePart, vault?.path, vault?.dataDir), subPart)
            } else if (VIDEO_EXT.test(filePart)) {
              widget = new MediaEmbedWidget('video', filePart, resolveImageUrl(filePart, vault?.path, vault?.dataDir), subPart)
            } else if (PDF_EXT.test(filePart)) {
              widget = new MediaEmbedWidget('pdf', filePart, resolveImageUrl(filePart, vault?.path, vault?.dataDir), subPart)
            } else {
              const notePath = !filePart && activePath ? activePath : filePart.endsWith('.md') ? filePart : `${filePart}.md`
              widget = new NoteEmbedWidget(targetPart, notePath, subPart, activePath)
            }
            ranges.push(Decoration.replace({ widget }).range(s, e))
          }
        }
        return Decoration.set(ranges, true)
      }
    },
    { decorations: (v) => v.decorations },
  )
}

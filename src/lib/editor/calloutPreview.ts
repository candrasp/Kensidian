import { EditorView, Decoration, WidgetType, type DecorationSet } from '@codemirror/view'
import {
  StateEffect,
  StateField,
  type EditorState,
  type Extension,
  type Range,
} from '@codemirror/state'
import { syntaxTree, ensureSyntaxTree } from '@codemirror/language'
import type { SyntaxNode } from '@lezer/common'
import { getCalloutMeta, parseCalloutHeader, type ParsedCalloutHeader } from '@/lib/markdown/callout'

type Opts = { revealOnCursor: boolean }

const toggleCalloutFold = StateEffect.define<{ pos: number; folded: boolean }>()

const foldState = StateField.define<Map<number, boolean>>({
  create: () => new Map(),
  update(map, tr) {
    let next = map
    if (tr.docChanged && map.size) {
      next = new Map()
      for (const [pos, val] of map) next.set(tr.changes.mapPos(pos, 1), val)
    }
    for (const e of tr.effects) {
      if (e.is(toggleCalloutFold)) {
        if (next === map) next = new Map(map)
        next.set(e.value.pos, e.value.folded)
      }
    }
    return next
  },
})

function getListDepth(node: SyntaxNode): number {
  let depth = 0
  for (let p: SyntaxNode | null = node.parent; p; p = p.parent) {
    if (p.name === 'BulletList' || p.name === 'OrderedList') depth++
  }
  return Math.min(Math.max(0, depth), 4)
}

export function matchCalloutBlockquote(state: EditorState, node: SyntaxNode): ParsedCalloutHeader | null {
  const openLine = state.doc.lineAt(node.from)
  const raw = state.sliceDoc(node.from, openLine.to).replace(/^>\s?/, '')
  return parseCalloutHeader(raw)
}

class CalloutHeaderWidget extends WidgetType {
  constructor(
    readonly title: string,
    readonly icon: string,
    readonly color: string,
    readonly pos: number,
    readonly foldable: boolean,
    readonly folded: boolean,
    readonly depth: number,
  ) {
    super()
  }

  eq(o: CalloutHeaderWidget) {
    return (
      o.title === this.title &&
      o.color === this.color &&
      o.pos === this.pos &&
      o.foldable === this.foldable &&
      o.folded === this.folded &&
      o.depth === this.depth
    )
  }

  get estimatedHeight() {
    return 36
  }

  toDOM(view: EditorView) {
    const indentCls = this.depth > 0 ? ` cm-lp-indent-${this.depth}` : ''
    const foldCls = this.folded ? ' is-folded' : ''
    const wrap = document.createElement('div')
    wrap.className = `cm-lp-callout-head${foldCls}${indentCls}`
    wrap.style.setProperty('--callout-color', this.color)

    const icon = document.createElement('span')
    icon.className = 'callout-icon'
    icon.innerHTML = this.icon

    const title = document.createElement('span')
    title.className = 'callout-title-inner'
    title.textContent = this.title
    wrap.append(icon, title)

    if (this.foldable) {
      const arrow = document.createElement('span')
      arrow.className = 'callout-fold'
      arrow.textContent = this.folded ? '▸' : '▾'
      wrap.append(arrow)
      wrap.addEventListener('mousedown', (e) => e.preventDefault())
      wrap.addEventListener('click', (e) => {
        e.preventDefault()
        view.dispatch({ effects: toggleCalloutFold.of({ pos: this.pos, folded: !this.folded }) })
      })
    } else {
      wrap.addEventListener('mousedown', (e) => {
        e.preventDefault()
        view.dispatch({ selection: { anchor: this.pos } })
        view.focus()
      })
    }
    return wrap
  }

  ignoreEvent() {
    return true
  }
}

interface CalloutCtx {
  state: EditorState
  opts: Opts
  folds: Map<number, boolean>
  out: Range<Decoration>[]
}

function addCalloutDecorations(ctx: CalloutCtx, node: SyntaxNode, parsed: ParsedCalloutHeader) {
  const { state, opts, folds, out } = ctx
  const sel = state.selection.ranges
  const meta = getCalloutMeta(parsed.type)
  const openLine = state.doc.lineAt(node.from)
  const endLine = state.doc.lineAt(node.to)
  const depth = getListDepth(node)
  const indentCls = depth > 0 ? ` cm-lp-indent-${depth}` : ''
  const foldable = parsed.fold !== null
  const isFolded = foldable && (folds.get(openLine.from) ?? parsed.fold === '-')
  const touchesBlock = opts.revealOnCursor && sel.some((r) => r.from < node.to && r.to > node.from)

  if (isFolded && !touchesBlock) {
    const widget = new CalloutHeaderWidget(parsed.title, meta.icon, meta.color, openLine.from, true, true, depth)
    out.push(Decoration.replace({ widget, block: true }).range(openLine.from, endLine.to))
    return
  }

  const singleLine = openLine.number === endLine.number
  const touchesHeader = opts.revealOnCursor && sel.some((r) => r.from <= openLine.to && r.to >= openLine.from)
  const styleAttr = { style: `--callout-color: ${meta.color}` }

  if (!touchesHeader) {
    const widget = new CalloutHeaderWidget(parsed.title, meta.icon, meta.color, openLine.from, foldable, singleLine, depth)
    out.push(Decoration.replace({ widget, block: true }).range(openLine.from, openLine.to))
  } else {
    const lastCls = singleLine ? ' cm-lp-callout-last' : ''
    out.push(Decoration.line({ class: `cm-lp-callout cm-lp-callout-first${lastCls}${indentCls}`, attributes: styleAttr }).range(openLine.from))
  }

  for (let l = openLine.number + 1; l <= endLine.number; l++) {
    const lastCls = l === endLine.number ? ' cm-lp-callout-last' : ''
    out.push(Decoration.line({ class: `cm-lp-callout${lastCls}${indentCls}`, attributes: styleAttr }).range(state.doc.line(l).from))
  }
}

function buildCallouts(state: EditorState, opts: Opts): DecorationSet {
  const out: Range<Decoration>[] = []
  const folds = state.field(foldState)
  const tree = ensureSyntaxTree(state, state.doc.length, 50) ?? syntaxTree(state)
  const ctx: CalloutCtx = { state, opts, folds, out }

  tree.iterate({
    enter: (ref) => {
      if (ref.name !== 'Blockquote') return
      const parsed = matchCalloutBlockquote(state, ref.node)
      if (!parsed) return
      addCalloutDecorations(ctx, ref.node, parsed)
      return false
    },
  })

  return Decoration.set(out, true)
}

export function calloutPreview(opts: Opts): Extension {
  const field = StateField.define<DecorationSet>({
    create: (state) => buildCallouts(state, opts),
    update: (deco, tr) =>
      tr.docChanged ||
      tr.selection ||
      tr.effects.some((e) => e.is(toggleCalloutFold)) ||
      syntaxTree(tr.state) !== syntaxTree(tr.startState)
        ? buildCallouts(tr.state, opts)
        : deco,
    provide: (f) => EditorView.decorations.from(f),
  })

  return [foldState, field]
}

export function insertCallout(view: EditorView, type: string) {
  const { state } = view
  const range = state.selection.main
  const startLine = state.doc.lineAt(range.from)
  const endLine = state.doc.lineAt(range.to)
  const tag = `> [!${type.toUpperCase()}]\n`

  if (range.empty && startLine.text.trim() === '') {
    const insert = `${tag}> `
    view.dispatch({
      changes: { from: startLine.from, to: startLine.to, insert },
      selection: { anchor: startLine.from + insert.length },
      scrollIntoView: true,
    })
    view.focus()
    return
  }

  const changes: { from: number; to: number; insert: string }[] = [{ from: startLine.from, to: startLine.from, insert: tag }]
  for (let l = startLine.number; l <= endLine.number; l++) {
    const line = state.doc.line(l)
    if (!line.text.startsWith('> ')) changes.push({ from: line.from, to: line.from, insert: '> ' })
  }
  view.dispatch({ changes, scrollIntoView: true })
  view.focus()
}

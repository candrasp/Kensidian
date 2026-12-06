import { autocompletion, type CompletionContext, type CompletionResult } from '@codemirror/autocomplete'
import { syntaxTree } from '@codemirror/language'
import type { EditorView } from '@codemirror/view'
import { ipc, type NoteRef } from '@/lib/ipc'

let cachedNotes: NoteRef[] = []
let cachedAt = 0
const CACHE_TTL_MS = 3000

async function getNotes(): Promise<NoteRef[]> {
  const now = Date.now()
  if (now - cachedAt < CACHE_TTL_MS && cachedNotes.length > 0) {
    return cachedNotes
  }
  try {
    cachedNotes = await ipc.vaultListNotes()
    cachedAt = now
  } catch {
    return cachedNotes
  }
  return cachedNotes
}

function isInsideCode(context: CompletionContext): boolean {
  for (let n = syntaxTree(context.state).resolveInner(context.pos, -1) as { name: string; parent: unknown } | null; n; n = n.parent as typeof n) {
    if (n.name === 'InlineCode' || n.name === 'FencedCode' || n.name === 'CodeBlock') return true
  }
  return false
}

function applyWikilink(target: string) {
  return (view: EditorView, _completion: unknown, from: number, to: number) => {
    const afterTwo = view.state.sliceDoc(to, to + 2)
    const afterOne = view.state.sliceDoc(to, to + 1)
    if (afterTwo === ']]') {
      view.dispatch({
        changes: { from, to, insert: target },
        selection: { anchor: from + target.length + 2 },
      })
    } else if (afterOne === ']') {
      view.dispatch({
        changes: { from, to: to + 1, insert: `${target}]]` },
        selection: { anchor: from + target.length + 2 },
      })
    } else {
      view.dispatch({
        changes: { from, to, insert: `${target}]]` },
        selection: { anchor: from + target.length + 2 },
      })
    }
  }
}

async function wikilinkSource(context: CompletionContext): Promise<CompletionResult | null> {
  const match = context.matchBefore(/\[\[[^\]\n]*$/)
  if (!match || isInsideCode(context)) return null

  const notes = await getNotes()
  const options = notes.map((note) => {
    const cleanPath = note.path.replace(/\.md$/i, '')
    const name = note.name.replace(/\.md$/i, '')
    return {
      label: name,
      detail: note.path.includes('/') ? cleanPath : undefined,
      type: 'text',
      apply: applyWikilink(cleanPath),
    }
  })

  return {
    from: match.from + 2,
    options,
    validFor: /^[^\]\n]*$/,
  }
}

export function wikilinkComplete() {
  return autocompletion({
    override: [wikilinkSource],
    activateOnTyping: true,
    icons: false,
  })
}

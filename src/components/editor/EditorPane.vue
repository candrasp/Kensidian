<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { EditorView, keymap, highlightActiveLine, scrollPastEnd } from '@codemirror/view'
import { EditorState, Compartment, Annotation, Transaction, type Extension } from '@codemirror/state'
import { defaultKeymap, history, historyKeymap, indentMore, indentLess } from '@codemirror/commands'
import { markdown } from '@codemirror/lang-markdown'
import { ensureSyntaxTree, forceParsing, indentUnit } from '@codemirror/language'
import { resolveCodeLanguage } from '@/lib/editor/codeLanguages'
import { GFM } from '@lezer/markdown'
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete'
import { openSearchPanel, search, searchKeymap } from '@codemirror/search'
import { CustomSearchPanel } from '@/lib/editor/searchPanel'
import { baseTheme, markdownHighlightStyle } from '@/lib/editor/theme'
import {
  toggleInlineMark,
  insertLink,
} from '@/lib/editor/commands'
import { useTabsStore } from '@/stores/tabs'
import { useVaultStore } from '@/stores/vault'
import { useToastStore } from '@/stores/toast'
import { t } from '@/lib/i18n/id'
import { ipc } from '@/lib/ipc'
import { imagePreviewExtension } from '@/lib/editor/imageWidget'
import { clipboardPasteExtension } from '@/lib/editor/clipboard'
import { checkboxExtension } from '@/lib/editor/checkboxWidget'
import { livePreview } from '@/lib/editor/livePreview'
import { wikilinkComplete } from '@/lib/editor/wikilinkComplete'
import type { NoteMode } from '@/lib/ipc/types'

const props = withDefaults(defineProps<{
  content: string
  path: string
  tabId?: string
  loading?: boolean
  mode?: NoteMode
}>(), {
  mode: 'edit',
  loading: false,
})

const emit = defineEmits<{
  (e: 'update:content', val: string): void
  (e: 'view', v: EditorView | null): void
}>()

const editorEl = ref<HTMLDivElement | null>(null)
let view: EditorView | null = null
let autosaveTimer: ReturnType<typeof setTimeout> | null = null
const savingPaths = new Set<string>()
const pendingSaves = new Map<string, string>()
let restoring = false
let restoringTimer: ReturnType<typeof setTimeout> | null = null
const modeCompartment = new Compartment()
const tabsStore = useTabsStore()
const vaultStore = useVaultStore()
const toastStore = useToastStore()
let conflictNotifiedPath: string | null = null
let currentTabId = props.tabId ?? tabsStore.activeId
const tabStateCache = new Map<string, { path: string; mode: NoteMode; state: EditorState }>()

const externalChange = Annotation.define<boolean>()
const PARSE_LIMIT = 500_000
let fullParseTimer: ReturnType<typeof setTimeout> | null = null
let scrollTimer: ReturnType<typeof setTimeout> | null = null

function currentTab() {
  return tabsStore.tabs.find((t) => t.id === currentTabId)
}

function modeExtensions(mode: NoteMode) {
  return mode === 'view'
    ? [EditorState.readOnly.of(true), EditorView.editable.of(false), livePreview({ revealOnCursor: false })]
    : [livePreview({ revealOnCursor: true })]
}

async function saveNote(savePath: string, text: string) {
  if (savingPaths.has(savePath)) {
    pendingSaves.set(savePath, text)
    return
  }
  const initialTab = tabsStore.tabs.find((t) => t.path === savePath)
  if (!initialTab || !initialTab.dirty) return

  savingPaths.add(savePath)
  let currentText = text
  try {
    while (true) {
      const tab = tabsStore.tabs.find((t) => t.path === savePath)
      if (!tab || !tab.dirty) break

      let expectedMtime = tab.mtime
      if (expectedMtime === null) {
        const readRes = await ipc.noteRead(savePath)
        expectedMtime = readRes.mtime
        tab.mtime = readRes.mtime
      }
      const res = await ipc.noteWrite(savePath, currentText, expectedMtime)
      tab.mtime = res.mtime
      conflictNotifiedPath = null

      const queued = pendingSaves.get(savePath)
      if (queued !== undefined) {
        pendingSaves.delete(savePath)
        if (queued !== currentText) {
          currentText = queued
          continue
        }
      }

      const latestDoc = view && props.path === savePath
        ? view.state.doc.toString()
        : tabsStore.getCachedContent(tab.id, savePath)
      if (latestDoc === currentText) {
        tab.dirty = false
      } else if (view && props.path === savePath) {
        currentText = latestDoc
        continue
      }
      break
    }
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code
    if (code === 'CONFLICT') {
      if (conflictNotifiedPath !== savePath) {
        conflictNotifiedPath = savePath
        toastStore.warn(t.noteConflictError)
      }
    } else {
      toastStore.error(t.saveFailedError)
      console.error('Gagal menyimpan catatan:', err)
    }
  } finally {
    savingPaths.delete(savePath)
  }
}

async function saveNow() {
  if (autosaveTimer) {
    clearTimeout(autosaveTimer)
    autosaveTimer = null
  }
  if (!view) return
  const text = view.state.doc.toString()
  emit('update:content', text)
  await saveNote(props.path, text)
}

function scheduleAutosave() {
  if (!view || props.mode === 'view') return
  const currentText = view.state.doc.toString()
  const tab = currentTab()
  if (tab) tab.dirty = true

  emit('update:content', currentText)

  if (autosaveTimer) clearTimeout(autosaveTimer)
  autosaveTimer = setTimeout(() => {
    saveNote(props.path, currentText)
  }, 100)
}

function currentTopLine(): number {
  if (!view) return 1
  const block = view.lineBlockAtHeight(view.scrollDOM.scrollTop)
  return view.state.doc.lineAt(block.from).number
}

function restoreLine(line: number) {
  if (!view) return
  const n = Math.min(Math.max(1, line), view.state.doc.lines)
  const anchor = () => {
    if (!view) return
    const targetLine = Math.min(Math.max(1, n), view.state.doc.lines)
    view.dispatch({
      effects: EditorView.scrollIntoView(view.state.doc.line(targetLine).from, { y: 'start', yMargin: 0 }),
    })
    view.requestMeasure()
  }
  anchor()
  requestAnimationFrame(() => {
    if (restoring) anchor()
  })
}

function restoreScroll(tab: { scrollTop: number; scrollLine: number } | null | undefined) {
  if (!view || !tab) return
  if (tab.scrollTop > 0) {
    const targetTop = tab.scrollTop
    const applyTop = () => {
      if (!view || !restoring) return
      view.scrollDOM.scrollTop = targetTop
    }
    view.scrollDOM.scrollTop = targetTop
    requestAnimationFrame(applyTop)
    setTimeout(applyTop, 50)
    return
  }
  if (tab.scrollLine > 1) {
    restoreLine(tab.scrollLine)
  }
}

function stopRestoring() {
  restoring = false
  if (restoringTimer) {
    clearTimeout(restoringTimer)
    restoringTimer = null
  }
  if (view) {
    view.scrollDOM.removeEventListener('wheel', stopRestoring)
    view.scrollDOM.removeEventListener('touchstart', stopRestoring)
    view.scrollDOM.removeEventListener('pointerdown', stopRestoring)
    view.scrollDOM.removeEventListener('keydown', stopRestoring)
  }
}

function scheduleFullParse() {
  if (fullParseTimer) clearTimeout(fullParseTimer)
  fullParseTimer = setTimeout(() => {
    if (view && view.state.doc.length <= PARSE_LIMIT) {
      forceParsing(view, view.state.doc.length, 1000)
    }
  }, 300)
}

function makeExtensions(): Extension[] {
  const customKeymap = keymap.of([
    {
      key: 'Mod-s',
      run: () => {
        saveNow()
        return true
      },
    },
    {
      key: 'Mod-f',
      run: (v) => {
        openSearchPanel(v)
        return true
      },
    },
    {
      key: 'Mod-i',
      run: (v) => {
        toggleInlineMark(v, '*')
        return true
      },
    },
    {
      key: 'Mod-k',
      run: (v) => {
        insertLink(v)
        return true
      },
    },
    {
      key: 'Enter',
      run: (v) => {
        const line = v.state.doc.lineAt(v.state.selection.main.head)
        const match = line.text.match(/^(\s*)([-*]|\d+\.)\s+(\[[ xX]\]\s+)?/)
        if (match && v.state.selection.main.empty) {
          const prefix = match[0]
          if (line.text.trim() === match[0].trim()) {
            v.dispatch({
              changes: { from: line.from, to: line.to, insert: '' },
              scrollIntoView: true,
            })
            return true
          }
          let nextPrefix = match[2].match(/\d+\./)
            ? `${match[1]}${parseInt(match[2], 10) + 1}. `
            : prefix
          if (match[3]) {
            nextPrefix = nextPrefix.replace(/\[.*?\]\s+/, '[ ] ')
          }
          v.dispatch({
            changes: { from: v.state.selection.main.head, insert: `\n${nextPrefix}` },
            selection: { anchor: v.state.selection.main.head + nextPrefix.length + 1 },
            scrollIntoView: true,
          })
          return true
        }
        return false
      },
    },
    {
      key: 'Tab',
      run: (v) => {
        const line = v.state.doc.lineAt(v.state.selection.main.head)
        const match = line.text.match(/^(\s*)([-*]|\d+\.)\s+/)
        if (match) {
          const indent = '  '
          v.dispatch({
            changes: { from: line.from, to: line.from, insert: indent },
            selection: { anchor: v.state.selection.main.anchor + indent.length, head: v.state.selection.main.head + indent.length },
            scrollIntoView: true,
          })
          return true
        }
        if (v.state.selection.main.empty) {
          v.dispatch({
            ...v.state.replaceSelection('  '),
            scrollIntoView: true,
          })
          return true
        }
        return indentMore(v)
      },
      shift: (v) => {
        const line = v.state.doc.lineAt(v.state.selection.main.head)
        const match = line.text.match(/^(\s+)([-*]|\d+\.)\s+/)
        if (match) {
          const removeLen = match[1].length >= 2 ? 2 : match[1].length
          v.dispatch({
            changes: { from: line.from, to: line.from + removeLen, insert: '' },
            selection: {
              anchor: Math.max(line.from, v.state.selection.main.anchor - removeLen),
              head: Math.max(line.from, v.state.selection.main.head - removeLen),
            },
            scrollIntoView: true,
          })
          return true
        }
        return indentLess(v)
      },
    },
  ])

  return [
    baseTheme,
    markdown({
      extensions: [GFM],
      codeLanguages: resolveCodeLanguage,
    }),
    markdownHighlightStyle,
    checkboxExtension(),
    imagePreviewExtension(
      () => vaultStore.current?.path,
      () => vaultStore.current?.dataDir
    ),
    clipboardPasteExtension(),
    history(),
    highlightActiveLine(),
    EditorView.lineWrapping,
    scrollPastEnd(),
    closeBrackets(),
    wikilinkComplete(),
    search({
      top: true,
      createPanel: (v) => new CustomSearchPanel(v),
    }),
    indentUnit.of('  '),
    customKeymap,
    keymap.of([...searchKeymap, ...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap]),
    modeCompartment.of(modeExtensions(props.mode)),
    EditorView.updateListener.of((update) => {
      if (!update.docChanged) return
      if (update.transactions.some((tr) => tr.annotation(externalChange))) return
      scheduleAutosave()
      scheduleFullParse()
    }),
  ]
}

function createState(doc: string) {
  const state = EditorState.create({ doc, extensions: makeExtensions() })
  if (doc.length <= PARSE_LIMIT) ensureSyntaxTree(state, state.doc.length, 500)
  return state
}

function saveTabViewState(tabId: string, path: string) {
  if (!view) return
  tabsStore.setScrollLine(currentTopLine(), tabId)
  tabsStore.setScrollTop(view.scrollDOM.scrollTop, tabId)
  tabStateCache.set(tabId, { path, mode: props.mode, state: view.state })
}

function applyStateAndRestore(doc: string) {
  if (!view) return
  stopRestoring()
  const tab = tabsStore.activeTab
  const cached = tab ? tabStateCache.get(tab.id) : undefined
  if (cached && cached.path === props.path && cached.mode === props.mode && cached.state.doc.toString() === doc) {
    view.setState(cached.state)
  } else {
    view.setState(createState(doc))
    if (doc.length <= PARSE_LIMIT) {
      forceParsing(view, view.state.doc.length, 1000)
    }
  }
  restoring = true
  restoreScroll(tab)
  view.scrollDOM.addEventListener('wheel', stopRestoring, { once: true })
  view.scrollDOM.addEventListener('touchstart', stopRestoring, { once: true })
  view.scrollDOM.addEventListener('pointerdown', stopRestoring, { once: true })
  view.scrollDOM.addEventListener('keydown', stopRestoring, { once: true })
  restoringTimer = setTimeout(() => {
    stopRestoring()
  }, 300)
}

function initEditor() {
  if (!editorEl.value) return

  const tab = tabsStore.activeTab
  const cached = !props.loading && tab ? tabStateCache.get(tab.id) : undefined
  const initialState =
    cached && cached.path === props.path && cached.mode === props.mode && cached.state.doc.toString() === props.content
      ? cached.state
      : createState(props.loading ? '' : props.content)

  view = new EditorView({
    state: initialState,
    parent: editorEl.value,
  })
  emit('view', view)

  if (props.loading) {
    restoring = true
  } else {
    if (!cached && props.content.length <= PARSE_LIMIT) {
      forceParsing(view, view.state.doc.length, 1000)
    }
    restoring = true
    restoreScroll(tab)
    view.scrollDOM.addEventListener('wheel', stopRestoring, { once: true })
    view.scrollDOM.addEventListener('touchstart', stopRestoring, { once: true })
    view.scrollDOM.addEventListener('pointerdown', stopRestoring, { once: true })
    view.scrollDOM.addEventListener('keydown', stopRestoring, { once: true })
    restoringTimer = setTimeout(() => {
      stopRestoring()
    }, 300)
  }

  view.scrollDOM.addEventListener('scroll', handleEditorScroll)
}

function handleEditorScroll() {
  if (restoring) return
  if (scrollTimer) clearTimeout(scrollTimer)
  scrollTimer = setTimeout(() => {
    if (view) {
      tabsStore.setScrollLine(currentTopLine(), currentTabId)
      tabsStore.setScrollTop(view.scrollDOM.scrollTop, currentTabId)
    }
  }, 150)
}

function handleBeforeUnload() {
  if (view && currentTab()?.dirty) {
    saveNow()
  }
}

function handleVisibilityChange() {
  if (document.visibilityState === 'hidden' && view && currentTab()?.dirty) {
    saveNow()
  }
}

onMounted(() => {
  initEditor()
  window.addEventListener('beforeunload', handleBeforeUnload)
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', handleBeforeUnload)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  if (autosaveTimer) clearTimeout(autosaveTimer)
  if (fullParseTimer) clearTimeout(fullParseTimer)
  if (scrollTimer) clearTimeout(scrollTimer)
  const wasRestoring = restoring
  stopRestoring()
  if (view) {
    if (!wasRestoring) {
      saveTabViewState(currentTabId, props.path)
    }
    view.scrollDOM.removeEventListener('scroll', handleEditorScroll)
    if (currentTab()?.dirty && !vaultStore.isSwitchingVault) {
      const text = view.state.doc.toString()
      void saveNote(props.path, text)
    }
    view.destroy()
    view = null
    emit('view', null)
  }
})

watch([() => props.path, () => props.tabId], ([_newPath, newTabId], [oldPath, oldTabId]) => {
  conflictNotifiedPath = null
  if (autosaveTimer) {
    clearTimeout(autosaveTimer)
    autosaveTimer = null
  }
  if (scrollTimer) {
    clearTimeout(scrollTimer)
    scrollTimer = null
  }
  const prevTabId = oldTabId ?? currentTabId
  currentTabId = newTabId ?? tabsStore.activeId

  if (view && oldPath) {
    const oldTab = tabsStore.tabs.find((t) => t.id === prevTabId) ?? tabsStore.tabs.find((t) => t.path === oldPath)
    if (!restoring && oldTab) {
      saveTabViewState(oldTab.id, oldPath)
    }
    if (oldTab?.dirty) {
      void saveNote(oldPath, view.state.doc.toString())
    }
  }

  if (!view) return
  if (props.loading) {
    stopRestoring()
    restoring = true
    view.setState(createState(''))
    return
  }
  applyStateAndRestore(props.content)
})

watch(() => props.loading, (loading, wasLoading) => {
  if (!view || !wasLoading || loading) return
  applyStateAndRestore(props.content)
})

watch(() => props.mode, (m) => {
  if (view) {
    view.dispatch({ effects: modeCompartment.reconfigure(modeExtensions(m)) })
  }
})

watch(() => props.content, (newContent) => {
  if (props.loading || !view || view.state.doc.toString() === newContent) return
  if (view.state.doc.length === 0) {
    applyStateAndRestore(newContent)
    return
  }
  if (!currentTab()?.dirty) {
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: newContent },
      annotations: [externalChange.of(true), Transaction.addToHistory.of(false)],
    })
    if (newContent.length <= PARSE_LIMIT) {
      forceParsing(view, view.state.doc.length, 500)
    }
  }
})
</script>

<template>
  <div ref="editorEl" class="h-full w-full overflow-hidden" />
</template>

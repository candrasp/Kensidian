<script setup lang="ts">
import { ref, computed, nextTick } from 'vue'
import type { EditorView } from '@codemirror/view'
import { FileSymlink, FileText } from 'lucide-vue-next'
import { DropdownMenuRoot, DropdownMenuTrigger, DropdownMenuPortal, DropdownMenuContent } from 'reka-ui'
import Tooltip from '@/components/ui/Tooltip.vue'
import { ipc, type NoteRef } from '@/lib/ipc'
import { formatNoteLink } from '@/lib/editor/noteLinks'
import { t } from '@/lib/i18n'

const props = defineProps<{ view: EditorView | null }>()

const isOpen = ref(false)
const query = ref('')
const notes = ref<NoteRef[]>([])
const inputEl = ref<HTMLInputElement | null>(null)

const filteredNotes = computed(() => {
  const q = query.value.trim().toLowerCase()
  const list = q
    ? notes.value.filter((n) => n.path.toLowerCase().includes(q) || n.name.toLowerCase().includes(q))
    : notes.value
  return list.slice(0, 30)
})

async function handleOpenChange(open: boolean) {
  isOpen.value = open
  if (!open) return
  query.value = ''
  try {
    notes.value = await ipc.vaultListNotes()
  } catch {
    notes.value = []
  }
  await nextTick()
  inputEl.value?.focus()
}

function selectNote(note: NoteRef) {
  isOpen.value = false
  const view = props.view
  if (!view) return
  const range = view.state.selection.main
  const selected = view.state.sliceDoc(range.from, range.to)
  const insert = formatNoteLink(note.path, selected)
  view.dispatch({
    changes: { from: range.from, to: range.to, insert },
    selection: { anchor: range.from + insert.length },
    scrollIntoView: true,
  })
  setTimeout(() => view.focus(), 15)
}
</script>

<template>
  <DropdownMenuRoot :open="isOpen" @update:open="handleOpenChange">
    <Tooltip :content="t.insertNoteLink" :disabled="isOpen">
      <DropdownMenuTrigger as-child>
        <button
          type="button"
          :aria-label="t.insertNoteLink"
          :disabled="!view"
          class="h-7 w-7 rounded-sm flex items-center justify-center text-fg-muted hover:bg-hover hover:text-fg disabled:opacity-40 cursor-pointer outline-none"
        >
          <FileSymlink class="h-3.5 w-3.5" :stroke-width="1.75" />
        </button>
      </DropdownMenuTrigger>
    </Tooltip>
    <DropdownMenuPortal>
      <DropdownMenuContent class="z-110 w-64 rounded-sm border border-line bg-panel-alt p-1.5 text-xs text-fg shadow-menu">
        <input
          ref="inputEl"
          v-model="query"
          type="text"
          :placeholder="t.quickSwitcherPlaceholder"
          class="w-full mb-1.5 px-2 py-1 rounded-sm border border-line bg-app text-xs text-fg placeholder:text-fg-faint outline-none focus:border-accent"
          @keydown.stop
        />
        <div class="max-h-52 overflow-y-auto flex flex-col gap-0.5">
          <button
            v-for="note in filteredNotes"
            :key="note.path"
            type="button"
            class="flex items-center gap-2 px-2 py-1.5 rounded-sm text-left hover:bg-hover cursor-pointer"
            @click="selectNote(note)"
          >
            <FileText class="h-3.5 w-3.5 shrink-0 text-fg-muted" />
            <div class="min-w-0 flex-1">
              <div class="truncate text-fg">{{ note.name.replace(/\.md$/i, '') }}</div>
              <div v-if="note.path.includes('/')" class="truncate text-[10px] text-fg-faint">{{ note.path }}</div>
            </div>
          </button>
          <div v-if="filteredNotes.length === 0" class="px-2 py-2 text-center text-fg-faint">
            {{ t.noMatchingNotes }}
          </div>
        </div>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>

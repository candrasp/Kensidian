<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref } from 'vue'
import { Plus, Pin, PinOff, Copy, Trash2, StickyNote, Check, X, Maximize2 } from 'lucide-vue-next'
import { useStickyNote, type StickyNoteItem } from '@/composables/useStickyNote'
import { useVaultStore } from '@/stores/vault'
import { useToastStore } from '@/stores/toast'
import { t } from '@/lib/i18n'
import { STICKY_NOTE_MAX_LENGTH, STICKY_NOTE_EXPAND_MIN_CHARS } from '@/lib/constants'
import IconButton from '@/components/ui/IconButton.vue'
import StickyNoteModal from '@/components/ui/StickyNoteModal.vue'
import TextareaContextMenu from '@/components/ui/TextareaContextMenu.vue'

const stickyStore = useStickyNote()
const vaultStore = useVaultStore()
const toastStore = useToastStore()
const cardRefs = ref<Record<string, HTMLTextAreaElement | null>>({})
const confirmDeleteId = ref<string | null>(null)
const expandedNoteId = ref<string | null>(null)
const expandedNote = computed(() => stickyStore.notes.find((n) => n.id === expandedNoteId.value) ?? null)
let confirmTimer: ReturnType<typeof setTimeout> | null = null

function clearConfirm() {
  confirmDeleteId.value = null
  if (confirmTimer) {
    clearTimeout(confirmTimer)
    confirmTimer = null
  }
}

function handleAdd() {
  clearConfirm()
  const id = stickyStore.addNote()
  nextTick(() => cardRefs.value[id]?.focus())
}

function handleInput(id: string, e: Event) {
  stickyStore.updateNote(id, (e.target as HTMLTextAreaElement).value)
}

function handleRequestDelete(note: StickyNoteItem) {
  if (!note.text.trim()) {
    stickyStore.removeNote(note.id)
    return
  }
  clearConfirm()
  confirmDeleteId.value = note.id
  confirmTimer = setTimeout(clearConfirm, 3000)
}

function handleConfirmDelete(id: string) {
  clearConfirm()
  stickyStore.removeNote(id)
}

async function handleCopy(text: string) {
  if (!text) return
  await navigator.clipboard.writeText(text)
  toastStore.success(t.stickyNoteCopied)
}

onUnmounted(clearConfirm)
</script>

<template>
  <div class="flex flex-1 flex-col min-h-0 overflow-hidden select-none">
    <div class="flex h-7 items-center justify-between px-2.5 border-b border-line bg-panel shrink-0">
      <span class="text-[11px] font-medium text-fg-muted truncate">
        {{ t.stickyNoteTitle }}
        <span v-if="stickyStore.notes.length > 0" class="text-[11px] text-fg-faint">({{ stickyStore.notes.length }})</span>
      </span>
      <IconButton size="xs" :icon="Plus" :label="t.newNote" @click="handleAdd" />
    </div>

    <div class="flex-1 overflow-y-auto p-2 space-y-2">
      <div
        v-if="stickyStore.notes.length === 0"
        class="flex flex-col items-center justify-center gap-2 py-10 px-3 text-center"
      >
        <StickyNote class="h-6 w-6 text-fg-muted" :stroke-width="1.5" />
        <p class="text-xs text-fg-muted leading-relaxed">{{ t.stickyNotePlaceholder }}</p>
        <p v-if="vaultStore.current?.isProject" class="text-[11px] text-fg-muted leading-relaxed">
          {{ t.stickyNoteProjectHint }}
        </p>
        <button
          type="button"
          class="mt-1 inline-flex items-center gap-1 rounded-sm bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent hover:bg-hover transition-colors cursor-pointer"
          @click="handleAdd"
        >
          <Plus class="h-3.5 w-3.5" :stroke-width="1.75" />
          <span>{{ t.newNote }}</span>
        </button>
      </div>

      <div
        v-for="note in stickyStore.notes"
        :key="note.id"
        :class="[
          'group rounded-xs border border-line bg-panel-alt px-2 pt-1.5 pb-1.5 transition-colors',
          note.pinned ? 'border-t-2 border-t-accent' : '',
        ]"
      >
        <div class="flex items-center justify-end gap-0.5 mb-1.5">
          <template v-if="confirmDeleteId === note.id">
            <span class="mr-auto text-[11px] font-medium text-danger">{{ t.delete }}?</span>
            <IconButton size="xs" :icon="Check" :label="t.delete" @click="handleConfirmDelete(note.id)" />
            <IconButton size="xs" :icon="X" :label="t.cancel" @click="clearConfirm" />
          </template>
          <template v-else>
            <IconButton v-if="note.text.length >= STICKY_NOTE_EXPAND_MIN_CHARS" size="xs" :icon="Maximize2" :label="t.stickyNoteExpand" @click="expandedNoteId = note.id" />
            <IconButton
              size="xs"
              :icon="note.pinned ? PinOff : Pin"
              :label="note.pinned ? t.stickyNoteUnpin : t.stickyNotePin"
              :active="note.pinned"
              @click="stickyStore.togglePin(note.id)"
            />
            <IconButton
              v-if="note.text.length > 0"
              size="xs"
              :icon="Copy"
              :label="t.stickyNoteCopy"
              @click="handleCopy(note.text)"
            />
            <IconButton size="xs" :icon="Trash2" :label="t.delete" @click="handleRequestDelete(note)" />
          </template>
        </div>

        <TextareaContextMenu>
          <textarea
            :ref="(el) => { cardRefs[note.id] = el as HTMLTextAreaElement | null }"
            :value="note.text"
            :placeholder="t.stickyNotePlaceholder"
            rows="4"
            :maxlength="STICKY_NOTE_MAX_LENGTH"
            spellcheck="false"
            class="w-full border-none bg-transparent text-xs leading-relaxed text-fg placeholder:text-fg-faint outline-none resize-y min-h-16 max-h-60 select-text"
            @input="handleInput(note.id, $event)"
          />
        </TextareaContextMenu>
        <div class="mt-0.5 leading-none text-right text-[10px] tabular-nums" :class="note.text.length >= STICKY_NOTE_MAX_LENGTH ? 'text-danger' : 'text-fg-faint'">
          {{ note.text.length }} / {{ STICKY_NOTE_MAX_LENGTH }}
        </div>
      </div>
    </div>
    <StickyNoteModal :note="expandedNote" @close="expandedNoteId = null" />
  </div>
</template>

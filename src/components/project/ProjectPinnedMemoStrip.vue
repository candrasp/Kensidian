<script setup lang="ts">
import { computed, ref } from 'vue'
import { StickyNote, PinOff, Copy, Maximize2 } from 'lucide-vue-next'
import { useStickyNote } from '@/composables/useStickyNote'
import { useToastStore } from '@/stores/toast'
import { t } from '@/lib/i18n'
import { STICKY_NOTE_MAX_LENGTH, STICKY_NOTE_EXPAND_MIN_CHARS } from '@/lib/constants'
import IconButton from '@/components/ui/IconButton.vue'
import StickyNoteModal from '@/components/ui/StickyNoteModal.vue'
import TextareaContextMenu from '@/components/ui/TextareaContextMenu.vue'

const MAX_PINNED_CARDS = 3

const stickyStore = useStickyNote()
const toastStore = useToastStore()
const expandedNoteId = ref<string | null>(null)

const pinnedNotes = computed(() => stickyStore.notes.filter((n) => n.pinned).slice(0, MAX_PINNED_CARDS))
const expandedNote = computed(() => stickyStore.notes.find((n) => n.id === expandedNoteId.value) ?? null)

function handleInput(id: string, e: Event) {
  stickyStore.updateNote(id, (e.target as HTMLTextAreaElement).value)
}

async function handleCopy(text: string) {
  if (!text) return
  await navigator.clipboard.writeText(text)
  toastStore.success(t.stickyNoteCopied)
}
</script>

<template>
  <section v-if="pinnedNotes.length > 0" class="w-full max-w-6xl mx-auto select-none">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
      <div
        v-for="note in pinnedNotes"
        :key="note.id"
        class="rounded-sm border border-line/70 bg-panel px-3 pb-3 pt-2.5 flex flex-col gap-2.5"
      >
        <div class="flex items-center justify-between border-b border-line/60 pb-2.5 shrink-0">
          <div class="flex items-center gap-1.5 min-w-0">
            <StickyNote class="h-3.5 w-3.5 text-fg-muted shrink-0" :stroke-width="1.75" />
            <span class="text-xs font-medium text-fg-muted truncate">{{ t.stickyNoteTitle }}</span>
          </div>

          <div class="flex items-center gap-0.5 shrink-0">
            <IconButton v-if="note.text.length >= STICKY_NOTE_EXPAND_MIN_CHARS" size="xs" :icon="Maximize2" :label="t.stickyNoteExpand" @click="expandedNoteId = note.id" />
            <IconButton
              v-if="note.text.length > 0"
              size="xs"
              :icon="Copy"
              :label="t.stickyNoteCopy"
              @click="handleCopy(note.text)"
            />
            <IconButton
              size="xs"
              :icon="PinOff"
              :label="t.stickyNoteUnpin"
              @click="stickyStore.togglePin(note.id)"
            />
          </div>
        </div>

        <TextareaContextMenu>
          <textarea
            :value="note.text"
            :placeholder="t.stickyNotePlaceholder"
            rows="3"
            :maxlength="STICKY_NOTE_MAX_LENGTH"
            spellcheck="false"
            class="w-full border-none bg-transparent text-xs leading-relaxed text-fg placeholder:text-fg-faint outline-none resize-none select-text"
            @input="handleInput(note.id, $event)"
          />
        </TextareaContextMenu>
      </div>
    </div>
    <StickyNoteModal :note="expandedNote" @close="expandedNoteId = null" />
  </section>
</template>

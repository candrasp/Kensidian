<script setup lang="ts">
import { watch, onUnmounted } from 'vue'
import { StickyNote, Pin, PinOff, Copy, X } from 'lucide-vue-next'
import { useStickyNote, type StickyNoteItem } from '@/composables/useStickyNote'
import { useToastStore } from '@/stores/toast'
import { t } from '@/lib/i18n'
import { STICKY_NOTE_MAX_LENGTH } from '@/lib/constants'
import IconButton from '@/components/ui/IconButton.vue'
import TextareaContextMenu from '@/components/ui/TextareaContextMenu.vue'

const props = defineProps<{
  note: StickyNoteItem | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const stickyStore = useStickyNote()
const toastStore = useToastStore()

function handleInput(e: Event) {
  if (!props.note) return
  stickyStore.updateNote(props.note.id, (e.target as HTMLTextAreaElement).value)
}

async function handleCopy() {
  if (!props.note?.text) return
  await navigator.clipboard.writeText(props.note.text)
  toastStore.success(t.stickyNoteCopied)
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('close')
}

watch(
  () => props.note !== null,
  (open) => {
    if (open) window.addEventListener('keydown', handleKeydown)
    else window.removeEventListener('keydown', handleKeydown)
  },
  { immediate: true },
)

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="note"
      class="fixed inset-0 z-110 flex items-center justify-center bg-scrim backdrop-blur-xs select-none p-4"
      @click.self="emit('close')"
    >
      <div class="flex flex-col w-full max-w-xl h-[460px] max-h-[85vh] rounded-sm border border-line bg-panel-alt shadow-modal overflow-hidden">
        <div class="flex items-center justify-between px-4 py-2.5 border-b border-line bg-panel shrink-0">
          <div class="flex items-center gap-2 min-w-0">
            <StickyNote class="h-4 w-4 text-accent shrink-0" :stroke-width="1.75" />
            <h2 class="text-xs font-semibold text-fg truncate">{{ t.stickyNoteTitle }}</h2>
          </div>
          <div class="flex items-center gap-0.5 shrink-0">
            <IconButton
              v-if="note.text.length > 0"
              size="xs"
              :icon="Copy"
              :label="t.stickyNoteCopy"
              @click="handleCopy"
            />
            <IconButton
              size="xs"
              :icon="note.pinned ? PinOff : Pin"
              :label="note.pinned ? t.stickyNoteUnpin : t.stickyNotePin"
              :active="note.pinned"
              @click="stickyStore.togglePin(note.id)"
            />
            <IconButton size="xs" :icon="X" :label="t.close" @click="emit('close')" />
          </div>
        </div>

        <div class="flex flex-col flex-1 min-h-0 px-4 pt-3 pb-2">
          <TextareaContextMenu>
            <textarea
              :value="note.text"
              :placeholder="t.stickyNotePlaceholder"
              :maxlength="STICKY_NOTE_MAX_LENGTH"
              spellcheck="false"
              class="w-full flex-1 border-none bg-transparent text-[13px] leading-relaxed text-fg placeholder:text-fg-faint outline-none resize-none select-text"
              @input="handleInput"
            />
          </TextareaContextMenu>
          <div class="pt-1.5 leading-none text-right text-[10px] tabular-nums" :class="note.text.length >= STICKY_NOTE_MAX_LENGTH ? 'text-danger' : 'text-fg-faint'">
            {{ note.text.length }} / {{ STICKY_NOTE_MAX_LENGTH }}
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

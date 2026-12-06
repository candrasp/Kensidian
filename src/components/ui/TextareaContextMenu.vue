<script setup lang="ts">
import { ref } from 'vue'
import {
  ContextMenuRoot,
  ContextMenuTrigger,
  ContextMenuPortal,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
} from 'reka-ui'
import { t } from '@/lib/i18n'
import { readClipboardText } from '@/lib/clipboard'

const wrapperEl = ref<HTMLElement | null>(null)
const hasSelection = ref(false)
const hasContent = ref(false)
let activeTextarea: HTMLTextAreaElement | null = null

const itemClass =
  'rounded-sm px-2.5 py-1.5 data-[highlighted]:bg-hover cursor-pointer outline-none select-none flex items-center justify-between text-xs text-fg'

function inspectTarget(e: MouseEvent) {
  const target = (e.target as HTMLElement | null)?.closest('textarea')
  activeTextarea = target ?? wrapperEl.value?.querySelector('textarea') ?? null
  if (!activeTextarea) {
    hasSelection.value = false
    hasContent.value = false
    return
  }
  hasSelection.value = activeTextarea.selectionStart !== activeTextarea.selectionEnd
  hasContent.value = activeTextarea.value.length > 0
}

function replaceSelection(el: HTMLTextAreaElement, text: string) {
  const start = el.selectionStart ?? 0
  const end = el.selectionEnd ?? start
  const max = el.maxLength > 0 ? el.maxLength : Infinity
  const remaining = Math.max(0, max - (el.value.length - (end - start)))
  el.focus()
  el.setRangeText(text.slice(0, remaining), start, end, 'end')
  el.dispatchEvent(new Event('input', { bubbles: true }))
}

async function handleCut() {
  if (!activeTextarea) return
  const start = activeTextarea.selectionStart ?? 0
  const end = activeTextarea.selectionEnd ?? start
  if (start === end) return
  await navigator.clipboard.writeText(activeTextarea.value.slice(start, end))
  replaceSelection(activeTextarea, '')
}

async function handleCopy() {
  if (!activeTextarea) return
  const start = activeTextarea.selectionStart ?? 0
  const end = activeTextarea.selectionEnd ?? start
  if (start === end) return
  await navigator.clipboard.writeText(activeTextarea.value.slice(start, end))
}

async function handlePaste() {
  if (!activeTextarea) return
  try {
    const text = await readClipboardText()
    if (text) replaceSelection(activeTextarea, text)
  } catch {
    // Izin clipboard ditolak atau clipboard bukan teks
  }
}

function handleSelectAll() {
  if (!activeTextarea) return
  activeTextarea.focus()
  activeTextarea.select()
}
</script>

<template>
  <ContextMenuRoot>
    <ContextMenuTrigger as-child @contextmenu="inspectTarget">
      <div ref="wrapperEl" class="contents">
        <slot />
      </div>
    </ContextMenuTrigger>

    <ContextMenuPortal>
      <ContextMenuContent class="z-120 min-w-44 rounded-sm border border-line bg-panel-alt p-1 shadow-menu text-xs text-fg">
        <template v-if="hasSelection">
          <ContextMenuItem :class="itemClass" @select="handleCut">
            <span>{{ t.cut }}</span>
            <span class="text-fg-faint text-[10px]">Ctrl+X</span>
          </ContextMenuItem>
          <ContextMenuItem :class="itemClass" @select="handleCopy">
            <span>{{ t.copy }}</span>
            <span class="text-fg-faint text-[10px]">Ctrl+C</span>
          </ContextMenuItem>
          <ContextMenuSeparator class="my-1 h-px bg-line" />
        </template>

        <ContextMenuItem :class="itemClass" @select="handlePaste">
          <span>{{ t.paste }}</span>
          <span class="text-fg-faint text-[10px]">Ctrl+V</span>
        </ContextMenuItem>
        <ContextMenuItem v-if="hasContent" :class="itemClass" @select="handleSelectAll">
          <span>{{ t.selectAll }}</span>
          <span class="text-fg-faint text-[10px]">Ctrl+A</span>
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenuPortal>
  </ContextMenuRoot>
</template>

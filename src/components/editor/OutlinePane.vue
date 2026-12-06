<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { Hash, Search, X } from 'lucide-vue-next'
import { useTabsStore } from '@/stores/tabs'
import { t } from '@/lib/i18n/id'
import type { HeadingItem } from '@/lib/markdown/render'

const props = defineProps<{
  content: string
  showSearch?: boolean
}>()

const emit = defineEmits<{
  (e: 'select-heading', heading: HeadingItem): void
  (e: 'close-search'): void
}>()

const tabsStore = useTabsStore()
const activeLine = ref<number | null>(null)
const searchQuery = ref('')
const searchInputRef = ref<HTMLInputElement | null>(null)

watch(
  () => tabsStore.activeId,
  () => {
    activeLine.value = null
  }
)

watch(
  () => props.showSearch,
  async (open) => {
    if (open) {
      await nextTick()
      searchInputRef.value?.focus()
    } else {
      searchQuery.value = ''
    }
  }
)

function handleSearchKeydown(e: KeyboardEvent) {
  if (e.key !== 'Escape') return
  if (searchQuery.value) searchQuery.value = ''
  else emit('close-search')
}

function handleSelect(item: HeadingItem) {
  activeLine.value = item.line
  emit('select-heading', item)
}

const headings = computed<HeadingItem[]>(() => {
  const result: HeadingItem[] = []
  if (!props.content) return result

  let inCodeBlock = false
  const lines = props.content.split(/\r?\n/)

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line.trim().startsWith('```')) {
      inCodeBlock = !inCodeBlock
      continue
    }
    if (inCodeBlock) continue

    const match = line.match(/^(#{1,6})\s+(.+)$/)
    if (match) {
      const level = match[1].length
      const text = match[2].trim()
      const id = text
        .toLowerCase()
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, '-')
      result.push({ level, text, id, line: i + 1 })
    }
  }
  return result
})

const filteredHeadings = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return headings.value
  return headings.value.filter((item) => item.text.toLowerCase().includes(q))
})
</script>

<template>
  <div class="flex-1 flex flex-col overflow-hidden select-none text-xs">
    <div v-if="showSearch" class="px-2 pt-2 pb-1 shrink-0">
      <div class="flex items-center gap-1.5 rounded-sm border border-line bg-panel-alt px-2 py-1 focus-within:border-accent transition-colors">
        <Search class="h-3 w-3 text-fg-muted shrink-0" :stroke-width="1.75" />
        <input
          ref="searchInputRef"
          v-model="searchQuery"
          type="text"
          :placeholder="t.filterHeadingsPlaceholder"
          class="w-full min-w-0 bg-transparent text-xs text-fg placeholder:text-fg-faint"
          @keydown="handleSearchKeydown"
        />
        <button
          v-if="searchQuery"
          type="button"
          class="text-fg-muted hover:text-fg cursor-pointer shrink-0"
          @click="searchQuery = ''; searchInputRef?.focus()"
        >
          <X class="h-3 w-3" :stroke-width="1.75" />
        </button>
      </div>
    </div>

    <div class="flex-1 flex flex-col overflow-y-auto p-2">
      <div v-if="headings.length === 0" class="p-4 text-center text-fg-faint">
        <p class="text-xs">{{ t.noHeadings }}</p>
      </div>
      <div v-else-if="filteredHeadings.length === 0" class="p-4 text-center text-fg-faint">
        <p class="text-xs">{{ t.noMatchingHeadings }}</p>
      </div>

      <div v-else class="flex flex-col gap-0.5">
        <button
          v-for="item in filteredHeadings"
          :key="`${item.line}-${item.text}`"
          type="button"
          :style="{ paddingLeft: `calc(8px + ${(item.level - 1) * 12}px)` }"
          class="flex items-center gap-1.5 py-1.5 pr-2 rounded-sm text-left transition-colors duration-100 cursor-pointer outline-none focus-visible:bg-hover"
          :class="[
            item.line === activeLine
              ? 'bg-selected text-fg font-medium'
              : 'text-fg/80 hover:bg-hover hover:text-fg',
          ]"
          @click="handleSelect(item)"
        >
          <Hash
            class="shrink-0"
            :class="item.level <= 2 ? 'h-3.5 w-3.5 text-accent opacity-85' : 'h-3 w-3 text-fg-muted opacity-75'"
            :stroke-width="1.75"
          />
          <span
            class="truncate flex-1"
            :class="item.level === 1 ? 'font-semibold text-fg' : item.level === 2 ? 'font-medium' : ''"
          >
            {{ item.text }}
          </span>
        </button>
      </div>
    </div>
  </div>
</template>

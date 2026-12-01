<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  splitDevlogItems,
  tokenizeDevlogLine,
  hasLongDetail,
  collapseLongDetails,
} from '@/lib/projectDevlog'
import { t } from '@/lib/i18n/id'

const MAX_VISIBLE_ITEMS = 2

const props = defineProps<{
  label: string
  content: string
  accent?: boolean
}>()

const isExpanded = ref(false)
const items = computed(() => splitDevlogItems(props.content))
const hasCollapsedDetails = computed(() => items.value.some((item) => hasLongDetail(item)))
const hasHiddenItems = computed(() => items.value.length > MAX_VISIBLE_ITEMS)
const canExpand = computed(() => hasHiddenItems.value || hasCollapsedDetails.value)
const visibleItems = computed(() => {
  const slice = isExpanded.value || !hasHiddenItems.value ? items.value : items.value.slice(0, MAX_VISIBLE_ITEMS)
  return isExpanded.value ? slice : slice.map((item) => collapseLongDetails(item))
})
const hiddenCount = computed(() => items.value.length - MAX_VISIBLE_ITEMS)
const expandLabel = computed(() => {
  if (isExpanded.value) return t.devlogShowLess
  return hasHiddenItems.value ? t.devlogShowMore(hiddenCount.value) : t.viewAll
})
</script>

<template>
  <div :class="['flex flex-col gap-1.5 border-l-2 pl-3 py-0.5', accent ? 'border-accent' : 'border-line-strong']">
    <span :class="['text-[10px] font-semibold uppercase tracking-wider', accent ? 'text-accent' : 'text-fg-muted']">{{ label }}</span>
    <div class="flex flex-col gap-1.5 text-xs text-fg leading-relaxed">
      <div v-for="(item, i) in visibleItems" :key="i" class="flex items-start gap-2">
        <span
          v-if="items.length > 1"
          :class="['select-none leading-relaxed', accent ? 'text-accent/80' : 'text-fg-muted/80']"
        >•</span>
        <span class="min-w-0 break-words">
          <template v-for="(seg, j) in tokenizeDevlogLine(item)" :key="j">
            <code
              v-if="seg.isCode"
              class="font-mono text-[11px] bg-hover/70 text-fg px-1 rounded-sm"
            >{{ seg.text }}</code>
            <template v-else>{{ seg.text }}</template>
          </template>
        </span>
      </div>
    </div>
    <button
      v-if="canExpand"
      type="button"
      class="self-start text-[11px] font-medium text-fg-muted hover:text-accent hover:underline cursor-pointer transition-colors"
      @click="isExpanded = !isExpanded"
    >
      {{ expandLabel }}
    </button>
  </div>
</template>

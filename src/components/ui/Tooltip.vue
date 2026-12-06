<script setup lang="ts">
import { ref, nextTick, onBeforeUnmount } from 'vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  content?: string
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
  sideOffset?: number
  disabled?: boolean
}>(), {
  side: 'bottom',
  align: 'center',
  sideOffset: 4,
})

const EDGE_PAD = 6
const triggerEl = ref<HTMLElement | null>(null)
const tooltipEl = ref<HTMLElement | null>(null)
const visible = ref(false)
const pos = ref({ top: '0px', left: '0px' })
let timer: ReturnType<typeof setTimeout> | null = null

function updatePosition() {
  const el = triggerEl.value
  const tip = tooltipEl.value
  if (!el || !tip) return
  const r = el.getBoundingClientRect()
  const tw = tip.offsetWidth
  const th = tip.offsetHeight
  const vw = window.innerWidth
  const vh = window.innerHeight
  const gap = props.sideOffset

  let x = props.align === 'start' ? r.left : props.align === 'end' ? r.right - tw : r.left + (r.width - tw) / 2
  let y = 0

  if (props.side === 'top') {
    y = r.top - gap - th
    if (y < EDGE_PAD) y = r.bottom + gap
  } else if (props.side === 'left') {
    x = r.left - gap - tw
    y = r.top + (r.height - th) / 2
    if (x < EDGE_PAD) x = r.right + gap
  } else if (props.side === 'right') {
    x = r.right + gap
    y = r.top + (r.height - th) / 2
    if (x + tw > vw - EDGE_PAD) x = r.left - gap - tw
  } else {
    y = r.bottom + gap
    if (y + th > vh - EDGE_PAD) y = r.top - gap - th
  }

  x = Math.max(EDGE_PAD, Math.min(x, vw - tw - EDGE_PAD))
  y = Math.max(EDGE_PAD, Math.min(y, vh - th - EDGE_PAD))
  pos.value = { top: `${Math.round(y)}px`, left: `${Math.round(x)}px` }
}

function clearTimer() {
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
}

function show() {
  if (props.disabled || !props.content) return
  clearTimer()
  timer = setTimeout(async () => {
    visible.value = true
    await nextTick()
    updatePosition()
  }, 500)
}

function hide() {
  clearTimer()
  visible.value = false
}

onBeforeUnmount(clearTimer)
</script>

<template>
  <span ref="triggerEl" v-bind="$attrs" class="inline-flex" @mouseenter="show" @mouseleave="hide" @pointerdown="hide">
    <slot />
  </span>
  <Teleport to="body">
    <div
      v-if="visible && content && !disabled"
      ref="tooltipEl"
      :style="pos"
      class="fixed z-150 pointer-events-none select-none whitespace-nowrap rounded-sm border border-line bg-panel-alt px-2 py-1 text-xs text-fg shadow-menu"
    >
      {{ content }}
    </div>
  </Teleport>
</template>

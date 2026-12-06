<script setup lang="ts">
import { ref, computed } from 'vue'
import { Clock, ExternalLink, ChevronDown, Check, Calendar, Plus, Sparkles } from 'lucide-vue-next'
import {
  DropdownMenuRoot, DropdownMenuTrigger, DropdownMenuPortal,
  DropdownMenuContent, DropdownMenuItem,
} from 'reka-ui'
import { useTabsStore } from '@/stores/tabs'
import { useToastStore } from '@/stores/toast'
import { buildDevlogContextPrompt, type DevlogFile } from '@/lib/projectDevlog'
import { t } from '@/lib/i18n/id'
import Tooltip from '@/components/ui/Tooltip.vue'
import DevlogSection from './DevlogSection.vue'

const props = defineProps<{
  files: DevlogFile[]
  selectedPath: string | null
}>()

const emit = defineEmits<{
  (e: 'select', path: string): void
  (e: 'recordNext'): void
}>()

const tabsStore = useTabsStore()
const toastStore = useToastStore()
const dropdownOpen = ref(false)
const contextCopied = ref(false)

const currentFile = computed(() => {
  return props.files.find((f) => f.path === props.selectedPath) || props.files[0] || null
})

function selectFile(path: string) {
  emit('select', path)
  dropdownOpen.value = false
}

function openDevlog() {
  if (currentFile.value?.path) {
    tabsStore.openPath(currentFile.value.path, { mode: 'view' })
  }
}

async function copySessionContext() {
  if (!currentFile.value || currentFile.value.sessions.length === 0) return
  try {
    await navigator.clipboard.writeText(buildDevlogContextPrompt(currentFile.value))
    contextCopied.value = true
    toastStore.success(t.sessionContextCopied)
    setTimeout(() => { contextCopied.value = false }, 1800)
  } catch {
    toastStore.error(t.copyPromptFailed)
  }
}
</script>

<template>
  <div class="rounded-sm border border-line/70 bg-panel px-3 pb-3 pt-2.5 flex flex-col gap-3 h-full">
    <div class="flex items-center justify-between gap-2 border-b border-line/60 pb-2.5 min-h-9 shrink-0">
      <div class="flex items-center gap-2 min-w-0">
        <Clock class="h-3.5 w-3.5 text-fg-muted shrink-0" :stroke-width="1.75" />
        <span class="text-xs font-semibold text-fg truncate">{{ t.devlogCardTitle }}</span>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <DropdownMenuRoot v-if="files.length > 1" v-model:open="dropdownOpen">
          <DropdownMenuTrigger as-child>
            <button type="button" class="flex items-center gap-1.5 rounded-sm border border-line bg-panel-alt px-2 py-1 text-[11px] font-medium text-fg hover:bg-hover transition-colors cursor-pointer outline-none">
              <Calendar class="h-3 w-3 text-accent shrink-0" :stroke-width="1.75" />
              <span>{{ currentFile?.name }}</span>
              <ChevronDown class="h-3 w-3 text-fg-muted shrink-0 opacity-70" :stroke-width="1.75" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuPortal>
            <DropdownMenuContent side="bottom" align="end" :side-offset="4" class="z-110 min-w-40 rounded-sm border border-line bg-panel-alt p-1 shadow-menu">
              <DropdownMenuItem
                v-for="file in files" :key="file.path"
                class="rounded-sm px-2 py-1.5 hover:bg-hover cursor-pointer outline-none select-none flex items-center justify-between text-xs text-fg"
                @select="selectFile(file.path)"
              >
                <span>{{ file.name }}</span>
                <Check v-if="file.path === currentFile?.path" class="h-3.5 w-3.5 text-accent shrink-0 ml-2" :stroke-width="2" />
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenuPortal>
        </DropdownMenuRoot>
        <Tooltip :content="t.recordDevlogBtn" side="bottom">
          <button
            type="button"
            class="inline-flex items-center gap-1 rounded-sm bg-accent-soft px-2 py-1 text-[11px] font-medium text-accent hover:bg-accent hover:text-accent-fg transition-colors cursor-pointer shrink-0"
            @click="emit('recordNext')"
          >
            <Plus class="h-3 w-3 shrink-0" :stroke-width="2" />
            <span>{{ t.devlogLogShort }}</span>
          </button>
        </Tooltip>
      </div>
    </div>

    <div v-if="!currentFile || currentFile.sessions.length === 0" class="flex flex-col items-start gap-2.5 py-1">
      <span class="text-xs text-fg-muted italic">{{ t.devlogEmpty }}</span>
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-sm bg-accent-soft px-2.5 py-1 text-[11px] font-medium text-accent hover:bg-accent hover:text-accent-fg transition-colors cursor-pointer"
        @click="emit('recordNext')"
      >
        <Plus class="h-3 w-3 shrink-0" :stroke-width="2" />
        <span>{{ t.recordDevlogBtn }}</span>
      </button>
    </div>
    <div v-else class="flex flex-col gap-3.5 flex-1 min-h-0 overflow-y-auto pr-1 pb-1 text-xs">
      <div v-for="(s, idx) in currentFile.sessions" :key="`${currentFile.path}-${s.time}-${idx}`" :class="['flex flex-col gap-2.5', idx > 0 ? 'pt-3 border-t border-line/50' : '']">
        <div class="flex items-center gap-1.5 text-[11px] text-fg-muted">
          <span>{{ currentFile.name }} ({{ s.time }})</span>
          <template v-if="s.branch">
            <span class="text-fg-faint">·</span>
            <span class="font-mono text-fg">{{ s.branch }}</span>
          </template>
        </div>
        <DevlogSection v-if="s.completed" :label="t.devlogCompleted" :content="s.completed" accent />
        <DevlogSection v-if="s.next" :label="t.devlogNext" :content="s.next" />
        <div v-else-if="idx === 0" class="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-fg-muted">
          <span>{{ t.devlogNoNext }}</span>
          <button type="button" class="shrink-0 font-medium text-accent hover:underline cursor-pointer" @click="emit('recordNext')">{{ t.devlogWriteNext }}</button>
        </div>
      </div>

      <div class="flex items-center justify-between gap-2 pt-2 mt-auto border-t border-line/50">
        <button type="button" class="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline cursor-pointer" @click="openDevlog">
          <span>{{ t.viewDevlog }}</span>
          <ExternalLink class="h-3 w-3" :stroke-width="1.75" />
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-sm border border-line bg-panel-alt px-2 py-1 text-[11px] font-medium text-fg hover:bg-hover transition-colors cursor-pointer"
          @click="copySessionContext"
        >
          <Check v-if="contextCopied" class="h-3 w-3 text-success" :stroke-width="2" />
          <Sparkles v-else class="h-3 w-3 text-accent" :stroke-width="1.75" />
          <span>{{ contextCopied ? t.copiedLabel : t.copySessionContext }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

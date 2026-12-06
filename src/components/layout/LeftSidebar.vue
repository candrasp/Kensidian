<script setup lang="ts">
import { computed } from 'vue'
import { FolderTree, StickyNote } from 'lucide-vue-next'
import { useUiStore } from '@/stores/ui'
import { useVaultStore } from '@/stores/vault'
import { useStickyNote } from '@/composables/useStickyNote'
import { t } from '@/lib/i18n'
import { modKey, fmt } from '@/lib/platform'
import SidebarFooter from './SidebarFooter.vue'
import SidebarStickyNote from './SidebarStickyNote.vue'
import FileToolbar from './FileToolbar.vue'
import FileTree from '@/components/tree/FileTree.vue'
import Tooltip from '@/components/ui/Tooltip.vue'

const uiStore = useUiStore()
const vaultStore = useVaultStore()
const stickyStore = useStickyNote()

const showStickyTab = computed(() => Boolean(vaultStore.current))
const currentTab = computed(() => (showStickyTab.value ? uiStore.leftPanelTab : 'files'))
const hasStickyData = computed(() => stickyStore.notes.some((n) => n.text.trim().length > 0))
</script>

<template>
  <aside
    :style="{ width: uiStore.leftSidebarVisible ? `${uiStore.leftSidebarWidth}px` : '0px' }"
    :class="[
      'flex flex-col bg-panel shrink-0 select-none border-r border-line',
      uiStore.leftSidebarVisible ? 'overflow-visible' : 'overflow-hidden border-none',
      'transition-[width] duration-150 ease-[var(--ease-ui)]',
    ]"
  >
    <div v-if="showStickyTab" class="grid grid-cols-2 h-9 border-b border-line bg-panel shrink-0">
      <Tooltip :content="t.files" class="w-full h-full">
        <button
          type="button"
          :class="[
            'flex w-full h-full items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer border-b-2',
            currentTab === 'files'
              ? 'border-accent text-fg'
              : 'border-transparent text-fg-muted hover:text-fg hover:bg-hover',
          ]"
          @click="uiStore.leftPanelTab = 'files'"
        >
          <FolderTree class="h-3.5 w-3.5" :stroke-width="1.75" />
          <span class="truncate">{{ t.files }}</span>
        </button>
      </Tooltip>

      <Tooltip :content="`${t.stickyNoteTitle} (${fmt(modKey, 'Shift', 'M')})`" class="w-full h-full">
        <button
          type="button"
          :class="[
            'flex w-full h-full items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer border-b-2',
            currentTab === 'sticky'
              ? 'border-accent text-fg'
              : 'border-transparent text-fg-muted hover:text-fg hover:bg-hover',
          ]"
          @click="uiStore.leftPanelTab = 'sticky'"
        >
          <StickyNote class="h-3.5 w-3.5" :stroke-width="1.75" />
          <span class="truncate">{{ t.stickyNoteTab }}</span>
          <span v-if="hasStickyData" class="h-1.5 w-1.5 rounded-full bg-accent shrink-0" />
        </button>
      </Tooltip>
    </div>

    <div v-show="currentTab === 'files'" class="flex flex-1 flex-col min-h-0 overflow-hidden min-w-0">
      <FileToolbar />
      <FileTree />
    </div>

    <SidebarStickyNote v-if="currentTab === 'sticky'" />
    <SidebarFooter />
  </aside>
</template>

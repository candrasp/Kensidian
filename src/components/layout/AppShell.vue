<script setup lang="ts">
import { computed, markRaw, reactive, shallowRef, watch, onMounted, onUnmounted } from 'vue'
import { EditorView } from '@codemirror/view'
import { openSearchPanel } from '@codemirror/search'
import { useVaultStore } from '@/stores/vault'
import { useUiStore } from '@/stores/ui'
import { useTabsStore } from '@/stores/tabs'
import { ipc, isTauri } from '@/lib/ipc'
import TitleBar from './TitleBar.vue'
import LeftSidebar from './LeftSidebar.vue'
import RightSidebar from './RightSidebar.vue'
import ResizeHandle from './ResizeHandle.vue'
import TabBar from '@/components/tabs/TabBar.vue'
import StatusBar from './StatusBar.vue'
import WelcomeScreen from './WelcomeScreen.vue'
import EditorPane from '@/components/editor/EditorPane.vue'
import FormatToolbar from '@/components/editor/FormatToolbar.vue'
import EditorContextMenu from '@/components/editor/EditorContextMenu.vue'
import NewTabPage from './NewTabPage.vue'
import ProjectDashboard from '@/components/project/ProjectDashboard.vue'
import ModalHost from '@/components/modal/ModalHost.vue'
import ToastHost from '@/components/ui/ToastHost.vue'
import VaultLoadingOverlay from './VaultLoadingOverlay.vue'
import { useToastStore } from '@/stores/toast'
import { PROJECT_DASHBOARD_PATH } from '@/lib/constants'
import { t } from '@/lib/i18n/id'

const vaultStore = useVaultStore()
const uiStore = useUiStore()
const tabsStore = useTabsStore()
const toastStore = useToastStore()

const isNoteActive = computed(() => Boolean(tabsStore.activePath && tabsStore.activePath !== PROJECT_DASHBOARD_PATH))

const maxLeftSidebar = () => Math.min(480, window.innerWidth - 420)
const maxRightSidebar = () => Math.min(480, window.innerWidth - 420)
const editorView = shallowRef<EditorView | null>(null)
const viewsByTab = new Map<string, EditorView>()
const loadingTabs = reactive(new Set<string>())
const noteTabs = computed(() =>
  tabsStore.tabs.filter((tab) => Boolean(tab.path && tab.path !== PROJECT_DASHBOARD_PATH))
)

function handleTabView(tabId: string, v: EditorView | null) {
  if (v) viewsByTab.set(tabId, markRaw(v))
  else viewsByTab.delete(tabId)
  if (tabId === tabsStore.activeId) {
    editorView.value = v ? markRaw(v) : null
  }
}

watch(
  () => tabsStore.activeId,
  (id) => {
    editorView.value = viewsByTab.get(id) ?? null
  },
  { immediate: true }
)

function handleScrollToHeading(heading: { text: string; line: number }) {
  if (editorView.value) {
    const lineObj = editorView.value.state.doc.line(Math.min(heading.line, editorView.value.state.doc.lines))
    editorView.value.dispatch({
      selection: { anchor: lineObj.from },
      effects: EditorView.scrollIntoView(lineObj.from, { y: 'start', yMargin: 20 }),
    })
    editorView.value.focus()
  }
}

function handleGlobalKeydown(e: KeyboardEvent) {
  const mod = e.ctrlKey || e.metaKey
  const key = e.key.toLowerCase()
  if (mod && key === 'b') { e.preventDefault(); uiStore.toggleLeftSidebar() }
  else if (mod && key === 'o') { e.preventDefault(); uiStore.modal = uiStore.modal === 'quick-switcher' ? null : 'quick-switcher' }
  else if (mod && e.key === ',') { e.preventDefault(); uiStore.modal = uiStore.modal === 'settings' ? null : 'settings' }
  else if (mod && key === 'e') { e.preventDefault(); tabsStore.toggleMode() }
  else if (mod && e.shiftKey && key === 'f') { e.preventDefault(); uiStore.modal = uiStore.modal === 'search' ? null : 'search' }
  else if (mod && !e.shiftKey && key === 'f') {
    e.preventDefault()
    if (editorView.value) openSearchPanel(editorView.value)
  }
  else if (mod && e.shiftKey && key === 't') { e.preventDefault(); uiStore.toggleFormatToolbar() }
  else if (mod && e.shiftKey && key === 'm') {
    e.preventDefault()
    if (vaultStore.current) uiStore.toggleStickyTab()
  }
  else if (mod && e.shiftKey && key === 'c') {
    e.preventDefault()
    if (tabsStore.activeContent) {
      navigator.clipboard.writeText(tabsStore.activeContent)
      toastStore.success(t.noteContentCopied)
    }
  }
}

let unlistenVault: (() => void) | null = null
let externalReloadTimer: ReturnType<typeof setTimeout> | null = null
let isDisposed = false

async function reloadCleanTabsFromDisk() {
  for (const tab of noteTabs.value) {
    if (!tab.dirty && tab.id !== tabsStore.activeId) {
      tabsStore.clearCachedContent(tab.id)
    }
  }
  const tab = tabsStore.activeTab
  const path = tab?.path
  if (!tab || !path || path === PROJECT_DASHBOARD_PATH || tab.dirty) return
  const token = ++contentReadToken
  try {
    const res = await ipc.noteRead(path)
    if (token !== contentReadToken || tabsStore.activePath !== path || tab.dirty) return
    if (tab.mtime === res.mtime && tabsStore.getCachedContent(tab.id, path) === res.content) return
    tab.mtime = res.mtime
    tabsStore.setCachedContent(tab.id, path, res.content)
    tabsStore.activeContent = res.content
  } catch {
    // Abaikan error sementara saat file sedang ditulis oleh proses eksternal
  }
}

function scheduleExternalReload() {
  if (externalReloadTimer) clearTimeout(externalReloadTimer)
  externalReloadTimer = setTimeout(() => {
    externalReloadTimer = null
    void reloadCleanTabsFromDisk()
  }, 300)
}

onMounted(async () => {
  window.addEventListener('keydown', handleGlobalKeydown, true)
  if (isTauri) {
    const { listen } = await import('@tauri-apps/api/event')
    const unlisten = await listen('vault:changed', scheduleExternalReload)
    if (isDisposed) unlisten()
    else unlistenVault = unlisten
  }
})

onUnmounted(() => {
  isDisposed = true
  window.removeEventListener('keydown', handleGlobalKeydown, true)
  if (externalReloadTimer) clearTimeout(externalReloadTimer)
  unlistenVault?.()
})

let contentReadToken = 0
watch(
  [() => tabsStore.activePath, () => tabsStore.reloadTrigger],
  async ([path], [_oldPath, oldReload]) => {
    const token = ++contentReadToken
    const tab = tabsStore.activeTab
    if (!path || path === PROJECT_DASHBOARD_PATH || !tab) {
      tabsStore.activeContent = ''
      return
    }
    const isReload = oldReload !== undefined && tabsStore.reloadTrigger !== oldReload
    const cached = isReload ? undefined : tabsStore.getCachedContent(tab.id, path)
    if (cached !== undefined) {
      loadingTabs.delete(tab.id)
      tabsStore.activeContent = cached
    } else {
      loadingTabs.add(tab.id)
      tabsStore.activeContent = ''
    }
    try {
      const res = await ipc.noteRead(path)
      if (token !== contentReadToken || tabsStore.activePath !== path) return
      const shouldUpdate = cached === undefined || (tab.mtime !== res.mtime && !tab.dirty)
      if (shouldUpdate) {
        tab.mtime = res.mtime
        tab.dirty = false
        tabsStore.setCachedContent(tab.id, path, res.content)
        tabsStore.activeContent = res.content
      }
      loadingTabs.delete(tab.id)
    } catch {
      if (token !== contentReadToken || tabsStore.activePath !== path) return
      loadingTabs.delete(tab.id)
      if (cached === undefined) tabsStore.activeContent = ''
    }
  },
  { immediate: true }
)

function handleTabContentUpdate(tabId: string, path: string, val: string) {
  tabsStore.setCachedContent(tabId, path, val)
  if (tabId === tabsStore.activeId) {
    tabsStore.activeContent = val
  }
}
</script>

<template>
  <div class="h-screen w-screen flex flex-col bg-app text-fg overflow-hidden">
    <TitleBar />

    <WelcomeScreen v-if="vaultStore.current === null" />

    <div v-else class="flex flex-1 min-h-0 relative">
      <LeftSidebar />

      <ResizeHandle
        v-if="uiStore.leftSidebarVisible"
        side="left" :min="160" :max="maxLeftSidebar" :current-width="uiStore.leftSidebarWidth"
        @update="uiStore.setLeftSidebarWidth" @commit="uiStore.setLeftSidebarWidth" @reset="uiStore.resetLeftSidebarWidth"
      />

      <main class="flex flex-1 flex-col min-w-0 min-h-0 relative bg-app">
        <TabBar @new-tab="tabsStore.openNewTab" />
        <FormatToolbar v-if="tabsStore.activePath && tabsStore.activeTab?.mode === 'edit'" :view="editorView" />

        <div class="relative flex-1 min-h-0">
          <div class="absolute inset-0" :class="isNoteActive ? 'visible z-10' : 'invisible pointer-events-none z-0'">
            <EditorContextMenu :mode="tabsStore.activeTab?.mode ?? 'view'" :view="editorView">
              <div class="relative h-full w-full">
                <div
                  v-for="tab in noteTabs"
                  :key="tab.id"
                  class="absolute inset-0"
                  :class="tab.id === tabsStore.activeId ? 'visible z-10' : 'invisible pointer-events-none z-0'"
                >
                  <EditorPane
                    :content="tabsStore.getCachedContent(tab.id, tab.path!) ?? ''"
                    :path="tab.path!"
                    :tab-id="tab.id"
                    :loading="loadingTabs.has(tab.id)"
                    :mode="tab.mode"
                    @update:content="handleTabContentUpdate(tab.id, tab.path!, $event)"
                    @view="handleTabView(tab.id, $event)"
                  />
                </div>
              </div>
            </EditorContextMenu>
          </div>
          <ProjectDashboard v-if="tabsStore.activePath === PROJECT_DASHBOARD_PATH" class="relative z-20 h-full w-full" />
          <NewTabPage v-else-if="!tabsStore.activePath" class="relative z-20 h-full w-full" />
        </div>

        <StatusBar
          :visible="isNoteActive"
          :char-count="tabsStore.activeContent.length"
          :word-count="tabsStore.activeContent.trim() ? tabsStore.activeContent.trim().split(/\s+/).length : 0"
        />
      </main>

      <ResizeHandle
        v-if="uiStore.rightSidebarVisible && isNoteActive"
        side="right" :min="200" :max="maxRightSidebar" :current-width="uiStore.rightSidebarWidth"
        @update="uiStore.setRightSidebarWidth" @commit="uiStore.setRightSidebarWidth" @reset="uiStore.resetRightSidebarWidth"
      />

      <RightSidebar
        v-if="uiStore.rightSidebarVisible && isNoteActive"
        :content="tabsStore.activePath ? tabsStore.activeContent : ''"
        @select-heading="handleScrollToHeading"
      />
    </div>

    <ModalHost />
    <ToastHost />
    <VaultLoadingOverlay :visible="vaultStore.isSwitchingVault" :vault-name="vaultStore.current?.name" />
  </div>
</template>

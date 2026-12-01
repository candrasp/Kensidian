<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { X, Settings, SlidersHorizontal, Palette, Type, RotateCcw } from 'lucide-vue-next'
import { useSettingsStore } from '@/stores/settings'
import { t, type Locale } from '@/lib/i18n'
import SettingsAppearanceTab from './SettingsAppearanceTab.vue'
import SettingsTypographyTab from './SettingsTypographyTab.vue'

type SettingsTab = 'general' | 'appearance' | 'typography'

const emit = defineEmits<{
  (e: 'close'): void
}>()

const settingsStore = useSettingsStore()
const current = computed(() => settingsStore.current)
const activeTab = ref<SettingsTab>('general')

const tabs = computed(() => [
  { id: 'general' as const, label: t.settingsTabGeneral, icon: SlidersHorizontal },
  { id: 'appearance' as const, label: t.settingsTabAppearance, icon: Palette },
  { id: 'typography' as const, label: t.settingsTabTypography, icon: Type },
])

const languageOptions = computed<{ value: Locale; label: string }[]>(() => [
  { value: 'id', label: t.langId },
  { value: 'en', label: t.langEn },
])

const modeOptions = computed(() => [
  { value: 'view', label: t.defaultModeView },
  { value: 'edit', label: t.defaultModeEdit },
] as const)

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('close')
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => window.removeEventListener('keydown', handleKeydown))
</script>

<template>
  <div
    class="fixed inset-0 z-150 flex items-center justify-center bg-scrim backdrop-blur-xs select-none p-4 animate-in fade-in duration-100"
    @click.self="emit('close')"
  >
    <div class="flex flex-col w-full max-w-2xl h-[420px] max-h-[85vh] rounded-sm border border-line bg-panel shadow-modal overflow-hidden text-fg">
      <div class="flex items-center justify-between px-4 py-3 border-b border-line bg-panel-alt/50 shrink-0">
        <div class="flex items-center gap-2">
          <Settings class="h-4 w-4 text-accent" :stroke-width="1.75" />
          <h2 class="text-sm font-semibold tracking-wide">{{ t.settings }}</h2>
        </div>
        <button
          type="button"
          class="h-7 w-7 rounded-sm flex items-center justify-center text-fg-muted hover:bg-hover hover:text-fg cursor-pointer transition-colors"
          @click="emit('close')"
        >
          <X class="h-4 w-4" :stroke-width="1.75" />
        </button>
      </div>

      <div class="flex flex-1 min-h-0">
        <nav class="w-44 shrink-0 border-r border-line bg-panel-alt/30 p-2 flex flex-col gap-0.5 text-xs">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            type="button"
            :class="[
              'flex items-center gap-2 px-2.5 py-1.5 rounded-sm text-left cursor-pointer transition-colors',
              activeTab === tab.id ? 'bg-accent-soft text-fg font-medium' : 'text-fg-muted hover:bg-hover hover:text-fg',
            ]"
            @click="activeTab = tab.id"
          >
            <component :is="tab.icon" :class="['h-3.5 w-3.5 shrink-0', activeTab === tab.id ? 'text-accent' : 'text-fg-muted']" :stroke-width="1.75" />
            <span class="truncate">{{ tab.label }}</span>
          </button>
          <button
            type="button"
            class="mt-auto flex items-center gap-2 px-2.5 py-1.5 rounded-sm text-left text-fg-muted hover:text-danger hover:bg-danger/10 cursor-pointer transition-colors"
            @click="settingsStore.reset()"
          >
            <RotateCcw class="h-3.5 w-3.5 shrink-0" :stroke-width="1.75" />
            <span class="truncate">{{ t.resetDefault }}</span>
          </button>
        </nav>

        <div class="flex-1 px-6 py-5 text-xs overflow-y-auto">
          <div v-if="activeTab === 'general'" class="divide-y divide-line/60">
            <div class="flex items-center justify-between gap-4 pb-3.5">
              <span class="font-medium text-fg">{{ t.languageLabel }}</span>
              <div class="inline-flex rounded-sm border border-line bg-panel-alt p-0.5 gap-0.5">
                <button v-for="opt in languageOptions" :key="opt.value" type="button" :class="['px-3 py-1 rounded-sm text-xs cursor-pointer transition-colors', (current.language || 'id') === opt.value ? 'bg-accent text-accent-fg font-medium' : 'text-fg-muted hover:text-fg']" @click="settingsStore.update({ language: opt.value })">{{ opt.label }}</button>
              </div>
            </div>

            <div class="flex items-center justify-between gap-4 pt-3.5">
              <span class="font-medium text-fg">{{ t.defaultNoteModeLabel }}</span>
              <div class="inline-flex rounded-sm border border-line bg-panel-alt p-0.5 gap-0.5">
                <button v-for="opt in modeOptions" :key="opt.value" type="button" :class="['px-3 py-1 rounded-sm text-xs cursor-pointer transition-colors', current.defaultNoteMode === opt.value ? 'bg-accent text-accent-fg font-medium' : 'text-fg-muted hover:text-fg']" @click="settingsStore.update({ defaultNoteMode: opt.value })">{{ opt.label }}</button>
              </div>
            </div>
          </div>

          <SettingsAppearanceTab v-else-if="activeTab === 'appearance'" />
          <SettingsTypographyTab v-else />
        </div>
      </div>
    </div>
  </div>
</template>

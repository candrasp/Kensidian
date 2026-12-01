<script setup lang="ts">
import { computed } from 'vue'
import { Moon, Sun, Monitor } from 'lucide-vue-next'
import { useSettingsStore, type ColorScheme } from '@/stores/settings'
import { t } from '@/lib/i18n'

const settingsStore = useSettingsStore()
const current = computed(() => settingsStore.current)

const themeOptions = computed(() => [
  { value: 'dark', label: t.themeDark, icon: Moon },
  { value: 'light', label: t.themeLight, icon: Sun },
  { value: 'system', label: t.themeSystem, icon: Monitor },
] as const)

const schemeOptions: { value: ColorScheme; label: string }[] = [
  { value: 'nord', label: 'Nord Dark' },
  { value: 'onedark', label: 'One Dark' },
  { value: 'minimal', label: 'Minimal' },
  { value: 'tokyonight', label: 'Tokyo Night' },
  { value: 'catppuccin', label: 'Catppuccin' },
  { value: 'sepia', label: 'Warm Sepia' },
]
</script>

<template>
  <div class="divide-y divide-line/60">
    <div class="flex items-center justify-between gap-4 pb-3.5">
      <span class="font-medium text-fg">{{ t.themeLabel }}</span>
      <div class="inline-flex rounded-sm border border-line bg-panel-alt p-0.5 gap-0.5">
        <button
          v-for="opt in themeOptions"
          :key="opt.value"
          type="button"
          :class="[
            'flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs cursor-pointer transition-colors',
            current.theme === opt.value
              ? 'bg-accent text-accent-fg font-medium'
              : 'text-fg-muted hover:text-fg',
          ]"
          @click="settingsStore.update({ theme: opt.value })"
        >
          <component :is="opt.icon" class="h-3.5 w-3.5" :stroke-width="1.75" />
          <span>{{ opt.label }}</span>
        </button>
      </div>
    </div>

    <div class="flex flex-col gap-2.5 pt-3.5">
      <span class="font-medium text-fg">{{ t.colorSchemeLabel }}</span>
      <div class="grid grid-cols-3 gap-2">
        <button
          v-for="opt in schemeOptions"
          :key="opt.value"
          type="button"
          :class="[
            'flex items-center justify-center py-2 px-2.5 rounded-sm border text-xs cursor-pointer transition-colors',
            (current.colorScheme || 'nord') === opt.value
              ? 'border-accent bg-accent text-accent-fg font-medium'
              : 'border-line bg-panel-alt text-fg-muted hover:border-line-strong hover:bg-hover hover:text-fg',
          ]"
          @click="settingsStore.update({ colorScheme: opt.value })"
        >
          {{ opt.label }}
        </button>
      </div>
    </div>
  </div>
</template>

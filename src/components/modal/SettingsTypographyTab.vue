<script setup lang="ts">
import { computed } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { t } from '@/lib/i18n'
import SelectBox from '@/components/ui/SelectBox.vue'

const settingsStore = useSettingsStore()
const current = computed(() => settingsStore.current)

const fontUiOptions = computed(() => [
  { value: '', label: t.fontDefault },
  { value: '"Inter Variable", Inter, sans-serif', label: t.fontInter },
  { value: '"Plus Jakarta Sans", sans-serif', label: t.fontJakarta },
  { value: '"Source Sans 3", sans-serif', label: t.fontSourceSans },
  { value: '"JetBrains Mono", monospace', label: t.fontMono },
])

const fontOptions = computed(() => [
  { value: '', label: t.fontDefault },
  { value: '"Inter Variable", Inter, sans-serif', label: t.fontInter },
  { value: '"Plus Jakarta Sans", sans-serif', label: t.fontJakarta },
  { value: '"Source Sans 3", sans-serif', label: t.fontSourceSans },
  { value: '"Atkinson Hyperlegible Next", sans-serif', label: t.fontAtkinson },
  { value: 'Literata, Georgia, serif', label: t.fontLiterata },
  { value: 'Lora, Georgia, serif', label: t.fontLora },
  { value: 'Merriweather, Georgia, serif', label: t.fontSerif },
  { value: '"JetBrains Mono", monospace', label: t.fontMono },
])

const fontMonoOptions = computed(() => [
  { value: '', label: t.fontDefault },
  { value: '"JetBrains Mono", monospace', label: t.fontMono },
  { value: '"Fira Code", Consolas, monospace', label: t.fontFira },
  { value: 'Consolas, "SF Mono", monospace', label: t.fontConsolas },
])

const sliderClass =
  'appearance-none h-1.5 w-32 rounded-full bg-line cursor-pointer accent-accent [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-accent [&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-panel [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:hover:scale-110'
</script>

<template>
  <div class="divide-y divide-line/60">
    <div class="flex items-center justify-between gap-4 pb-3">
      <span class="font-medium text-fg shrink-0">{{ t.fontUiFamilyLabel }}</span>
      <SelectBox
        class="w-56 shrink-0"
        :model-value="current.fontUi || ''"
        :options="fontUiOptions"
        @update:model-value="settingsStore.update({ fontUi: $event || null })"
      />
    </div>

    <div class="flex items-center justify-between gap-4 py-3">
      <span class="font-medium text-fg shrink-0">{{ t.fontFamilyLabel }}</span>
      <SelectBox
        class="w-56 shrink-0"
        :model-value="current.fontText || ''"
        :options="fontOptions"
        @update:model-value="settingsStore.update({ fontText: $event || null })"
      />
    </div>

    <div class="flex items-center justify-between gap-4 py-3">
      <span class="font-medium text-fg shrink-0">{{ t.fontMonoFamilyLabel }}</span>
      <SelectBox
        class="w-56 shrink-0"
        mono
        :model-value="current.fontMono || ''"
        :options="fontMonoOptions"
        @update:model-value="settingsStore.update({ fontMono: $event || null })"
      />
    </div>

    <div class="flex items-center justify-between gap-4 py-3">
      <span class="font-medium text-fg">{{ t.fontSizeUiLabel }}</span>
      <div class="flex items-center gap-2.5">
        <input
          type="range"
          min="11"
          max="15"
          :value="current.fontSizeUi ?? 12"
          :class="sliderClass"
          @input="settingsStore.update({ fontSizeUi: Number(($event.target as HTMLInputElement).value) })"
        />
        <span class="font-mono text-fg-muted w-9 text-right tabular-nums">{{ current.fontSizeUi ?? 12 }}px</span>
      </div>
    </div>

    <div class="flex items-center justify-between gap-4 pt-3">
      <span class="font-medium text-fg">{{ t.fontSizeLabel }}</span>
      <div class="flex items-center gap-2.5">
        <input
          type="range"
          min="13"
          max="20"
          :value="current.fontSize"
          :class="sliderClass"
          @input="settingsStore.update({ fontSize: Number(($event.target as HTMLInputElement).value) })"
        />
        <span class="font-mono text-fg-muted w-9 text-right tabular-nums">{{ current.fontSize }}px</span>
      </div>
    </div>
  </div>
</template>

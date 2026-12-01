<script setup lang="ts">
import { computed } from 'vue'
import {
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectPortal,
  SelectContent,
  SelectViewport,
  SelectItem,
  SelectItemText,
  SelectItemIndicator,
} from 'reka-ui'
import { ChevronDown, Check } from 'lucide-vue-next'

const DEFAULT_SENTINEL = '__default__'

const props = defineProps<{
  modelValue: string
  options: ReadonlyArray<{ value: string; label: string }>
  placeholder?: string
  mono?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const mappedValue = computed({
  get: () => (props.modelValue === '' ? DEFAULT_SENTINEL : props.modelValue),
  set: (val: string) => emit('update:modelValue', val === DEFAULT_SENTINEL ? '' : val),
})
</script>

<template>
  <div>
    <SelectRoot v-model="mappedValue">
      <SelectTrigger
        :class="[
          'group flex items-center justify-between gap-2 w-full h-8 rounded-sm border border-line bg-panel-alt px-2.5 text-xs text-fg transition-colors cursor-pointer select-none hover:border-line-strong data-[state=open]:border-accent',
          mono ? 'font-mono' : '',
        ]"
      >
        <SelectValue :placeholder="placeholder" class="truncate text-left" />
        <ChevronDown
          class="h-3.5 w-3.5 shrink-0 text-fg-muted transition-transform duration-150 group-data-[state=open]:rotate-180"
          :stroke-width="1.75"
        />
      </SelectTrigger>

      <SelectPortal>
        <SelectContent
          position="popper"
          :side-offset="4"
          :collision-padding="8"
          class="z-200 min-w-[var(--reka-select-trigger-width)]"
        >
          <SelectViewport class="max-h-60 overflow-y-auto rounded-sm border border-line-strong bg-panel shadow-menu p-1 flex flex-col gap-0.5">
            <SelectItem
              v-for="opt in options"
              :key="opt.value || DEFAULT_SENTINEL"
              :value="opt.value === '' ? DEFAULT_SENTINEL : opt.value"
              :class="[
                'flex items-center justify-between gap-2 rounded-sm px-2.5 py-1.5 text-xs text-fg-muted cursor-pointer select-none outline-none data-[highlighted]:bg-hover data-[highlighted]:text-fg data-[state=checked]:bg-selected data-[state=checked]:text-fg data-[state=checked]:font-medium',
                mono ? 'font-mono' : '',
              ]"
            >
              <SelectItemText class="truncate">{{ opt.label }}</SelectItemText>
              <SelectItemIndicator>
                <Check class="h-3.5 w-3.5 shrink-0 text-accent" :stroke-width="2" />
              </SelectItemIndicator>
            </SelectItem>
          </SelectViewport>
        </SelectContent>
      </SelectPortal>
    </SelectRoot>
  </div>
</template>

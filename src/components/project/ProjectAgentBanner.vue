<script setup lang="ts">
import { ref } from 'vue'
import { Sparkles, Copy, Check, X } from 'lucide-vue-next'
import { useToastStore } from '@/stores/toast'
import { t } from '@/lib/i18n'
import { buildAgentBootstrapPrompt } from '@/lib/projectAgentBootstrap'
import IconButton from '@/components/ui/IconButton.vue'

const props = defineProps<{
  projectName: string
  stacks: string[]
  existingDocs: string[]
}>()

const emit = defineEmits<{
  (e: 'dismiss'): void
}>()

const toastStore = useToastStore()
const copied = ref(false)

async function copyPrompt() {
  try {
    const prompt = buildAgentBootstrapPrompt({
      projectName: props.projectName,
      stacks: props.stacks,
      existingDocs: props.existingDocs,
    })
    await navigator.clipboard.writeText(prompt)
    copied.value = true
    toastStore.success(t.setupPromptCopied)
    setTimeout(() => { copied.value = false }, 1800)
  } catch {
    toastStore.error(t.copyPromptFailed)
  }
}
</script>

<template>
  <div class="w-full max-w-6xl mx-auto rounded-sm border border-accent/35 bg-accent-soft px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
    <div class="flex items-start gap-2.5 min-w-0">
      <Sparkles class="h-4 w-4 text-accent shrink-0 mt-0.5" :stroke-width="1.75" />
      <div class="flex flex-col gap-0.5 min-w-0">
        <span class="text-xs font-semibold text-fg">{{ t.agentBannerTitle }}</span>
        <span class="text-[11px] text-fg-muted leading-relaxed">{{ t.agentBannerDesc }}</span>
      </div>
    </div>
    <div class="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-sm bg-accent px-2.5 py-1 text-[11px] font-medium text-accent-fg hover:bg-accent-hover transition-colors cursor-pointer"
        @click="copyPrompt"
      >
        <Check v-if="copied" class="h-3 w-3 shrink-0" :stroke-width="2" />
        <Copy v-else class="h-3 w-3 shrink-0" :stroke-width="1.75" />
        <span>{{ copied ? t.copiedExclaim : t.copySetupPrompt }}</span>
      </button>
      <IconButton size="xs" :icon="X" :label="t.close" @click="emit('dismiss')" />
    </div>
  </div>
</template>

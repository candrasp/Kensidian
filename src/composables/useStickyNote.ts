import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useVaultStore } from '@/stores/vault'
import { STICKY_NOTE_MAX_LENGTH } from '@/lib/constants'

export interface StickyNoteItem {
  id: string
  text: string
  pinned: boolean
  updatedAt: number
}

const STORAGE_PREFIX = 'kensidian:stickies:'
const LEGACY_PREFIX = 'kensidian:sticky:'
const PERSIST_DEBOUNCE_MS = 250

function readNotes(key: string): StickyNoteItem[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${key}`)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    }
    const legacy = localStorage.getItem(`${LEGACY_PREFIX}${key}`)
    if (legacy) {
      const migrated: StickyNoteItem[] = [
        { id: crypto.randomUUID(), text: legacy, pinned: false, updatedAt: Date.now() },
      ]
      localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(migrated))
      localStorage.removeItem(`${LEGACY_PREFIX}${key}`)
      return migrated
    }
  } catch {
    // Abaikan jika localStorage rusak atau tidak tersedia
  }
  return []
}

function writeNotes(key: string, items: StickyNoteItem[]) {
  try {
    if (items.length > 0) localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(items))
    else localStorage.removeItem(`${STORAGE_PREFIX}${key}`)
  } catch {
    // Abaikan jika localStorage penuh
  }
}

export const useStickyNote = defineStore('stickyNote', () => {
  const vaultStore = useVaultStore()
  const items = ref<StickyNoteItem[]>([])
  let persistTimer: ReturnType<typeof setTimeout> | null = null
  let activeVaultKey = vaultStore.current?.path || 'default'

  function getVaultKey(): string {
    return vaultStore.current?.path || 'default'
  }

  function flushPersist() {
    if (!persistTimer) return
    clearTimeout(persistTimer)
    persistTimer = null
    writeNotes(activeVaultKey, items.value)
  }

  function persistNow() {
    if (persistTimer) {
      clearTimeout(persistTimer)
      persistTimer = null
    }
    writeNotes(activeVaultKey, items.value)
  }

  function schedulePersist() {
    if (persistTimer) clearTimeout(persistTimer)
    persistTimer = setTimeout(() => {
      persistTimer = null
      writeNotes(activeVaultKey, items.value)
    }, PERSIST_DEBOUNCE_MS)
  }

  function loadForCurrentVault() {
    flushPersist()
    activeVaultKey = getVaultKey()
    items.value = readNotes(activeVaultKey)
  }

  function addNote(): string {
    const id = crypto.randomUUID()
    items.value = [{ id, text: '', pinned: false, updatedAt: Date.now() }, ...items.value]
    persistNow()
    return id
  }

  function updateNote(id: string, text: string) {
    const safeText = text.slice(0, STICKY_NOTE_MAX_LENGTH)
    items.value = items.value.map((n) => (n.id === id ? { ...n, text: safeText, updatedAt: Date.now() } : n))
    schedulePersist()
  }

  function togglePin(id: string) {
    items.value = items.value.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n))
    persistNow()
  }

  function removeNote(id: string) {
    items.value = items.value.filter((n) => n.id !== id)
    persistNow()
  }

  const notes = computed(() =>
    [...items.value].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt),
  )

  watch(() => vaultStore.current?.path, loadForCurrentVault, { immediate: true })
  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', flushPersist)
  }

  return {
    notes,
    addNote,
    updateNote,
    togglePin,
    removeNote,
  }
})

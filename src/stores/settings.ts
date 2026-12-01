import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { NoteMode } from '@/lib/ipc/types'
import { setLocale, type Locale } from '@/lib/i18n'

export type ColorScheme = 'nord' | 'onedark' | 'minimal' | 'tokyonight' | 'catppuccin' | 'sepia'

export interface Settings {
  language: Locale
  theme: 'dark' | 'light' | 'system'
  colorScheme: ColorScheme
  accentColor: string | null
  fontUi: string | null
  fontText: string | null
  fontMono: string | null
  fontSize: number
  fontSizeUi: number
  readableLineLength: boolean
  lineWidth: number
  defaultNoteMode: NoteMode
  editMode: 'source' | 'live'
  autosaveMs: number
  showFormatToolbar: boolean
  showLineNumbers: boolean
  spellcheck: boolean
  confirmDelete: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  language: 'en',
  theme: 'dark',
  colorScheme: 'onedark',
  accentColor: null,
  fontUi: '"Inter Variable", Inter, sans-serif',
  fontText: '"Inter Variable", Inter, sans-serif',
  fontMono: '"JetBrains Mono", monospace',
  fontSize: 15,
  fontSizeUi: 12,
  readableLineLength: true,
  lineWidth: 900,
  defaultNoteMode: 'view',
  editMode: 'source',
  autosaveMs: 1000,
  showFormatToolbar: true,
  showLineNumbers: false,
  spellcheck: false,
  confirmDelete: true,
}

export const useSettingsStore = defineStore('settings', () => {
  const current = ref<Settings>({ ...DEFAULT_SETTINGS })

  function applyTheme(theme: 'dark' | 'light' | 'system') {
    const isDark = theme === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : theme === 'dark'
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light')
  }

  function applyColorScheme(scheme: ColorScheme) {
    document.documentElement.setAttribute('data-scheme', scheme)
  }

  function applyFontUi(font: string | null) {
    if (font) {
      document.documentElement.style.setProperty('--font-ui', font)
    } else {
      document.documentElement.style.removeProperty('--font-ui')
    }
  }

  function applyFont(font: string | null) {
    if (font) {
      document.documentElement.style.setProperty('--font-text', font)
    } else {
      document.documentElement.style.removeProperty('--font-text')
    }
  }

  function applyFontMono(font: string | null) {
    if (font) {
      document.documentElement.style.setProperty('--font-mono', font)
    } else {
      document.documentElement.style.removeProperty('--font-mono')
    }
  }

  function applyFontSize(size: number) {
    document.documentElement.style.setProperty('--font-size-text', `${size}px`)
  }

  function applyFontSizeUi(size: number) {
    const root = document.documentElement.style
    root.removeProperty('font-size')
    if (size === 12) {
      root.removeProperty('--text-xs')
      root.removeProperty('--text-sm')
      root.removeProperty('--text-base')
      root.removeProperty('--dashboard-card-h')
    } else {
      root.setProperty('--text-xs', `${size}px`)
      root.setProperty('--text-sm', `${size + 2}px`)
      root.setProperty('--text-base', `${size + 4}px`)
      root.setProperty('--dashboard-card-h', `${Math.round(330 * (size / 12))}px`)
    }
  }

  async function load() {
    try {
      const saved = await (await import('@/lib/ipc')).ipc.settingsLoad()
      if (saved) {
        current.value = { ...DEFAULT_SETTINGS, ...saved }
      }
    } catch {
      // gunakan default
    }
    applyTheme(current.value.theme)
    applyColorScheme(current.value.colorScheme ?? 'onedark')
    applyFontUi(current.value.fontUi)
    applyFont(current.value.fontText)
    applyFontMono(current.value.fontMono)
    applyFontSize(current.value.fontSize)
    applyFontSizeUi(current.value.fontSizeUi ?? 12)
    setLocale(current.value.language ?? 'en')
  }

  async function update(partial: Partial<Settings>) {
    current.value = { ...current.value, ...partial }
    if (partial.language) setLocale(partial.language)
    if (partial.theme) applyTheme(partial.theme)
    if (partial.colorScheme) applyColorScheme(partial.colorScheme)
    if (partial.fontUi !== undefined) applyFontUi(partial.fontUi)
    if (partial.fontText !== undefined) applyFont(partial.fontText)
    if (partial.fontMono !== undefined) applyFontMono(partial.fontMono)
    if (partial.fontSize !== undefined) applyFontSize(partial.fontSize)
    if (partial.fontSizeUi !== undefined) applyFontSizeUi(partial.fontSizeUi)
    try {
      const { ipc } = await import('@/lib/ipc')
      await ipc.settingsSave(current.value)
    } catch (e) {
      console.error('Gagal menyimpan settings:', e)
    }
  }

  async function reset() {
    await update({ ...DEFAULT_SETTINGS })
  }

  return { current, load, update, reset, applyTheme, applyColorScheme, applyFontUi, applyFont }
})

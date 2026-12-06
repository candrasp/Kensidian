import { isTauri } from '@/lib/ipc'

export async function readClipboardText(): Promise<string> {
  if (isTauri) {
    const { readText } = await import('@tauri-apps/plugin-clipboard-manager')
    return readText()
  }
  return navigator.clipboard.readText()
}

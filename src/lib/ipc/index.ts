import { tauriIpc } from './tauri'
import { mockIpc } from './mock'
export { IpcException } from './types'

export const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
const useMock = !isTauri || import.meta.env.VITE_MOCK_IPC === '1'

export const ipc = useMock ? mockIpc : tauriIpc
export * from './types'

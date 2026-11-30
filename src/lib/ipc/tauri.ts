import type {
  VaultInfo,
  FileEntry,
  NoteRef,
  NoteContent,
  SearchHit,
  BacklinkRef,
  VaultConfig,
  ItemStyle,
  Workspace,
  SyncConfig,
  SyncConfigInput,
  SyncStatus,
  GitStatus,
  IdeInfo,
} from './types'
import { IpcException } from './types'
import { invoke } from '@tauri-apps/api/core'
import type { Settings } from '@/stores/settings'

async function call<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  try {
    return await invoke<T>(cmd, args)
  } catch (err: unknown) {
    const e = err as { code?: string; message?: string }
    if (e && typeof e.code === 'string') {
      throw new IpcException(e.code, e.message ?? 'IPC error')
    }
    throw err
  }
}

export const tauriIpc = {
  settingsLoad: () => call<Settings | null>('settings_load'),
  settingsSave: (settings: Settings) => call<void>('settings_save', { settings }),
  vaultListRecent: () => call<VaultInfo[]>('vault_list_recent'),
  vaultRemoveRecent: (path: string) => call<VaultInfo[]>('vault_remove_recent', { path }),
  vaultGetCurrent: () => call<VaultInfo | null>('vault_get_current'),
  vaultOpen: (path: string, isProject?: boolean) => call<VaultInfo>('vault_open', { path, isProject }),
  vaultCreate: (parentPath: string, name: string) => call<VaultInfo>('vault_create', { parentPath, name }),
  vaultClose: () => call<void>('vault_close'),
  vaultConfigLoad: () => call<VaultConfig>('vault_config_load'),
  itemStyleSet: (path: string, style: ItemStyle | null) => call<void>('item_style_set', { path, style }),
  workspaceLoad: () => call<Workspace | null>('workspace_load'),
  workspaceSave: (workspace: Workspace) => call<void>('workspace_save', { workspace }),
  fsListDir: (path: string) => call<FileEntry[]>('fs_list_dir', { path }),
  vaultListNotes: () => call<NoteRef[]>('vault_list_notes'),
  noteRead: (path: string) => call<NoteContent>('note_read', { path }),
  noteWrite: (path: string, content: string, expectedMtime: number) =>
    call<{ mtime: number }>('note_write', { path, content, expectedMtime }),
  noteCreate: (path: string, content?: string) => call<{ mtime: number }>('note_create', { path, content }),
  fsCreateFolder: (path: string) => call<void>('fs_create_folder', { path }),
  fsRename: (from: string, to: string) => call<void>('fs_rename', { from, to }),
  fsDelete: (path: string, toTrash = true) => call<void>('fs_delete', { path, toTrash }),
  revealInFileManager: (path: string) => call<void>('reveal_in_file_manager', { path }),
  saveAsset: (srcPath: string) => call<string>('fs_save_asset', { srcPath }),
  writeAsset: (fileName: string, data: number[] | Uint8Array) =>
    call<string>('fs_write_asset', { fileName, data: Array.from(data) }),
  searchInVault: (query: string, useRegex: boolean, caseSensitive: boolean) =>
    call<SearchHit[]>('search_in_vault', { query, useRegex, caseSensitive }),
  projectGetGitStatus: () => call<GitStatus>('project_get_git_status'),
  projectInitGit: () => call<void>('project_init_git'),
  projectOpenTerminal: () => call<void>('project_open_terminal'),
  projectDetectIdes: () => call<IdeInfo[]>('project_detect_ides'),
  projectOpenIde: (ideId: string) => call<void>('project_open_ide', { ideId }),
  backlinksGet: (path: string) => call<BacklinkRef[]>('backlinks_get', { path }),
  backlinksCount: (path: string) => call<number>('backlinks_count', { path }),
  syncConfigLoad: () => call<SyncConfig>('sync_config_load'),
  syncConfigSave: (config: SyncConfigInput) => call<void>('sync_config_save', { config }),
  syncCredentialsSet: (accessKeyId: string, secretAccessKey: string) =>
    call<void>('sync_credentials_set', { accessKeyId, secretAccessKey }),
  syncCredentialsClear: () => call<void>('sync_credentials_clear'),
  syncTest: () => call<void>('sync_test'),
  syncStart: () => call<void>('sync_start'),
  syncCancel: () => call<void>('sync_cancel'),
  syncStatus: () => call<SyncStatus>('sync_status'),
  fsImportExternal: (srcPath: string, vaultDir: string) =>
    call<string>('fs_import_external', { srcPath, vaultDir }),
}

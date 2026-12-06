import type enMessages from './locales/en.json'
import type idMessages from './locales/id.json'

type MissingInId = Exclude<keyof typeof enMessages, keyof typeof idMessages>
export type AssertIdComplete<T extends never = MissingInId> = T

export type Locale = 'id' | 'en'

export interface DynamicMessages {
  deleteConfirmDesc: (count: number) => string
  deleteSingleDesc: (name: string) => string
  words: (v: number) => string
  chars: (v: number) => string
  backlinks: (v: number) => string
  otherTabsCount: (count: number) => string
  otherTabsTooltip: (count: number) => string
  dragItemsCount: (count: number) => string
  itemCounts: (files: number, folders: number) => string
  currentVault: (name: string) => string
  totalNotesCount: (count: number) => string
  updateVersion: (ver: string) => string
  releasedOn: (date: string) => string
  searchResults: (count: number) => string
  removeRecentVaultDesc: (name: string) => string
  projectDepsCount: (count: number) => string
  projectDepsTitle: (count: number) => string
  openInIdeTooltip: (name: string) => string
  gitUncommittedFiles: (count: number) => string
  gitUnignoredHeavyDirs: (dirs: string) => string
  gitSecretWarning: (items: string) => string
  moreItemsCount: (count: number) => string
  timeMinutesAgo: (m: number) => string
  timeHoursAgo: (h: number) => string
  timeDaysAgo: (d: number) => string
  devlogShowMore: (count: number) => string
  createFileFailed: (name: string) => string
  fileCreated: (name: string) => string
  promptCopied: (name: string) => string
  roadmapNoChecklist: (name: string) => string
  percentDone: (pct: number) => string
  showCompletedCount: (count: number) => string
  tasksProgress: (done: number, total: number) => string
  cmdCopied: (cmd: string) => string
  devlogCommitPrefix: (msg: string) => string
  devlogFilesChanged: (count: number) => string
  devlogChangedPrefix: (files: string) => string
  followOnThreads: (handle: string) => string
}

export type Messages = {
  [K in keyof typeof enMessages]: K extends keyof DynamicMessages ? DynamicMessages[K] : string
}

export const PARAM_KEYS: Record<keyof DynamicMessages, readonly string[]> = {
  deleteConfirmDesc: ['count'],
  deleteSingleDesc: ['name'],
  words: ['v'],
  chars: ['v'],
  backlinks: ['v'],
  otherTabsCount: ['count'],
  otherTabsTooltip: ['count'],
  dragItemsCount: ['count'],
  itemCounts: ['files', 'folders'],
  currentVault: ['name'],
  totalNotesCount: ['count'],
  updateVersion: ['ver'],
  releasedOn: ['date'],
  searchResults: ['count'],
  removeRecentVaultDesc: ['name'],
  projectDepsCount: ['count'],
  projectDepsTitle: ['count'],
  openInIdeTooltip: ['name'],
  gitUncommittedFiles: ['count'],
  gitUnignoredHeavyDirs: ['dirs'],
  gitSecretWarning: ['items'],
  moreItemsCount: ['count'],
  timeMinutesAgo: ['m'],
  timeHoursAgo: ['h'],
  timeDaysAgo: ['d'],
  devlogShowMore: ['count'],
  createFileFailed: ['name'],
  fileCreated: ['name'],
  promptCopied: ['name'],
  roadmapNoChecklist: ['name'],
  percentDone: ['pct'],
  showCompletedCount: ['count'],
  tasksProgress: ['done', 'total'],
  cmdCopied: ['cmd'],
  devlogCommitPrefix: ['msg'],
  devlogFilesChanged: ['count'],
  devlogChangedPrefix: ['files'],
  followOnThreads: ['handle'],
}

import type { IconColor } from '@/lib/ipc/types'

export const COLOR_OPTIONS: { name: IconColor; cssVar: string; hex: string }[] = [
  { name: 'red', cssVar: 'var(--icon-red)', hex: '#bf616a' },
  { name: 'rose', cssVar: '#f43f5e', hex: '#f43f5e' },
  { name: 'orange', cssVar: 'var(--icon-orange)', hex: '#d08770' },
  { name: 'amber', cssVar: '#f59e0b', hex: '#f59e0b' },
  { name: 'yellow', cssVar: 'var(--icon-yellow)', hex: '#ebcb8b' },
  { name: 'lime', cssVar: '#84cc16', hex: '#84cc16' },
  { name: 'green', cssVar: 'var(--icon-green)', hex: '#a3be8c' },
  { name: 'emerald', cssVar: '#10b981', hex: '#10b981' },
  { name: 'teal', cssVar: 'var(--icon-teal)', hex: '#88c0d0' },
  { name: 'cyan', cssVar: '#06b6d4', hex: '#06b6d4' },
  { name: 'blue', cssVar: 'var(--icon-blue)', hex: '#81a1c1' },
  { name: 'indigo', cssVar: '#6366f1', hex: '#6366f1' },
  { name: 'purple', cssVar: 'var(--icon-purple)', hex: '#b48ead' },
  { name: 'pink', cssVar: 'var(--icon-pink)', hex: '#d97ca9' },
  { name: 'gray', cssVar: 'var(--icon-gray)', hex: '#9aa2b2' },
]

export const COLOR_MAP: Record<IconColor, string> = {
  red: 'var(--icon-red)',
  rose: '#f43f5e',
  orange: 'var(--icon-orange)',
  amber: '#f59e0b',
  yellow: 'var(--icon-yellow)',
  lime: '#84cc16',
  green: 'var(--icon-green)',
  emerald: '#10b981',
  teal: 'var(--icon-teal)',
  cyan: '#06b6d4',
  blue: 'var(--icon-blue)',
  indigo: '#6366f1',
  purple: 'var(--icon-purple)',
  pink: 'var(--icon-pink)',
  gray: 'var(--icon-gray)',
}

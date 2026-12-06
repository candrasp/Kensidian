import type { NoteRef } from '@/lib/ipc/types'

function normalizeRelative(baseDir: string, rel: string): string {
  const parts = baseDir ? baseDir.split('/').filter(Boolean) : []
  for (const seg of rel.split('/')) {
    if (!seg || seg === '.') continue
    if (seg === '..') {
      parts.pop()
    } else {
      parts.push(seg)
    }
  }
  return parts.join('/')
}

export function resolveNoteTarget(
  rawHref: string,
  activePath: string | null,
  notes: NoteRef[],
): string {
  const cleaned = rawHref.trim().split('#')[0].replace(/\\/g, '/')
  if (!cleaned) return rawHref

  const withExt = cleaned.endsWith('.md') ? cleaned : `${cleaned}.md`
  const activeDir = activePath && activePath.includes('/')
    ? activePath.slice(0, activePath.lastIndexOf('/'))
    : ''

  const candidates: string[] = []
  if (cleaned.startsWith('./') || cleaned.startsWith('../')) {
    candidates.push(normalizeRelative(activeDir, withExt))
  } else {
    if (activeDir && !cleaned.includes('/')) {
      candidates.push(`${activeDir}/${withExt}`)
    }
    candidates.push(withExt.replace(/^\/+/, ''))
  }

  for (const cand of candidates) {
    const exact = notes.find((n) => n.path === cand)
    if (exact) return exact.path
  }

  for (const cand of candidates) {
    const lower = cand.toLowerCase()
    const ci = notes.find((n) => n.path.toLowerCase() === lower)
    if (ci) return ci.path
  }

  if (!cleaned.includes('/')) {
    const targetName = withExt.toLowerCase()
    const byName = notes.find((n) => {
      const base = n.path.split('/').pop()?.toLowerCase() ?? ''
      return base === targetName
    })
    if (byName) return byName.path
  }

  return candidates[0] ?? withExt
}

export function formatNoteLink(targetPath: string, selectedText: string): string {
  const cleanLabel = selectedText.trim()
  if (cleanLabel) return `[${cleanLabel}](${targetPath})`
  const fileName = targetPath.split('/').pop() ?? targetPath
  const title = fileName.replace(/\.md$/i, '')
  return `[${title}](${targetPath})`
}

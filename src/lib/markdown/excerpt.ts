export function extractNoteExcerpt(raw: string, subPart: string): string | null {
  const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')
  if (!subPart) return body
  const lines = body.split(/\r?\n/)
  if (subPart.startsWith('^')) {
    const id = subPart.slice(1).trim()
    const line = lines.find((l) => l.trimEnd().endsWith(`^${id}`))
    return line ? line.replace(new RegExp(`\\s*\\^${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`), '') : null
  }
  const target = subPart.toLowerCase()
  let startIdx = -1
  let startLevel = 7
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(#{1,6})\s+(.+?)\s*#*\s*$/)
    if (m && m[2].trim().toLowerCase() === target) {
      startIdx = i
      startLevel = m[1].length
      break
    }
  }
  if (startIdx === -1) return null
  let endIdx = lines.length
  for (let i = startIdx + 1; i < lines.length; i++) {
    const m = lines[i].match(/^(#{1,6})\s+/)
    if (m && m[1].length <= startLevel) {
      endIdx = i
      break
    }
  }
  return lines.slice(startIdx, endIdx).join('\n')
}

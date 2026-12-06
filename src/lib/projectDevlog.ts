import { currentLocale } from '@/lib/i18n'

export interface DevlogSession {
  time: string
  branch: string
  completed: string
  next: string
}

export interface DevlogFile {
  name: string
  path: string
  sessions: DevlogSession[]
}

export interface DevlogSegment {
  text: string
  isCode: boolean
}

function cleanLine(raw: string): string {
  return raw
    .trim()
    .replace(/^[-*]\s+/, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .trim()
}

function splitBySemicolon(line: string): string[] {
  const parts: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '(') depth++
    else if (ch === ')' && depth > 0) depth--
    else if (ch === ';' && depth === 0) {
      const part = line.slice(start, i).trim()
      if (part) parts.push(part)
      start = i + 1
    }
  }
  const tail = line.slice(start).trim()
  if (tail) parts.push(tail)
  return parts
}

function capitalizeFirst(text: string): string {
  if (!text) return text
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function splitDevlogItems(content: string): string[] {
  return content
    .split('\n')
    .flatMap((line) => splitBySemicolon(line))
    .map((item) => capitalizeFirst(item.trim()))
    .filter(Boolean)
}

const LONG_PAREN_RE = /\(([^()]{35,})\)/g

export function hasLongDetail(line: string): boolean {
  LONG_PAREN_RE.lastIndex = 0
  return LONG_PAREN_RE.test(line)
}

export function collapseLongDetails(line: string): string {
  return line.replace(LONG_PAREN_RE, '').replace(/\s{2,}/g, ' ').trim()
}

const CODE_TOKEN_RE = /(`[^`]+`|\b[\w.-]+\.(?:md|ts|tsx|js|jsx|vue|rs|json|toml|css|html|yml|yaml)\b|\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b)/g

export function tokenizeDevlogLine(line: string): DevlogSegment[] {
  const segments: DevlogSegment[] = []
  let lastIndex = 0
  for (const match of line.matchAll(CODE_TOKEN_RE)) {
    const idx = match.index ?? 0
    if (idx > lastIndex) {
      segments.push({ text: line.slice(lastIndex, idx), isCode: false })
    }
    const raw = match[0]
    const text = raw.startsWith('`') && raw.endsWith('`') ? raw.slice(1, -1) : raw
    segments.push({ text, isCode: true })
    lastIndex = idx + raw.length
  }
  if (lastIndex < line.length) {
    segments.push({ text: line.slice(lastIndex), isCode: false })
  }
  return segments
}

export function getTodayString(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getTimeString(): string {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

function buildDevlogPromptEn(date: string, time: string, branch: string): string {
  return [
    `Log a summary of this coding session to \`devlog/${date}.md\`.`,
    `1. Create \`devlog/\` if missing. If \`devlog/${date}.md\` does not exist, create it with \`# Devlog — ${date}\`; otherwise append at the bottom without removing previous entries.`,
    `2. Gather verified facts from this conversation, \`git status\` / \`git diff\` (if Git is used), and \`CHANGELOG.md\` (if present). Do not invent changes.`,
    `3. For \`Selesai\`, write 2–5 concise outcome-focused bullet points (one item per line; avoid long parenthetical file lists or semicolon-separated paragraphs).`,
    `4. For \`Langkah berikutnya\`, pick one concrete open \`- [ ]\` item from \`ROADMAP.md\` / \`TODO.md\` / \`BUG.md\` if present, or an unverified/uncommitted follow-up from this session. Omit the line if everything is complete.`,
    `5. Use local time (${time}) and follow this exact format:`,
    ``,
    `### Sesi ${time} (Branch: \`${branch}\`)`,
    `- **Selesai:**`,
    `  - <concise point 1>`,
    `  - <concise point 2>`,
    `- **Langkah berikutnya:** <concrete next target, omit if none>`,
  ].join('\n')
}

function buildDevlogPromptId(date: string, time: string, branch: string): string {
  return [
    `Catat ringkasan sesi koding ini ke file \`devlog/${date}.md\`.`,
    `1. Buat folder \`devlog/\` jika belum ada. Jika \`devlog/${date}.md\` belum ada, buat dengan judul \`# Devlog — ${date}\`; jika sudah ada, tambahkan di paling bawah tanpa menghapus sesi sebelumnya.`,
    `2. Ambil fakta perubahan dari percakapan ini, \`git status\` / \`git diff\` (jika proyek memakai Git), dan \`CHANGELOG.md\` (jika ada). Jangan mengarang perubahan.`,
    `3. Untuk \`Selesai\`, tulis 2–5 poin singkat berbasis hasil (satu poin per baris; hindari daftar nama file panjang dalam kurung atau paragraf dipisah titik koma).`,
    `4. Untuk \`Langkah berikutnya\`, ambil 1 target \`- [ ]\` yang relevan dari \`ROADMAP.md\` / \`TODO.md\` / \`BUG.md\` jika ada, atau tindak lanjut nyata yang belum diuji/di-commit. Lewati baris ini jika sesi sudah tuntas.`,
    `5. Gunakan jam lokal (${time}) dan ikuti format persis berikut:`,
    ``,
    `### Sesi ${time} (Branch: \`${branch}\`)`,
    `- **Selesai:**`,
    `  - <poin singkat 1>`,
    `  - <poin singkat 2>`,
    `- **Langkah berikutnya:** <target konkret berikutnya, hapus baris ini jika tidak ada>`,
  ].join('\n')
}

export function buildDevlogAgentPrompt(branch: string): string {
  const date = getTodayString()
  const time = getTimeString()
  const activeBranch = branch || 'main'
  return currentLocale.value === 'en'
    ? buildDevlogPromptEn(date, time, activeBranch)
    : buildDevlogPromptId(date, time, activeBranch)
}

export function buildDevlogContextPrompt(file: DevlogFile): string {
  const sessions = file.sessions.slice(0, 3)
  const entries = sessions.map((s) => {
    const branchPart = s.branch ? ` (Branch: \`${s.branch}\`)` : ''
    const lines = [`### ${file.name} (${s.time})${branchPart}`]
    if (s.completed) lines.push(`- **Completed:** ${s.completed.replace(/\n/g, '; ')}`)
    if (s.next) lines.push(`- **Next steps:** ${s.next.replace(/\n/g, '; ')}`)
    return lines.join('\n')
  }).join('\n\n')

  if (currentLocale.value === 'en') {
    return [
      `Here is the context from my recent coding session(s) in \`${file.path}\`. Please review what was completed and help continue with the next steps:`,
      ``,
      entries,
    ].join('\n')
  }

  return [
    `Berikut konteks dari sesi koding terakhir saya di \`${file.path}\`. Tolong pahami apa yang sudah selesai dan bantu lanjutkan langkah berikutnya:`,
    ``,
    entries,
  ].join('\n')
}

export function parseDevlogContent(content: string): DevlogSession[] {
  const sessions: DevlogSession[] = []
  let current: DevlogSession | null = null
  let activeField: 'completed' | 'next' | null = null

  for (const line of content.split('\n')) {
    const trimmed = line.trim()
    const headerMatch = trimmed.match(/^### Sesi ([^ ]+)(?: \(Branch: `([^`]+)`\))?/)
    if (headerMatch) {
      if (current && (current.completed || current.next)) sessions.push(current)
      current = { time: headerMatch[1], branch: headerMatch[2] || '', completed: '', next: '' }
      activeField = null
      continue
    }
    if (!current) continue
    if (trimmed.startsWith('- **Selesai:**')) {
      activeField = 'completed'
      const text = cleanLine(trimmed.slice('- **Selesai:**'.length))
      if (text) current.completed = text
    } else if (trimmed.startsWith('- **Langkah berikutnya:**')) {
      activeField = 'next'
      const text = cleanLine(trimmed.slice('- **Langkah berikutnya:**'.length))
      if (text) current.next = text
    } else if (activeField && trimmed && !trimmed.startsWith('#')) {
      const cleaned = cleanLine(trimmed)
      if (cleaned) current[activeField] = current[activeField] ? `${current[activeField]}\n${cleaned}` : cleaned
    }
  }
  if (current && (current.completed || current.next)) sessions.push(current)
  return sessions.reverse()
}

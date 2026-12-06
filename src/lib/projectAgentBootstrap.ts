import { ipc } from '@/lib/ipc'
import { currentLocale } from '@/lib/i18n'

const AGENT_RULE_PATHS = [
  'AGENTS.md',
  'GEMINI.md',
  'CLAUDE.md',
  '.cursorrules',
  '.github/copilot-instructions.md',
]

const CORE_DOC_CANDIDATES = [
  'README.md',
  'DESIGN.md',
  'ROADMAP.md',
  'ARCHITECTURE.md',
  'SCHEMA.md',
  'TECH_STACK.md',
  'FRONTEND.md',
  'BACKEND.md',
  'CHANGELOG.md',
]

export interface ProjectBootstrapStatus {
  hasAgentRules: boolean
  existingDocs: string[]
}

async function fileExists(path: string): Promise<boolean> {
  try {
    await ipc.noteRead(path)
    return true
  } catch {
    return false
  }
}

export async function inspectProjectBootstrap(): Promise<ProjectBootstrapStatus> {
  const [ruleChecks, docChecks] = await Promise.all([
    Promise.all(AGENT_RULE_PATHS.map((p) => fileExists(p))),
    Promise.all(CORE_DOC_CANDIDATES.map(async (p) => ((await fileExists(p)) ? p : null))),
  ])

  return {
    hasAgentRules: ruleChecks.some(Boolean),
    existingDocs: docChecks.filter((p): p is string => p !== null),
  }
}

export function buildAgentBootstrapPrompt(params: {
  projectName: string
  stacks: string[]
  existingDocs: string[]
}): string {
  const stackLine = params.stacks.length > 0 ? params.stacks.join(', ') : 'Belum terdeteksi (folder baru)'
  const docsLine = params.existingDocs.length > 0 ? params.existingDocs.join(', ') : 'Belum ada'

  if (currentLocale.value === 'en') {
    const stackEn = params.stacks.length > 0 ? params.stacks.join(', ') : 'None detected yet (new folder)'
    const docsEn = params.existingDocs.length > 0 ? params.existingDocs.join(', ') : 'None yet'
    return [
      `Help me bootstrap project documentation and AI agent rules for "${params.projectName}".`,
      `Detected stack: ${stackEn}`,
      `Existing docs: ${docsEn}`,
      '',
      'Follow this step-by-step workflow strictly:',
      '1. Scan the project folder first (manifests, source code, and existing Markdown files) so you do not ask about things already visible in the repo.',
      '2. Ask which AI coding agent(s) I use (e.g. Gemini/Antigravity, Claude Code, Codex, Cursor, Copilot, or others) so we choose the right rule filename (GEMINI.md, CLAUDE.md, AGENTS.md, .cursorrules, etc.).',
      '3. Interview me in stages (MAX 2–3 short questions per turn, wait for my reply before continuing): what I am building, target users, core features, preferred tech stack, and whether a database/API is needed.',
      '4. Report which docs already exist (README, DESIGN.md, ROADMAP.md, ARCHITECTURE.md, DB schema, tech stack, etc.) and recommend only the next docs that genuinely fit this project.',
      '5. Do NOT create or edit any file until I approve your proposed document plan.',
    ].join('\n')
  }

  return [
    `Bantu saya menyiapkan aturan AI Agent dan dokumentasi inti untuk proyek "${params.projectName}".`,
    `Tech stack terdeteksi: ${stackLine}`,
    `Dokumen yang sudah ada: ${docsLine}`,
    '',
    'Ikuti alur kerja bertahap ini secara ketat:',
    '1. Scan isi folder proyek terlebih dahulu (manifest, kode sumber, dan file Markdown yang sudah ada) agar tidak menanyakan hal yang sudah jelas ada di repo.',
    '2. Tanyakan AI Agent apa yang saya gunakan (Gemini/Antigravity, Claude Code, Codex, Cursor, Copilot, atau agent lainnya) agar nama file aturan yang dibuat sesuai (GEMINI.md, CLAUDE.md, AGENTS.md, .cursorrules, dll.).',
    '3. Ajak saya berdiskusi bertahap (MAKSIMAL 2–3 pertanyaan singkat per giliran, tunggu jawaban saya sebelum lanjut): jelaskan detail proyek yang ingin dibuat, target pengguna, fitur inti, tech stack pilihan, serta apakah butuh database/API.',
    '4. Laporkan dokumen yang sudah ada (README, DESIGN.md, ROADMAP.md, ARCHITECTURE.md, skema DB, tech stack, dll.) lalu sarankan hanya dokumen lanjutan yang benar-benar relevan untuk proyek ini.',
    '5. JANGAN membuat atau mengedit file apa pun sebelum saya menyetujui rencana daftar file yang kamu usulkan.',
  ].join('\n')
}

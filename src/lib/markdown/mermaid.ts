import DOMPurify from 'dompurify'

let mermaidCounter = 0
let lastStyleKey: string | null = null
const svgCache = new Map<string, string>()

function getThemeKey(): { isLight: boolean; key: string } {
  if (typeof document === 'undefined') return { isLight: false, key: 'dark:onedark' }
  const root = document.documentElement
  const theme = root.getAttribute('data-theme') || 'dark'
  const scheme = root.getAttribute('data-scheme') || 'onedark'
  return { isLight: theme === 'light', key: `${theme}:${scheme}` }
}

function cssVar(name: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}

function getThemeVariables(isLight: boolean) {
  const bgApp = cssVar('--bg-app', isLight ? '#f4f5f7' : '#2e3440')
  const bgPanel = cssVar('--bg-panel', isLight ? '#fafbfc' : '#272b35')
  const bgCode = cssVar('--bg-code', isLight ? '#edf0f4' : '#3b4252')
  const line = cssVar('--line', isLight ? '#dce1e9' : '#4c566a')
  const lineStrong = cssVar('--line-strong', isLight ? '#c4ccd8' : '#4c566a')
  const fg = cssVar('--fg', isLight ? '#2c323b' : '#d8dee9')
  const fgMuted = cssVar('--fg-muted', isLight ? '#5a6270' : '#9aa2b2')
  const accent = cssVar('--accent', isLight ? '#5b52b6' : '#88c0d0')
  const blue = cssVar('--icon-blue', '#61afef')
  const green = cssVar('--icon-green', '#98c379')
  const purple = cssVar('--icon-purple', '#c678dd')
  const orange = cssVar('--icon-orange', '#d19a66')
  const teal = cssVar('--icon-teal', '#56b6c2')
  const yellow = cssVar('--icon-yellow', '#e5c07b')
  const pink = cssVar('--icon-pink', '#d97ca9')
  const red = cssVar('--icon-red', '#e06c75')

  return {
    darkMode: !isLight,
    background: 'transparent',
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: '13px',
    textColor: fg,
    titleColor: fg,
    primaryColor: bgPanel,
    primaryTextColor: fg,
    primaryBorderColor: lineStrong,
    lineColor: fgMuted,
    secondaryColor: bgCode,
    tertiaryColor: bgApp,
    edgeLabelBackground: bgApp,
    noteBkgColor: bgPanel,
    noteTextColor: fg,
    noteBorderColor: lineStrong,
    // Gantt
    sectionBkgColor: bgPanel,
    altSectionBkgColor: bgCode,
    sectionBkgColor2: bgPanel,
    gridColor: line,
    todayLineColor: accent,
    taskBkgColor: accent,
    taskBorderColor: accent,
    activeTaskBkgColor: blue,
    activeTaskBorderColor: blue,
    doneTaskBkgColor: green,
    doneTaskBorderColor: green,
    critBkgColor: red,
    critBorderColor: red,
    taskTextColor: bgApp,
    taskTextLightColor: bgApp,
    activeTextColor: bgApp,
    doneTextColor: bgApp,
    critTextColor: bgApp,
    taskTextOutsideColor: fg,
    taskTextDarkColor: fg,
    // Git Graph
    git0: accent,
    git1: green,
    git2: purple,
    git3: orange,
    git4: blue,
    git5: pink,
    git6: teal,
    git7: yellow,
    gitBranchLabel0: bgApp,
    gitBranchLabel1: bgApp,
    gitBranchLabel2: bgApp,
    gitBranchLabel3: bgApp,
    gitBranchLabel4: bgApp,
    gitBranchLabel5: bgApp,
    gitBranchLabel6: bgApp,
    gitBranchLabel7: bgApp,
    commitLabelColor: fg,
    commitLabelBackground: bgPanel,
    tagLabelColor: fg,
    tagLabelBackground: bgCode,
    tagLabelBorder: lineStrong,
    // Mindmap & Timeline
    cScale0: bgPanel,
    cScale1: blue,
    cScale2: green,
    cScale3: purple,
    cScale4: orange,
    cScale5: teal,
    cScale6: yellow,
    cScale7: pink,
    cScaleLabel0: fg,
    cScaleLabel1: bgApp,
    cScaleLabel2: bgApp,
    cScaleLabel3: bgApp,
    cScaleLabel4: bgApp,
    cScaleLabel5: bgApp,
    cScaleLabel6: bgApp,
    cScaleLabel7: bgApp,
    // Pie Chart
    pie1: accent,
    pie2: green,
    pie3: purple,
    pie4: orange,
    pie5: blue,
    pie6: pink,
    pie7: teal,
    pie8: yellow,
    pieTitleTextColor: fg,
    pieSectionTextColor: bgApp,
    pieLegendTextColor: fg,
    pieStrokeColor: bgApp,
    pieOuterStrokeColor: line,
    pieStrokeWidth: '1.5px',
  }
}

export async function renderMermaidSvg(code: string): Promise<string> {
  const { isLight, key } = getThemeKey()
  const cacheKey = `${key}\0${code}`
  const cached = svgCache.get(cacheKey)
  if (cached) return cached

  const { default: mermaid } = await import('mermaid')
  if (lastStyleKey !== key) {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: 'base',
      themeVariables: getThemeVariables(isLight),
      htmlLabels: false,
      flowchart: { htmlLabels: false, curve: 'basis' },
      er: { useMaxWidth: false },
      gantt: { useMaxWidth: false, leftPadding: 130 },
      themeCSS: `
        .taskText, .doneText0, .doneText1, .doneText2, .doneText3,
        .activeText0, .activeText1, .activeText2, .activeText3,
        .critText0, .critText1, .critText2, .critText3,
        .branch-label text, text.slice {
          fill: var(--bg-app) !important;
          font-weight: 600 !important;
        }
        .taskTextOutsideRight, .taskTextOutsideLeft,
        .titleText, .sectionTitle, .pieTitleText, .legend text, .commit-label {
          fill: var(--fg) !important;
        }
        .grid .tick text {
          fill: var(--fg-muted) !important;
        }
      `,
    })
    lastStyleKey = key
  }

  const id = `kensidian-mermaid-${++mermaidCounter}`
  const { svg } = await mermaid.render(id, code)
  const clean = DOMPurify.sanitize(svg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    ADD_TAGS: ['style', 'foreignObject'],
  })

  if (svgCache.size > 50) svgCache.clear()
  svgCache.set(cacheKey, clean)
  return clean
}

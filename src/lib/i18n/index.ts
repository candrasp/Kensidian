import { ref } from 'vue'
import { PARAM_KEYS, type DynamicMessages, type Locale, type Messages } from './types'

export type { Locale, Messages } from './types'

type LocaleDict = Record<string, string>

const modules = import.meta.glob<LocaleDict>('./locales/*.json', {
  eager: true,
  import: 'default',
})

const locales: Record<string, LocaleDict> = {}
for (const [path, dict] of Object.entries(modules)) {
  const code = path.replace('./locales/', '').replace('.json', '')
  locales[code] = dict
}

const NUMBER_LOCALES: Record<string, string> = {
  id: 'id-ID',
  en: 'en-US',
}

export const currentLocale = ref<Locale>('en')

export function setLocale(locale: Locale) {
  currentLocale.value = locale
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale
  }
}

function createNumberFormatter(locale: string): Intl.NumberFormat {
  try {
    return new Intl.NumberFormat(NUMBER_LOCALES[locale] ?? locale)
  } catch {
    return new Intl.NumberFormat('en-US')
  }
}

function formatTemplate(
  template: string,
  keys: readonly string[],
  args: readonly (string | number)[],
  locale: string,
): string {
  const fmt = createNumberFormatter(locale)
  return keys.reduce((acc, key, idx) => {
    const raw = args[idx]
    const value = typeof raw === 'number' ? fmt.format(raw) : String(raw ?? '')
    return acc.split(`{${key}}`).join(value)
  }, template)
}

function isDynamicKey(key: string): key is keyof DynamicMessages {
  return key in PARAM_KEYS
}

export const t: Messages = new Proxy({} as Messages, {
  get(_target, prop: string) {
    const locale = currentLocale.value
    const template = locales[locale]?.[prop] || locales.en?.[prop] || prop
    if (isDynamicKey(prop)) {
      const keys = PARAM_KEYS[prop]
      return (...args: (string | number)[]) => formatTemplate(template, keys, args, locale)
    }
    return template
  },
})

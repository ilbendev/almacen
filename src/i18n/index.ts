import { useSyncExternalStore } from 'react'
import { ar } from './ar'
import { de } from './de'
import { en } from './en'
import { es, type MessageKey, type Messages } from './es'
import { fr } from './fr'
import { it } from './it'

export type { MessageKey }
export const LANGUAGES = ['es', 'en', 'fr', 'ar', 'it', 'de'] as const
export type Language = (typeof LANGUAGES)[number]
export type LanguagePreference = 'auto' | Language

/** Cada idioma escrito en sí mismo, para que cada persona encuentre el suyo. */
export const LANGUAGE_NAMES: Record<Language, string> = {
  es: 'Español',
  en: 'English',
  fr: 'Français',
  ar: 'العربية',
  it: 'Italiano',
  de: 'Deutsch',
}

const MESSAGES: Record<Language, Messages> = { es, en, fr, ar, it, de }
const KEY = 'almacen-language'

const isLanguage = (v: unknown): v is Language => (LANGUAGES as readonly unknown[]).includes(v)

/** El primer idioma del móvil que tengamos; si no hay ninguno, inglés. */
export function detectLanguage(preferred: readonly string[] = navigator.languages): Language {
  for (const tag of preferred) {
    const base = tag.toLowerCase().split('-')[0]
    if (isLanguage(base)) return base
  }
  return 'en'
}

export function getPreference(): LanguagePreference {
  try {
    const v = localStorage.getItem(KEY)
    return isLanguage(v) ? v : 'auto'
  } catch {
    return 'auto'
  }
}

let current: Language | null = null

export function getLanguage(): Language {
  if (current) return current
  const preference = getPreference()
  current = preference === 'auto' ? detectLanguage() : preference
  return current
}

/** El árabe usa cifras occidentales para que coincidan con las del resto de la app. */
export const intlLocale = (): string => {
  const language = getLanguage()
  return language === 'ar' ? 'ar-u-nu-latn' : language
}

const listeners = new Set<() => void>()

/** Ajusta el idioma y la dirección del documento (el árabe va de derecha a izquierda). */
export function applyLanguage(): void {
  const language = getLanguage()
  document.documentElement.lang = language
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
  document.title = MESSAGES[language]['app.name']
}

export function setPreference(preference: LanguagePreference): void {
  try {
    if (preference === 'auto') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, preference)
  } catch {
    // sin almacenamiento: el cambio vale solo para esta sesión
  }
  current = preference === 'auto' ? detectLanguage() : preference
  applyLanguage()
  listeners.forEach((listener) => {
    listener()
  })
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Vuelve a pintar el componente (y sus hijos) cuando cambia el idioma. */
export const useLanguage = (): Language => useSyncExternalStore(subscribe, getLanguage)

export function t(key: MessageKey, params?: Record<string, string | number>): string {
  const text = MESSAGES[getLanguage()][key]
  if (!params) return text
  return text.replace(/\{(\w+)\}/g, (match, name: string) => String(params[name] ?? match))
}

type PluralKey = 'inv.summary' | 'sheet.scanMode'

export function tn(key: PluralKey, count: number, params?: Record<string, string | number>) {
  const form = new Intl.PluralRules(intlLocale()).select(count) === 'one' ? 'one' : 'other'
  return t(`${key}.${form}`, { n: count, ...params })
}

/** Las unidades se guardan en español en los datos; aquí solo cambia cómo se muestran. */
export function unitLabel(unit: string): string {
  const key = `unit.${unit}`
  return key in es ? t(key as MessageKey) : unit
}

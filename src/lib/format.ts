import { isToday, isYesterday } from 'date-fns'
import { intlLocale, t } from '../i18n'

export function formatQty(n: number): string {
  return (Math.round(n * 100) / 100).toLocaleString(intlLocale())
}

/** Pasa a minúsculas y quita acentos, para buscar sin distinguir ni mayúsculas ni tildes. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
}

export function parseNumber(value: string): number {
  const n = Number(value.replace(',', '.'))
  return Number.isFinite(n) ? n : 0
}

export function dayLabel(ts: number): string {
  if (isToday(ts)) return t('date.today')
  if (isYesterday(ts)) return t('date.yesterday')
  return new Date(ts).toLocaleDateString(intlLocale(), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

export function timeLabel(ts: number): string {
  return new Date(ts).toLocaleTimeString(intlLocale(), { hour: '2-digit', minute: '2-digit' })
}

export function initials(name: string): string {
  return (name.trim().slice(0, 2) || '?').toUpperCase()
}

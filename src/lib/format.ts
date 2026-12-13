import { format, isToday, isYesterday } from 'date-fns'
import { es } from 'date-fns/locale'

export function formatQty(n: number): string {
  return (Math.round(n * 100) / 100).toLocaleString('es-ES')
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
  if (isToday(ts)) return 'Hoy'
  if (isYesterday(ts)) return 'Ayer'
  return format(ts, "EEEE d 'de' MMMM", { locale: es })
}

export function timeLabel(ts: number): string {
  return format(ts, 'HH:mm', { locale: es })
}

export function initials(name: string): string {
  return (name.trim().slice(0, 2) || '?').toUpperCase()
}

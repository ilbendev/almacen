import {
  t,
  getPreference,
  setPreference,
  useLanguage,
  LANGUAGES,
  LANGUAGE_NAMES,
  type LanguagePreference,
} from '../../i18n'
import { useEffect, useRef, useState } from 'react'
import { CloseIcon } from '../../components/icons'
import { BackupPanel } from '../backup/BackupPanel'
import { CategoriesManager } from '../categories/CategoriesManager'
import { getTheme, setTheme, type Theme } from './theme'

const THEMES: Theme[] = ['system', 'light', 'dark']

/**
 * Panel de ajustes que sube desde abajo. No es un diálogo modal a propósito: así los avisos
 * (`Toast`) y las confirmaciones quedan por encima de él.
 */
export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const [theme, setThemeState] = useState<Theme>(getTheme)
  const close = useRef<HTMLButtonElement>(null)
  const language = useLanguage()
  const [preference, setChosen] = useState<LanguagePreference>(getPreference)

  useEffect(() => {
    close.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      // Con una confirmación abierta, Escape es para ella.
      if (e.key === 'Escape' && !document.querySelector('dialog:modal')) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-end">
      <button
        type="button"
        aria-label={t('settings.closeOutside')}
        tabIndex={-1}
        onClick={onClose}
        className="flex-1 cursor-default border-0 bg-black/50"
      />
      <dialog
        open
        aria-label={t('settings.title')}
        className="static m-0 mx-auto max-h-[85dvh] w-full max-w-[640px] overflow-y-auto rounded-t-3xl border-0 bg-surface px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+24px)] text-ink"
      >
        <div className="flex items-center justify-between">
          <h2 className="m-0 text-xl font-semibold">{t('settings.title')}</h2>
          <button
            ref={close}
            type="button"
            aria-label={t('common.close')}
            onClick={onClose}
            className="grid size-11 cursor-pointer place-items-center rounded-xl border-0 bg-transparent text-ink"
          >
            <CloseIcon />
          </button>
        </div>

        <section>
          <h3 className="m-0 mt-7 mb-2 text-lg font-semibold text-ink">{t('language.title')}</h3>
          <label htmlFor="language" className="sr-only">
            {t('language.title')}
          </label>
          <select
            id="language"
            className="field-input"
            value={preference}
            onChange={(e) => {
              const value = e.target.value as LanguagePreference
              setChosen(value)
              setPreference(value)
            }}
          >
            <option value="auto">{t('language.auto')}</option>
            {LANGUAGES.map((code) => (
              <option key={code} value={code} lang={code}>
                {LANGUAGE_NAMES[code]}
              </option>
            ))}
          </select>
          <p className="hint mt-2">
            {t('language.hint')}
            {preference === 'auto' && ` (${LANGUAGE_NAMES[language]})`}
          </p>
        </section>

        <fieldset className="m-0 mt-7 border-0 p-0">
          <legend className="m-0 mb-2 text-lg font-semibold text-ink">{t('theme.title')}</legend>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-field p-1">
            {THEMES.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={theme === value}
                onClick={() => {
                  setTheme(value)
                  setThemeState(value)
                }}
                className="min-h-11 cursor-pointer rounded-lg border-0 bg-transparent font-medium text-ink aria-pressed:bg-line-strong"
              >
                {t(`theme.${value}`)}
              </button>
            ))}
          </div>
          <p className="hint mt-2">{t('theme.hint')}</p>
        </fieldset>
        <CategoriesManager />
        <BackupPanel />
      </dialog>
    </div>
  )
}

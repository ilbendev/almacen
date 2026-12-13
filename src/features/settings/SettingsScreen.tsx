import { useState } from 'react'
import { BackupPanel } from '../backup/BackupPanel'
import { CategoriesManager } from '../categories/CategoriesManager'
import { getTheme, setTheme, type Theme } from './theme'

const OPTIONS: { value: Theme; label: string }[] = [
  { value: 'system', label: 'Sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
]

export function SettingsScreen() {
  const [theme, setThemeState] = useState<Theme>(getTheme)
  return (
    <>
      <header className="sticky top-0 z-[5] bg-bg px-4 pt-[calc(env(safe-area-inset-top)+14px)] pb-2.5">
        <h1 className="display m-0 text-[30px] leading-none tracking-wide">
          Ajustes
          <small className="mt-1 block font-sans text-xs font-medium tracking-normal text-muted normal-case">
            Categorías, copia de seguridad y tema
          </small>
        </h1>
      </header>
      <main className="flex-1 overflow-y-auto px-4 pt-1 pb-[calc(env(safe-area-inset-bottom)+96px)]">
        <fieldset className="m-0 border-0 p-0">
          <legend className="display mb-2 text-lg tracking-wide text-muted">Tema</legend>
          <div className="grid grid-cols-3 gap-2">
            {OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                aria-pressed={theme === o.value}
                onClick={() => {
                  setTheme(o.value)
                  setThemeState(o.value)
                }}
                className="btn btn-sec aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent"
              >
                {o.label}
              </button>
            ))}
          </div>
        </fieldset>
        <CategoriesManager />
        <BackupPanel />
      </main>
    </>
  )
}

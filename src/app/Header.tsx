import { t } from '../i18n'
import { GearIcon } from '../components/icons'

interface Props {
  settingsOpen: boolean
  onSettings: () => void
}

export function Header({ settingsOpen, onSettings }: Props) {
  return (
    <div className="flex items-center justify-between border-b border-line bg-surface px-4 pt-[calc(env(safe-area-inset-top)+12px)] pb-3">
      <img
        src={`${import.meta.env.BASE_URL}icon.svg`}
        alt={t('app.name')}
        width="44"
        height="44"
        className="rounded-xl"
      />
      <button
        type="button"
        aria-label={t('settings.title')}
        aria-current={settingsOpen ? 'page' : undefined}
        onClick={onSettings}
        className="grid size-11 cursor-pointer place-items-center rounded-[10px] border-0 bg-transparent text-ink aria-[current=page]:text-accent"
      >
        <GearIcon />
      </button>
    </div>
  )
}

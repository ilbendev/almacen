import { t, intlLocale } from '../../i18n'
import { useState, type SyntheticEvent } from 'react'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { useToast } from '../../components/Toast'
import type { Category } from '../../lib/types'
import { useInventory } from '../inventory/InventoryProvider'
import { DuplicateCategoryError } from '../inventory/errors'

export function CategoriesManager() {
  const { categories, products, addCategory, renameCategory, deleteCategory } = useInventory()
  const toast = useToast()
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null)
  const [deleting, setDeleting] = useState<Category | null>(null)

  const fail = (err: unknown) => {
    toast(err instanceof DuplicateCategoryError ? err.message : t('common.saveFailed'))
  }

  async function add(e: SyntheticEvent) {
    e.preventDefault()
    if (!name.trim()) return
    try {
      await addCategory(name)
      setName('')
    } catch (err) {
      fail(err)
    }
  }

  async function rename(e: SyntheticEvent) {
    e.preventDefault()
    if (!editing?.name.trim()) return
    try {
      await renameCategory(editing.id, editing.name)
      setEditing(null)
    } catch (err) {
      fail(err)
    }
  }

  const inUse = (id: string) => products.filter((p) => p.categoryId === id).length

  return (
    <section aria-labelledby="cat-title">
      <h2 id="cat-title" className="m-0 mt-7 mb-2 text-lg font-semibold text-ink">
        {t('inv.categories')}
      </h2>
      <form onSubmit={(e) => void add(e)} className="mb-2 grid grid-cols-[1fr_auto] gap-2">
        <label htmlFor="new-category" className="label col-span-2 mb-0">
          {t('cat.new')}
        </label>
        <input
          id="new-category"
          className="field-input"
          placeholder={t('form.categoryPlaceholder')}
          autoComplete="off"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
          }}
        />
        <button type="submit" className="btn">
          {t('common.add')}
        </button>
      </form>
      {categories.length === 0 ? (
        <p className="hint">{t('cat.empty')}</p>
      ) : (
        <ul className="m-0 list-none rounded-xl border border-line bg-surface px-3 py-1">
          {[...categories]
            .sort((a, b) => a.name.localeCompare(b.name, intlLocale()))
            .map((c) => (
              <li key={c.id} className="border-b border-line py-2 last:border-b-0">
                {editing?.id === c.id ? (
                  <form
                    onSubmit={(e) => void rename(e)}
                    className="grid grid-cols-[1fr_auto_auto] gap-2"
                  >
                    <label htmlFor={`rename-${c.id}`} className="sr-only">
                      {t('cat.name')}
                    </label>
                    <input
                      id={`rename-${c.id}`}
                      className="field-input"
                      value={editing.name}
                      onChange={(e) => {
                        setEditing({ id: c.id, name: e.target.value })
                      }}
                    />
                    <button type="submit" className="btn">
                      {t('common.save')}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sec"
                      onClick={() => {
                        setEditing(null)
                      }}
                    >
                      {t('common.cancel')}
                    </button>
                  </form>
                ) : (
                  <div className="grid grid-cols-[1fr_auto_auto] items-center gap-2">
                    <span className="[overflow-wrap:anywhere]">
                      {c.name} <span className="text-xs text-muted">({inUse(c.id)})</span>
                    </span>
                    <button
                      type="button"
                      className="btn btn-sec"
                      aria-label={t('cat.renameLabel', { name: c.name })}
                      onClick={() => {
                        setEditing({ id: c.id, name: c.name })
                      }}
                    >
                      {t('cat.rename')}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      aria-label={t('cat.deleteLabel', { name: c.name })}
                      onClick={() => {
                        setDeleting(c)
                      }}
                    >
                      {t('common.delete')}
                    </button>
                  </div>
                )}
              </li>
            ))}
        </ul>
      )}
      <p className="hint mt-3">{t('cat.deleteHint')}</p>
      <ConfirmDialog
        open={deleting !== null}
        title={t('cat.deleteTitle')}
        text={t('cat.deleteText', { name: deleting?.name ?? '' })}
        confirmLabel={t('common.delete')}
        onCancel={() => {
          setDeleting(null)
        }}
        onConfirm={() => {
          const target = deleting
          setDeleting(null)
          if (target) void deleteCategory(target.id)
        }}
      />
    </section>
  )
}

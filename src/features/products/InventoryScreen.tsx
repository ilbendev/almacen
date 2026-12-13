import { t, tn, intlLocale } from '../../i18n'
import { useDeferredValue, useMemo, useState } from 'react'
import { SearchIcon } from '../../components/icons'
import { formatQty } from '../../lib/format'
import { matchesQuery, stockStatus } from '../../lib/stock'
import type { StockStatus } from '../../lib/types'
import { useInventory } from '../inventory/InventoryProvider'
import { ProductRow } from './ProductRow'

interface Props {
  onOpen: (id: string) => void
  onNew: () => void
}

export function InventoryScreen({ onOpen, onNew }: Props) {
  const { products, categories, status, quantityOf } = useInventory()
  const [query, setQuery] = useState('')
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [filter, setFilter] = useState<StockStatus | null>(null)
  const deferred = useDeferredValue(query)

  const categoryName = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories])
  const activeCategory = categoryId && categoryName.has(categoryId) ? categoryId : null

  const counts = useMemo(() => {
    let low = 0
    let out = 0
    let units = 0
    for (const p of products) {
      const q = quantityOf(p)
      units += q
      const s = stockStatus(q, p.minStock)
      if (s === 'low') low++
      if (s === 'out') out++
    }
    return { low, out, units }
  }, [products, quantityOf])

  const visible = useMemo(
    () =>
      products
        .filter(
          (p) =>
            (!activeCategory || p.categoryId === activeCategory) &&
            (!filter || stockStatus(quantityOf(p), p.minStock) === filter) &&
            matchesQuery(p, (p.categoryId && categoryName.get(p.categoryId)) || '', deferred),
        )
        .sort((a, b) => a.name.localeCompare(b.name, intlLocale())),
    [products, activeCategory, filter, deferred, categoryName, quantityOf],
  )

  const tile = (key: StockStatus | null, label: string, value: number, color = '') => (
    <button
      type="button"
      aria-pressed={filter === key}
      onClick={() => {
        setFilter(key)
      }}
      className="cursor-pointer rounded-xl border border-line bg-surface px-2.5 py-2 text-left aria-pressed:border-accent aria-pressed:shadow-[inset_0_0_0_1px_var(--accent)]"
    >
      <b className={`display block text-[26px] leading-none tabular-nums ${color}`}>{value}</b>
      <span className="text-xs text-muted">{label}</span>
    </button>
  )

  return (
    <>
      <h1 className="sr-only">{t('app.name')}</h1>
      {products.length > 0 && (
        <header className="bg-bg px-4 pb-2.5">
          <p className="m-0 pt-3 text-xs font-medium text-muted">
            {tn('inv.summary', products.length, { units: formatQty(counts.units) })}
          </p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {tile(null, t('inv.products'), products.length)}
            {tile('low', t('inv.low'), counts.low, 'text-low')}
            {tile('out', t('inv.out'), counts.out, 'text-out')}
          </div>
          <div className="relative mt-2.5">
            <span className="pointer-events-none absolute top-1/2 start-3 -translate-y-1/2 text-muted">
              <SearchIcon />
            </span>
            <label htmlFor="search" className="sr-only">
              {t('inv.search')}
            </label>
            <input
              id="search"
              type="search"
              className="field-input min-h-11 ps-[38px]"
              placeholder={t('inv.searchHint')}
              autoComplete="off"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
              }}
            />
          </div>
          {categories.length > 0 && (
            <div
              className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pt-2.5 pb-0.5 [scrollbar-width:none]"
              role="group"
              aria-label={t('inv.categories')}
            >
              {[{ id: null, name: t('inv.all') }, ...categories].map((c) => (
                <button
                  key={c.id ?? 'all'}
                  type="button"
                  aria-pressed={activeCategory === c.id}
                  onClick={() => {
                    setCategoryId(c.id)
                  }}
                  className="min-h-9 flex-none cursor-pointer rounded-full border border-line bg-surface px-3 text-[13px] font-medium aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-bg"
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}
        </header>
      )}
      <main className="flex-1 overflow-y-auto px-4 pt-1 pb-[calc(env(safe-area-inset-bottom)+160px)]">
        {status === 'error' && (
          <p className="mb-2.5 rounded-[10px] bg-out-soft px-3 py-2.5 text-[13.5px] text-out">
            {t('inv.loadError')}
          </p>
        )}
        {status === 'ready' && products.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-dashed border-line-strong px-5 py-14 text-center text-muted">
            <h2 className="m-0 mb-1.5 text-lg font-semibold text-ink">{t('inv.emptyTitle')}</h2>
            <p className="mx-auto mb-5 max-w-[34ch]">{t('inv.emptyText')}</p>
            <button type="button" className="btn" onClick={onNew}>
              {t('inv.addProduct')}
            </button>
          </div>
        ) : visible.length === 0 && status === 'ready' ? (
          <p className="px-4 py-10 text-center text-muted">{t('inv.noMatch')}</p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {visible.map((p) => (
              <li key={p.id}>
                <ProductRow
                  product={p}
                  quantity={quantityOf(p)}
                  subtitle={[p.categoryId && categoryName.get(p.categoryId), p.location]
                    .filter(Boolean)
                    .join(' · ')}
                  onOpen={() => {
                    onOpen(p.id)
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  )
}

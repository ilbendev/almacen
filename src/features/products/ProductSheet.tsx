import { useState, type ReactNode } from 'react'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { EditIcon, ScanIcon } from '../../components/icons'
import { Sheet } from '../../components/Sheet'
import { StatusPill } from '../../components/StatusPill'
import { useToast } from '../../components/Toast'
import { formatQty, parseNumber } from '../../lib/format'
import { stockStatus } from '../../lib/stock'
import { MovementList } from '../movements/MovementList'
import { useInventory } from '../inventory/InventoryProvider'
import { ProductPhoto } from '../photos/ProductPhoto'

interface Props {
  productId: string
  onBack: () => void
  onEdit: () => void
  scanMode: { count: number; onNext: () => void; onEnd: () => void } | null
}

export function ProductSheet({ productId, onBack, onEdit, scanMode }: Props) {
  const { products, movements, categories, quantityOf, bump, moveBy } = useInventory()
  const toast = useToast()
  const [custom, setCustom] = useState('')
  const product = products.find((p) => p.id === productId)
  if (!product) return null

  const quantity = quantityOf(product)
  const status = stockStatus(quantity, product.minStock)
  const category = categories.find((c) => c.id === product.categoryId)?.name
  const history = movements.filter((m) => m.productId === product.id).slice(0, 40)

  async function submitCustom(sign: 1 | -1) {
    if (!product) return
    const n = parseNumber(custom)
    if (!(n > 0)) {
      toast('Escribe una cantidad mayor que 0.')
      return
    }
    setCustom('')
    const real = await moveBy(product.id, n * sign)
    if (real === 0) toast('No hay stock suficiente.')
    else toast(`${real > 0 ? '+' : '−'}${formatQty(Math.abs(real))} ${product.unit} guardado`)
  }

  const fact = (label: string, value: ReactNode, wide = false) => (
    <div
      className={`rounded-[10px] border border-line bg-surface px-[11px] py-[9px] ${wide ? 'col-span-2' : ''}`}
    >
      <span className="block text-xs text-muted">{label}</span>
      <b className="font-semibold [overflow-wrap:anywhere]">{value}</b>
    </div>
  )

  return (
    <Sheet
      open
      title={product.name}
      onBack={onBack}
      action={
        <button
          type="button"
          onClick={onEdit}
          aria-label="Editar producto"
          className="grid size-11 cursor-pointer place-items-center rounded-[10px] text-ink"
        >
          <EditIcon />
        </button>
      }
      footer={
        scanMode && (
          <>
            <button type="button" className="btn min-h-[54px] text-base" onClick={scanMode.onNext}>
              <ScanIcon size={22} /> Escanear siguiente
            </button>
            <button
              type="button"
              className="btn btn-sec min-h-[54px] text-base"
              onClick={scanMode.onEnd}
            >
              Terminar
            </button>
          </>
        )
      }
    >
      {scanMode && (
        <p className="mb-3 flex items-center gap-2 rounded-[10px] bg-accent-soft px-3 py-2 text-[13.5px] font-semibold text-accent">
          <span className="size-2 rounded-full bg-accent" />
          Modo escaneo · {scanMode.count} escaneado{scanMode.count === 1 ? '' : 's'}
        </p>
      )}
      {product.photoId && <ProductPhoto product={product} variant="large" />}
      <div className="mt-3.5 rounded-xl border border-line bg-surface p-3.5">
        <div className="grid grid-cols-[72px_1fr_72px] items-center gap-2.5">
          <button
            type="button"
            aria-label="Quitar uno"
            onClick={() => {
              bump(product.id, -1)
            }}
            className="display h-[72px] cursor-pointer rounded-[14px] border-0 bg-out-soft text-[38px] leading-none text-out"
          >
            −
          </button>
          <div className="text-center" aria-live="polite">
            <b className="display block text-[54px] leading-none tabular-nums">
              {formatQty(quantity)}
            </b>
            <span className="text-[13px] text-muted">{product.unit}</span>
            <br />
            <StatusPill status={status} />
          </div>
          <button
            type="button"
            aria-label="Añadir uno"
            onClick={() => {
              bump(product.id, 1)
            }}
            className="display h-[72px] cursor-pointer rounded-[14px] border-0 bg-accent-soft text-[38px] leading-none text-accent"
          >
            +
          </button>
        </div>
        <div className="mt-3 grid grid-cols-[1fr_auto_auto] gap-2">
          <label htmlFor="custom-qty" className="sr-only">
            Otra cantidad
          </label>
          <input
            id="custom-qty"
            className="field-input min-w-0"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            placeholder="Otra cantidad"
            value={custom}
            onChange={(e) => {
              setCustom(e.target.value)
            }}
          />
          <button type="button" className="btn btn-sec" onClick={() => void submitCustom(1)}>
            Entra
          </button>
          <button type="button" className="btn btn-sec" onClick={() => void submitCustom(-1)}>
            Sale
          </button>
        </div>
      </div>
      <div className="mt-3.5 grid grid-cols-2 gap-2">
        {fact('Categoría', category ?? '—')}
        {fact('Ubicación', product.location || '—')}
        {fact(
          'Stock mínimo',
          product.minStock ? `${formatQty(product.minStock)} ${product.unit}` : 'Sin aviso',
        )}
        {fact(
          'Código de barras',
          product.barcode ? (
            <span className="rounded-md bg-bg px-1.5 py-0.5 font-mono text-sm">
              {product.barcode}
            </span>
          ) : (
            '—'
          ),
        )}
        {product.notes && fact('Notas', product.notes, true)}
      </div>
      <h3 className="display mt-[22px] mb-2 text-lg tracking-wide text-muted">Historial</h3>
      {history.length ? (
        <MovementList movements={history} showName={false} />
      ) : (
        <p className="hint">Todavía no hay movimientos de este producto.</p>
      )}
    </Sheet>
  )
}

export function DeleteProductDialog({
  open,
  name,
  onConfirm,
  onCancel,
}: {
  open: boolean
  name: string
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <ConfirmDialog
      open={open}
      title="Eliminar producto"
      text={`Se borrará "${name}" del inventario. Su historial de movimientos se conserva.`}
      confirmLabel="Eliminar"
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  )
}

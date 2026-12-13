import { useEffect, useRef, useState, type SyntheticEvent } from 'react'
import { CameraIcon, ScanIcon } from '../../components/icons'
import { Sheet } from '../../components/Sheet'
import { useToast } from '../../components/Toast'
import { formatQty, parseNumber } from '../../lib/format'
import { UNITS } from '../../lib/stock'
import type { Product } from '../../lib/types'
import { useInventory, type PhotoChange } from '../inventory/InventoryProvider'
import { DuplicateBarcodeError, DuplicateCategoryError } from '../inventory/errors'
import { usePhotoUrl } from '../photos/usePhotoUrl'
import { resizePhoto } from '../photos/resize'
import { ScannerDialog } from '../scanner/ScannerDialog'
import { DeleteProductDialog } from './ProductSheet'

interface Props {
  /** `null`: producto nuevo. */
  productId: string | null
  presetBarcode?: string
  /** Aviso cuando se llega desde un escaneo sin resultado. */
  unknownCode?: string
  onAssignInstead?: () => void
  onSkip?: () => void
  onBack: () => void
  onSaved: (product: Product) => void
  onDeleted: () => void
}

export function ProductForm(props: Props) {
  const { products, categories, quantityOf, saveProduct, addCategory, deleteProduct } =
    useInventory()
  const existing = props.productId ? products.find((p) => p.id === props.productId) : undefined
  const toast = useToast()

  const [name, setName] = useState(existing?.name ?? '')
  const [barcode, setBarcode] = useState(existing?.barcode ?? props.presetBarcode ?? '')
  const [quantity, setQuantity] = useState(existing ? String(quantityOf(existing)) : '')
  const [unit, setUnit] = useState(existing?.unit ?? 'unidades')
  const [minStock, setMinStock] = useState(existing?.minStock ? String(existing.minStock) : '')
  const [categoryId, setCategoryId] = useState(existing?.categoryId ?? '')
  const [newCategory, setNewCategory] = useState('')
  const [location, setLocation] = useState(existing?.location ?? '')
  const [notes, setNotes] = useState(existing?.notes ?? '')
  const [photo, setPhoto] = useState<PhotoChange>(undefined)
  const [newPhotoUrl, setNewPhotoUrl] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [nameError, setNameError] = useState(false)
  const savedPhotoUrl = usePhotoUrl(existing?.photoId ?? null)

  // La URL de la foto nueva se libera al cambiarla y al cerrar el formulario.
  const urlRef = useRef<string | null>(null)
  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    },
    [],
  )
  function choosePhoto(next: Blob | null) {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    urlRef.current = next ? URL.createObjectURL(next) : null
    setNewPhotoUrl(urlRef.current)
    setPhoto(next)
  }

  const shownPhoto = photo === null ? null : photo instanceof Blob ? newPhotoUrl : savedPhotoUrl
  const units = [...new Set([...UNITS, unit])]

  async function onPhotoFile(file: File | undefined) {
    if (!file) return
    try {
      choosePhoto(await resizePhoto(file))
    } catch {
      toast('No se pudo abrir la foto.')
    }
  }

  async function submit(e: SyntheticEvent) {
    e.preventDefault()
    if (!name.trim()) {
      setNameError(true)
      document.getElementById('f-name')?.focus()
      toast('Ponle un nombre al producto.')
      return
    }
    setSaving(true)
    try {
      let catId: string | null = categoryId || null
      if (newCategory.trim()) {
        const found = categories.find(
          (c) => c.name.localeCompare(newCategory.trim(), 'es', { sensitivity: 'base' }) === 0,
        )
        catId = found ? found.id : (await addCategory(newCategory)).id
      }
      const saved = await saveProduct(
        props.productId,
        {
          name,
          barcode,
          categoryId: catId,
          unit,
          quantity: Math.max(0, parseNumber(quantity)),
          minStock: Math.max(0, parseNumber(minStock)),
          location: location.trim(),
          notes: notes.trim(),
        },
        photo,
      )
      toast(existing ? 'Cambios guardados' : 'Producto añadido')
      props.onSaved(saved)
    } catch (err) {
      setSaving(false)
      if (err instanceof DuplicateBarcodeError || err instanceof DuplicateCategoryError)
        toast(err.message)
      else toast('No se pudo guardar. Inténtalo de nuevo.')
    }
  }

  return (
    <Sheet open title={existing ? 'Editar producto' : 'Nuevo producto'} onBack={props.onBack}>
      {props.unknownCode && !existing && (
        <p className="mb-3 rounded-[10px] bg-low-soft px-3 py-2.5 text-[13.5px] text-low">
          No hay ningún producto con el código{' '}
          <span className="font-mono">{props.unknownCode}</span>. Créalo aquí o{' '}
          <button
            type="button"
            className="cursor-pointer font-semibold underline"
            onClick={props.onAssignInstead}
          >
            asígnalo a uno que ya existe
          </button>
          .
        </p>
      )}
      <form onSubmit={(e) => void submit(e)} noValidate className="flex flex-col gap-3.5">
        <div className="grid grid-cols-[110px_1fr] items-center gap-3">
          <div className="grid aspect-square place-items-center overflow-hidden rounded-xl bg-accent-soft text-accent">
            {shownPhoto ? (
              <img src={shownPhoto} alt="Foto del producto" className="size-full object-cover" />
            ) : (
              <CameraIcon />
            )}
          </div>
          <div className="flex flex-col gap-2">
            <label className="btn btn-sec cursor-pointer">
              Hacer foto
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                onChange={(e) => {
                  void onPhotoFile(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </label>
            <label className="btn btn-sec cursor-pointer">
              Elegir de la galería
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  void onPhotoFile(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </label>
            {shownPhoto && (
              <button
                type="button"
                className="btn btn-sec text-out"
                onClick={() => {
                  choosePhoto(null)
                }}
              >
                Quitar foto
              </button>
            )}
          </div>
        </div>

        <div>
          <label className="label" htmlFor="f-name">
            Nombre *
          </label>
          <input
            id="f-name"
            className="field-input"
            required
            aria-invalid={nameError}
            placeholder="Ej.: Agua mineral 1,5 L"
            autoComplete="off"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setNameError(false)
            }}
          />
        </div>

        <div>
          <label className="label" htmlFor="f-barcode">
            Código de barras
          </label>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <input
              id="f-barcode"
              className="field-input"
              inputMode="numeric"
              placeholder="Escanéalo o escríbelo"
              autoComplete="off"
              value={barcode}
              onChange={(e) => {
                setBarcode(e.target.value)
              }}
            />
            <button
              type="button"
              className="btn btn-sec"
              aria-label="Escanear código"
              onClick={() => {
                setScanning(true)
              }}
            >
              <ScanIcon size={20} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="label" htmlFor="f-qty">
              {existing ? 'Cantidad actual' : 'Cantidad inicial'}
            </label>
            <input
              id="f-qty"
              className="field-input"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              placeholder="0"
              value={quantity}
              onChange={(e) => {
                setQuantity(e.target.value)
              }}
            />
          </div>
          <div>
            <label className="label" htmlFor="f-unit">
              Unidad
            </label>
            <select
              id="f-unit"
              className="field-input"
              value={unit}
              onChange={(e) => {
                setUnit(e.target.value)
              }}
            >
              {units.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="label" htmlFor="f-min">
            Avisar cuando queden
          </label>
          <input
            id="f-min"
            className="field-input"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            placeholder="Ej.: 5 (déjalo vacío para no avisar)"
            value={minStock}
            onChange={(e) => {
              setMinStock(e.target.value)
            }}
          />
          <p className="hint">
            Con esa cantidad o menos aparecerá en «Por reponer»
            {minStock ? ` (hasta ${formatQty(parseNumber(minStock))} ${unit}).` : '.'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="label" htmlFor="f-cat">
              Categoría
            </label>
            <select
              id="f-cat"
              className="field-input"
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value)
              }}
            >
              <option value="">Sin categoría</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="f-loc">
              Ubicación
            </label>
            <input
              id="f-loc"
              className="field-input"
              placeholder="Ej.: Estantería 2"
              autoComplete="off"
              value={location}
              onChange={(e) => {
                setLocation(e.target.value)
              }}
            />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="f-newcat">
            …o crea una categoría nueva
          </label>
          <input
            id="f-newcat"
            className="field-input"
            placeholder="Ej.: Bebidas"
            autoComplete="off"
            value={newCategory}
            onChange={(e) => {
              setNewCategory(e.target.value)
            }}
          />
        </div>

        <div>
          <label className="label" htmlFor="f-notes">
            Notas
          </label>
          <textarea
            id="f-notes"
            className="field-input min-h-[76px] resize-y"
            placeholder="Proveedor, caducidad, lo que quieras recordar"
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value)
            }}
          />
        </div>

        <button type="submit" className="btn w-full" disabled={saving}>
          {saving ? 'Guardando…' : existing ? 'Guardar cambios' : 'Añadir producto'}
        </button>
        {existing && (
          <button
            type="button"
            className="btn btn-danger w-full"
            onClick={() => {
              setConfirmDelete(true)
            }}
          >
            Eliminar producto
          </button>
        )}
        {props.onSkip && !existing && (
          <button type="button" className="btn btn-sec w-full" onClick={props.onSkip}>
            No crearlo y escanear otro
          </button>
        )}
      </form>

      <ScannerDialog
        open={scanning}
        onClose={() => {
          setScanning(false)
        }}
        onCode={(code) => {
          setBarcode(code)
          setScanning(false)
          toast(`Código leído: ${code}`)
        }}
      />
      {existing && (
        <DeleteProductDialog
          open={confirmDelete}
          name={existing.name}
          onCancel={() => {
            setConfirmDelete(false)
          }}
          onConfirm={() => {
            setConfirmDelete(false)
            void deleteProduct(existing.id).then(() => {
              toast('Producto eliminado')
              props.onDeleted()
            })
          }}
        />
      )}
    </Sheet>
  )
}

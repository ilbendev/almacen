import { Sheet } from '../../components/Sheet'
import { useToast } from '../../components/Toast'
import { useInventory } from '../inventory/InventoryProvider'
import { DuplicateBarcodeError } from '../inventory/errors'
import { ProductRow } from './ProductRow'

interface Props {
  code: string
  onBack: () => void
  onAssigned: (productId: string) => void
}

export function AssignBarcodeSheet({ code, onBack, onAssigned }: Props) {
  const { products, quantityOf, assignBarcode } = useInventory()
  const toast = useToast()
  const sorted = [...products].sort((a, b) => a.name.localeCompare(b.name, 'es'))

  async function assign(id: string, name: string) {
    try {
      await assignBarcode(id, code)
      toast(`Código asignado a ${name}`)
      onAssigned(id)
    } catch (err) {
      toast(err instanceof DuplicateBarcodeError ? err.message : 'No se pudo guardar.')
    }
  }

  return (
    <Sheet open title="Asignar código" onBack={onBack}>
      <p className="mt-0">
        Elige el producto al que pertenece el código{' '}
        <span className="rounded-md bg-bg px-1.5 py-0.5 font-mono text-sm">{code}</span>.
      </p>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {sorted.map((p) => (
          <li key={p.id}>
            <ProductRow
              product={p}
              quantity={quantityOf(p)}
              subtitle={p.barcode ? `Código actual: ${p.barcode}` : 'Sin código'}
              onOpen={() => {
                void assign(p.id, p.name)
              }}
            />
          </li>
        ))}
      </ul>
    </Sheet>
  )
}

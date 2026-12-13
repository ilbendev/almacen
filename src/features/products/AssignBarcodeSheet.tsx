import { t, intlLocale } from '../../i18n'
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
  const sorted = [...products].sort((a, b) => a.name.localeCompare(b.name, intlLocale()))

  async function assign(id: string, name: string) {
    try {
      await assignBarcode(id, code)
      toast(t('assign.done', { name }))
      onAssigned(id)
    } catch (err) {
      toast(err instanceof DuplicateBarcodeError ? err.message : t('common.saveFailed'))
    }
  }

  return (
    <Sheet open title={t('assign.title')} onBack={onBack}>
      <p className="mt-0">{t('assign.text', { code })}</p>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {sorted.map((p) => (
          <li key={p.id}>
            <ProductRow
              product={p}
              quantity={quantityOf(p)}
              subtitle={p.barcode ? t('assign.current', { code: p.barcode }) : t('assign.none')}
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

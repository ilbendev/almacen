import { useMemo } from 'react'
import { useToast } from '../../components/Toast'
import { formatQty } from '../../lib/format'
import { restockList, restockText } from '../../lib/stock'
import { useInventory } from '../inventory/InventoryProvider'
import { ProductRow } from '../products/ProductRow'

export function RestockScreen({ onOpen }: { onOpen: (id: string) => void }) {
  const { products, quantityOf } = useInventory()
  const toast = useToast()
  const lines = useMemo(() => restockList(products, quantityOf), [products, quantityOf])

  async function copy() {
    const text = restockText(lines)
    try {
      await navigator.clipboard.writeText(text)
      toast('Lista copiada. Pégala en WhatsApp.')
    } catch {
      toast('No se pudo copiar. Usa «Enviar por WhatsApp».')
    }
  }

  const whatsapp = `https://wa.me/?text=${encodeURIComponent(restockText(lines))}`

  return (
    <>
      <header className="sticky top-0 z-[5] bg-bg px-4 pt-[calc(env(safe-area-inset-top)+14px)] pb-2.5">
        <h1 className="display m-0 text-[30px] leading-none tracking-wide">
          Por reponer
          <small className="mt-1 block font-sans text-xs font-medium tracking-normal text-muted normal-case">
            Productos agotados o por debajo del mínimo
          </small>
        </h1>
        {lines.length > 0 && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" className="btn btn-sec" onClick={() => void copy()}>
              Copiar lista
            </button>
            <a
              className="btn btn-sec no-underline"
              href={whatsapp}
              target="_blank"
              rel="noreferrer"
            >
              Enviar por WhatsApp
            </a>
          </div>
        )}
      </header>
      <main className="flex-1 overflow-y-auto px-4 pt-1 pb-[calc(env(safe-area-inset-bottom)+96px)]">
        {lines.length === 0 ? (
          <div className="px-4 py-10 text-center text-muted">
            <h2 className="display m-0 mb-1.5 text-2xl text-ink">Todo en orden</h2>
            <p className="mx-auto max-w-[30ch]">
              Ningún producto está agotado ni por debajo de su mínimo.
            </p>
          </div>
        ) : (
          <>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {lines.map((l) => (
                <li key={l.product.id}>
                  <ProductRow
                    product={l.product}
                    quantity={l.quantity}
                    subtitle={`Mínimo ${formatQty(l.product.minStock)} ${l.product.unit}${l.suggested ? ` · pedir unas ${formatQty(l.suggested)}` : ''}`}
                    onOpen={() => {
                      onOpen(l.product.id)
                    }}
                  />
                </li>
              ))}
            </ul>
            <p className="hint mt-3">
              «Pedir unas» sugiere la cantidad para llegar al doble del mínimo.
            </p>
          </>
        )}
      </main>
    </>
  )
}

import { useMemo, useState } from 'react'
import { ToastProvider, useToast } from '../components/Toast'
import { InventoryProvider, useInventory } from '../features/inventory/InventoryProvider'
import { MovementsScreen } from '../features/movements/MovementsScreen'
import { AssignBarcodeSheet } from '../features/products/AssignBarcodeSheet'
import { InventoryScreen } from '../features/products/InventoryScreen'
import { ProductForm } from '../features/products/ProductForm'
import { ProductSheet } from '../features/products/ProductSheet'
import { RestockScreen } from '../features/restock/RestockScreen'
import { ScannerDialog } from '../features/scanner/ScannerDialog'
import { SettingsScreen } from '../features/settings/SettingsScreen'
import type { Repository } from '../lib/repository'
import { restockList } from '../lib/stock'
import { Nav, type View } from './Nav'

type SheetState =
  | { type: 'ficha'; id: string }
  | { type: 'form'; id: string | null; barcode?: string; unknownCode?: string; returnTo?: string }
  | { type: 'assign'; code: string }

export function App({ repo, debounceMs }: { repo: Repository; debounceMs?: number }) {
  return (
    <InventoryProvider repo={repo} debounceMs={debounceMs}>
      <ToastProvider>
        <Shell />
      </ToastProvider>
    </InventoryProvider>
  )
}

function Shell() {
  const { products, quantityOf, status } = useInventory()
  const toast = useToast()
  const [view, setView] = useState<View>('inv')
  const [sheet, setSheet] = useState<SheetState | null>(null)
  const [scanner, setScanner] = useState(false)
  // Modo escaneo continuo: se mantiene mientras se encadenan productos.
  const [scanCount, setScanCount] = useState<number | null>(null)

  const restockCount = useMemo(
    () => restockList(products, quantityOf).length,
    [products, quantityOf],
  )

  const endScan = () => {
    setScanCount(null)
    setScanner(false)
    setSheet(null)
  }

  function onCode(code: string) {
    setScanner(false)
    setScanCount((c) => (c ?? 0) + 1)
    const found = products.find((p) => p.barcode === code)
    if (found) {
      setSheet({ type: 'ficha', id: found.id })
      toast(`Encontrado: ${found.name}`)
    } else {
      setSheet({ type: 'form', id: null, barcode: code, unknownCode: code })
      toast('Código nuevo: crea el producto')
    }
  }

  const openFicha = (id: string) => {
    setScanCount(null)
    setSheet({ type: 'ficha', id })
  }

  return (
    <div className="mx-auto flex h-full max-w-[640px] flex-col">
      {view === 'inv' && (
        <InventoryScreen
          onOpen={openFicha}
          onNew={() => {
            setScanCount(null)
            setSheet({ type: 'form', id: null })
          }}
        />
      )}
      {view === 'rep' && <RestockScreen onOpen={openFicha} />}
      {view === 'mov' && <MovementsScreen />}
      {view === 'set' && <SettingsScreen />}

      <Nav
        view={view}
        restockCount={restockCount}
        onView={setView}
        onScan={() => {
          setScanCount((c) => c ?? 0)
          setScanner(true)
        }}
      />

      {status === 'ready' && sheet?.type === 'ficha' && (
        <ProductSheet
          key={sheet.id}
          productId={sheet.id}
          onBack={endScan}
          onEdit={() => {
            setSheet({ type: 'form', id: sheet.id, returnTo: sheet.id })
          }}
          scanMode={
            scanCount === null
              ? null
              : {
                  count: scanCount,
                  onNext: () => {
                    setScanner(true)
                  },
                  onEnd: () => {
                    endScan()
                    toast('Escaneo terminado')
                  },
                }
          }
        />
      )}

      {sheet?.type === 'form' && (
        <ProductForm
          key={sheet.id ?? `new-${sheet.barcode ?? ''}`}
          productId={sheet.id}
          presetBarcode={sheet.barcode}
          unknownCode={sheet.unknownCode}
          onAssignInstead={() => {
            if (sheet.unknownCode) setSheet({ type: 'assign', code: sheet.unknownCode })
          }}
          onSkip={
            scanCount !== null && sheet.unknownCode
              ? () => {
                  setSheet(null)
                  setScanner(true)
                }
              : undefined
          }
          onBack={() => {
            if (sheet.returnTo) setSheet({ type: 'ficha', id: sheet.returnTo })
            else endScan()
          }}
          onSaved={(p) => {
            setSheet({ type: 'ficha', id: p.id })
          }}
          onDeleted={endScan}
        />
      )}

      {sheet?.type === 'assign' && (
        <AssignBarcodeSheet
          code={sheet.code}
          onBack={endScan}
          onAssigned={(id) => {
            setSheet({ type: 'ficha', id })
          }}
        />
      )}

      <ScannerDialog
        open={scanner}
        onCode={onCode}
        onClose={() => {
          setScanner(false)
          if (!sheet) setScanCount(null)
        }}
      />
    </div>
  )
}

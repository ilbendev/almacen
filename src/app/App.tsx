import { t, useLanguage } from '../i18n'
import { useCallback, useMemo, useState } from 'react'
import { PlusIcon, ScanIcon } from '../components/icons'
import { ToastProvider, useToast } from '../components/Toast'
import { InventoryProvider, useInventory } from '../features/inventory/InventoryProvider'
import { MovementsScreen } from '../features/movements/MovementsScreen'
import { AssignBarcodeSheet } from '../features/products/AssignBarcodeSheet'
import { InventoryScreen } from '../features/products/InventoryScreen'
import { ProductForm } from '../features/products/ProductForm'
import { ProductSheet } from '../features/products/ProductSheet'
import { RestockScreen } from '../features/restock/RestockScreen'
import { ScannerDialog } from '../features/scanner/ScannerDialog'
import { SettingsSheet } from '../features/settings/SettingsSheet'
import type { Repository } from '../lib/repository'
import { restockList } from '../lib/stock'
import { Header } from './Header'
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
  // Al cambiar de idioma se vuelve a pintar toda la aplicación.
  useLanguage()
  const { products, quantityOf, status } = useInventory()
  const toast = useToast()
  const [view, setView] = useState<View>('inv')
  const [sheet, setSheet] = useState<SheetState | null>(null)
  const [scanner, setScanner] = useState(false)
  const [settings, setSettings] = useState(false)
  const closeSettings = useCallback(() => {
    setSettings(false)
  }, [])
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
      toast(t('scan.found', { name: found.name }))
    } else {
      setSheet({ type: 'form', id: null, barcode: code, unknownCode: code })
      toast(t('scan.newCode'))
    }
  }

  const openFicha = (id: string) => {
    setScanCount(null)
    setSheet({ type: 'ficha', id })
  }

  return (
    <div className="mx-auto flex h-full max-w-[640px] flex-col">
      <Header
        settingsOpen={settings}
        onSettings={() => {
          setSettings(true)
        }}
      />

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

      {view === 'inv' && (
        <div className="fixed end-[max(1rem,calc(50%-304px))] bottom-[calc(env(safe-area-inset-bottom)+78px)] z-[6] flex gap-2">
          <button
            type="button"
            className="btn btn-sec min-h-14 px-5 shadow-lg"
            onClick={() => {
              setScanCount(null)
              setSheet({ type: 'form', id: null })
            }}
          >
            <PlusIcon /> {t('inv.new')}
          </button>
          <button
            type="button"
            aria-label={t('inv.scanLabel')}
            className="btn min-h-14 px-5 shadow-lg"
            onClick={() => {
              setScanCount((c) => c ?? 0)
              setScanner(true)
            }}
          >
            <ScanIcon size={22} /> {t('inv.scan')}
          </button>
        </div>
      )}

      <Nav view={view} restockCount={restockCount} onView={setView} />

      {settings && <SettingsSheet onClose={closeSettings} />}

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
                    toast(t('scan.finished'))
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

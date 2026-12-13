import { useInventory } from '../inventory/InventoryProvider'
import { MovementList } from './MovementList'

export function MovementsScreen() {
  const { movements } = useInventory()
  return (
    <>
      <header className="sticky top-0 z-[5] bg-bg px-4 pt-[calc(env(safe-area-inset-top)+14px)] pb-2.5">
        <h1 className="display m-0 text-[30px] leading-none tracking-wide">
          Movimientos
          <small className="mt-1 block font-sans text-xs font-medium tracking-normal text-muted normal-case">
            Todo lo que ha entrado y salido
          </small>
        </h1>
      </header>
      <main className="flex-1 overflow-y-auto px-4 pt-1 pb-[calc(env(safe-area-inset-bottom)+96px)]">
        {movements.length ? (
          <MovementList movements={movements} showName />
        ) : (
          <div className="px-4 py-10 text-center text-muted">
            <h2 className="display m-0 mb-1.5 text-2xl text-ink">Sin movimientos</h2>
            <p className="mx-auto max-w-[30ch]">
              Cuando sumes o restes stock, aparecerá aquí con la fecha y la hora.
            </p>
          </div>
        )}
      </main>
    </>
  )
}

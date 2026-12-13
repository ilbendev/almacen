import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { MemoryRepository } from '../lib/memory-repository'
import type { Product } from '../lib/types'
import { App } from './App'

const product = (id: string, name: string, quantity: number, minStock = 0): Product => ({
  id,
  name,
  barcode: '',
  categoryId: null,
  unit: 'unidades',
  quantity,
  minStock,
  location: '',
  notes: '',
  photoId: null,
  createdAt: 1,
  updatedAt: 1,
})

async function seeded() {
  const repo = new MemoryRepository()
  await repo.saveProduct(product('1', 'Agua mineral', 10, 5))
  await repo.saveProduct(product('2', 'Café molido', 2, 5))
  await repo.saveProduct(product('3', 'Azúcar', 0, 5))
  return repo
}

describe('App', () => {
  it('muestra el almacén vacío', async () => {
    render(<App repo={new MemoryRepository()} />)
    expect(await screen.findByText('El almacén está vacío')).toBeInTheDocument()
  })

  it('lista productos con su estado en texto y filtra sin acentos', async () => {
    const user = userEvent.setup()
    render(<App repo={await seeded()} />)
    expect(await screen.findByText('Agua mineral')).toBeInTheDocument()
    expect(screen.getByText('Agotado')).toBeInTheDocument()
    expect(screen.getAllByText('Queda poco').length).toBeGreaterThan(1) // etiqueta del filtro y del producto

    await user.type(screen.getByLabelText('Buscar producto'), 'CAFE')
    expect(screen.getByText('Café molido')).toBeInTheDocument()
    expect(screen.queryByText('Agua mineral')).not.toBeInTheDocument()
  })

  it('el filtro de agotados deja solo los agotados', async () => {
    const user = userEvent.setup()
    render(<App repo={await seeded()} />)
    await screen.findByText('Agua mineral')
    await user.click(screen.getByRole('button', { name: /Agotados/ }))
    expect(screen.getByText('Azúcar')).toBeInTheDocument()
    expect(screen.queryByText('Agua mineral')).not.toBeInTheDocument()
  })

  it('Reponer lista agotados y por debajo del mínimo', async () => {
    const user = userEvent.setup()
    render(<App repo={await seeded()} />)
    await screen.findByText('Agua mineral')
    await user.click(screen.getByRole('button', { name: /Reponer/ }))
    expect(await screen.findByText('Por reponer')).toBeInTheDocument()
    expect(screen.getByText('Azúcar')).toBeInTheDocument()
    expect(screen.getByText('Café molido')).toBeInTheDocument()
    expect(screen.queryByText('Agua mineral')).not.toBeInTheDocument()
  })

  it('en la ficha, + suma y deja un movimiento tras la pausa', async () => {
    const user = userEvent.setup()
    const repo = await seeded()
    render(<App repo={repo} debounceMs={200} />)
    await user.click(await screen.findByText('Agua mineral'))
    const dialog = await screen.findByRole('dialog', { name: 'Agua mineral' })
    await user.click(within(dialog).getByRole('button', { name: 'Añadir uno' }))
    await user.click(within(dialog).getByRole('button', { name: 'Añadir uno' }))
    await waitFor(async () => {
      expect((await repo.getProduct('1'))?.quantity).toBe(12)
    })
    const moves = await repo.listMovements()
    expect(moves).toHaveLength(1)
    expect(moves[0]).toMatchObject({ type: 'entrada', amount: 2 })
  })

  it('crea un producto desde el formulario', async () => {
    const user = userEvent.setup()
    const repo = new MemoryRepository()
    render(<App repo={repo} />)
    await user.click(await screen.findByRole('button', { name: /Nuevo/ }))
    const dialog = await screen.findByRole('dialog', { name: 'Nuevo producto' })
    await user.click(within(dialog).getByRole('button', { name: 'Añadir producto' }))
    expect(await screen.findByText('Ponle un nombre al producto.')).toBeInTheDocument()

    await user.type(within(dialog).getByLabelText('Nombre *'), 'Leche')
    await user.type(within(dialog).getByLabelText('Cantidad inicial'), '6')
    await user.click(within(dialog).getByRole('button', { name: 'Añadir producto' }))
    await waitFor(async () => {
      expect((await repo.listProducts())[0]).toMatchObject({ name: 'Leche', quantity: 6 })
    })
  })
})

describe('Ajustes', () => {
  it('se abre como panel y se cierra con su botón', async () => {
    const user = userEvent.setup()
    render(<App repo={new MemoryRepository()} />)
    await user.click(await screen.findByRole('button', { name: 'Ajustes' }))

    const panel = screen.getByRole('dialog', { name: 'Ajustes' })
    expect(within(panel).getByText('Apariencia')).toBeInTheDocument()
    expect(within(panel).getByRole('button', { name: 'Guardar copia' })).toBeInTheDocument()

    await user.click(within(panel).getByRole('button', { name: 'Cerrar' }))
    expect(screen.queryByRole('dialog', { name: 'Ajustes' })).not.toBeInTheDocument()
  })
})

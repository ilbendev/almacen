import type { Product } from '../../lib/types'

export class DuplicateBarcodeError extends Error {
  constructor(readonly other: Product) {
    super(`Ese código ya es de "${other.name}".`)
  }
}

export class DuplicateCategoryError extends Error {
  constructor() {
    super('Ya hay una categoría con ese nombre.')
  }
}

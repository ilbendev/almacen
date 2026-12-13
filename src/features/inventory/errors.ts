import { t } from '../../i18n'
import type { Product } from '../../lib/types'

export class DuplicateBarcodeError extends Error {
  constructor(readonly other: Product) {
    super(t('error.duplicateBarcode', { name: other.name }))
  }
}

export class DuplicateCategoryError extends Error {
  constructor() {
    super(t('error.duplicateCategory'))
  }
}

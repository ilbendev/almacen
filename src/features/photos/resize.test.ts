import { describe, expect, it } from 'vitest'
import { fitWithin } from './resize'

describe('fitWithin', () => {
  it('reduce a 1200 px el lado mayor manteniendo proporción', () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1200, height: 900 })
    expect(fitWithin(3000, 4000)).toEqual({ width: 900, height: 1200 })
  })
  it('no agranda fotos pequeñas', () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 })
  })
})

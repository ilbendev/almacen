import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { App } from '../app/App'
import { MemoryRepository } from '../lib/memory-repository'
import { ar } from './ar'
import { de } from './de'
import { en } from './en'
import { es } from './es'
import { fr } from './fr'
import { it as italiano } from './it'
import { detectLanguage } from '.'

const variables = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort()

describe('idiomas', () => {
  it.each(Object.entries({ en, fr, ar, it: italiano, de }))(
    '%s tiene las mismas claves y variables que el español',
    (_, messages) => {
      expect(Object.keys(messages).sort()).toEqual(Object.keys(es).sort())
      for (const [key, value] of Object.entries(es)) {
        expect(variables(messages[key as keyof typeof es]), key).toEqual(variables(value))
      }
    },
  )

  it('sigue el idioma del móvil y, si no lo tiene, usa inglés', () => {
    expect(detectLanguage(['pt-BR', 'fr-FR'])).toBe('fr')
    expect(detectLanguage(['ja'])).toBe('en')
  })

  it('al elegir árabe cambia los textos y la dirección de la página', async () => {
    const user = userEvent.setup()
    render(<App repo={new MemoryRepository()} />)
    await user.click(await screen.findByRole('button', { name: 'Ajustes' }))

    await user.selectOptions(screen.getByLabelText('Idioma'), 'ar')

    expect(screen.getByText('المخزن فارغ')).toBeInTheDocument()
    expect(document.documentElement.dir).toBe('rtl')
  })
})

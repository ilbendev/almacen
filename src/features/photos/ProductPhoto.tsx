import { t } from '../../i18n'
import { initials } from '../../lib/format'
import type { Product } from '../../lib/types'
import { usePhotoUrl } from './usePhotoUrl'

interface Props {
  product: Product
  variant?: 'thumb' | 'large'
}

export function ProductPhoto({ product, variant = 'thumb' }: Props) {
  const url = usePhotoUrl(product.photoId)
  const size =
    variant === 'thumb'
      ? 'size-[52px] rounded-[9px] text-xl'
      : 'aspect-[4/3] w-full rounded-xl text-6xl'
  return (
    <div
      className={`display grid shrink-0 place-items-center overflow-hidden bg-accent-soft text-accent ${size}`}
    >
      {url ? (
        <img
          src={url}
          alt={variant === 'large' ? t('photo.alt', { name: product.name }) : ''}
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{initials(product.name)}</span>
      )}
    </div>
  )
}

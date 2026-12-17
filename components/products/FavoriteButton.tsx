'use client'
import { useTransition } from 'react'
import { Heart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useHydrated } from '@/hooks/useHydrated'
import { setFavorite } from '@/lib/actions/favorites'

interface FavoriteButtonProps {
  productId: string
  isFavorite: boolean
}

// Sits in the top right corner of the nearest positioned parent.
// TODO: guest redirect (KAT-08) and save errors (KAT-11) are not handled yet
export function FavoriteButton({ productId, isFavorite }: FavoriteButtonProps) {
  const [pending, startTransition] = useTransition()
  const hydrated = useHydrated()

  const toggle = () => {
    startTransition(async () => {
      await setFavorite(productId, !isFavorite)
    })
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={isFavorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
      disabled={!hydrated || pending}
      onClick={toggle}
      className="absolute top-2 right-2 z-10 size-11 rounded-full bg-white shadow"
    >
      <Heart className={isFavorite ? 'size-7 fill-red-600 text-red-600' : 'size-7 text-gray-500'} />
    </Button>
  )
}

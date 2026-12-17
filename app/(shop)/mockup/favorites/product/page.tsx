import Image from 'next/image'
import Link from 'next/link'
import { Heart } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { formatPrice } from '@/lib/format'

export default function FavoriteProductMockupPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-6">
        <Link href="/mockup/favorites" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
          ← Karty produktów
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="relative aspect-square bg-gray-100 rounded-xl overflow-hidden">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Dodaj do ulubionych"
            className="absolute top-2 right-2 z-10 size-11 rounded-full bg-white shadow"
          >
            <Heart className="size-7 text-gray-500" />
          </Button>
          <Image
            src="/images/product.svg"
            alt="T-shirt bawełniany BasicTee"
            width={600}
            height={600}
            unoptimized
            className="w-full h-full object-cover"
          />
        </div>

        <div>
          <span className="text-sm text-blue-600 font-medium">Odzież</span>
          <h1 className="text-3xl font-bold mt-1 mb-2">T-shirt bawełniany BasicTee</h1>
          <p className="text-3xl font-bold text-blue-600 mb-6">{formatPrice(4999)}</p>
          <Button size="lg" className="w-full">
            Dodaj do koszyka
          </Button>
        </div>
      </div>
    </div>
  )
}

import Image from 'next/image'
import Link from 'next/link'
import { Heart } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { formatPrice } from '@/lib/format'

const PRODUCTS = [
  { name: 'T-shirt bawełniany BasicTee', category: 'Odzież', price: 4999, saved: false, available: true },
  { name: 'Ekspres do kawy BrewMaster 500', category: 'Dom i ogród', price: 18999, saved: true, available: true },
  { name: 'Sneakersy UrbanRun Pro', category: 'Odzież', price: 27999, saved: true, available: false },
]

export default function FavoriteCardsMockupPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold">Produkty</h1>
          <Badge variant="outline">Makieta</Badge>
        </div>
        <Link href="/mockup/favorites/product" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
          Strona produktu →
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {PRODUCTS.map((product) => (
          <article
            key={product.name}
            className="relative rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden flex flex-col"
          >
            <Button
              variant="ghost"
              size="icon"
              aria-label={product.saved ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
              className="absolute top-2 right-2 z-10 size-11 rounded-full bg-white shadow"
            >
              <Heart className={product.saved ? 'size-7 fill-red-600 text-red-600' : 'size-7 text-gray-500'} />
            </Button>
            <div className="aspect-square bg-gray-100">
              <Image
                src="/images/product.svg"
                alt={product.name}
                width={600}
                height={600}
                unoptimized
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4 flex flex-col flex-1 gap-2">
              <div>
                <Badge variant="secondary" className="mb-1">
                  {product.category}
                </Badge>
                <h2 className="font-semibold text-gray-900 line-clamp-2">{product.name}</h2>
              </div>
              <p className="text-lg font-bold text-blue-600 mt-auto">{formatPrice(product.price)}</p>
              {product.available ? (
                <Button size="sm" className="w-full">
                  Dodaj do koszyka
                </Button>
              ) : (
                <Badge variant="destructive" className="self-start">
                  Niedostępny
                </Badge>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}

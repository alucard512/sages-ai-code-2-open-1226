'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useEffect, useId } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { FavoriteButton } from '@/components/products/FavoriteButton'
import { useCart } from '@/hooks/useCart'
import { formatPrice } from '@/lib/format'

interface Product {
  id: string
  slug: string
  name: string
  price: number
  imageUrl: string
  stock: number
  category: { id: string; name: string; slug: string }
}

interface ProductCardProps {
  product: Product
  isFavorite: boolean
}

export function ProductCard({ product, isFavorite }: ProductCardProps) {
  const { addItem, loading, isReady, error, clearError } = useCart()
  const nameId = useId()

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => clearError(), 3000)
      return () => clearTimeout(timer)
    }
  }, [error, clearError])

  const handleAddToCart = async () => {
    await addItem(
      {
        id: product.id,
        name: product.name,
        price: product.price,
        stock: product.stock,
        imageUrl: product.imageUrl || '',
      },
      1
    )
  }

  return (
    <article aria-labelledby={nameId} className="group relative rounded-xl border border-gray-200 bg-white shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col">
      <FavoriteButton productId={product.id} isFavorite={isFavorite} />
      <Link href={`/products/${product.slug}`} className="block">
        <div className="aspect-square overflow-hidden bg-gray-100">
          <Image
            src={product.imageUrl || '/images/product.svg'}
            alt={product.name}
            width={600}
            height={400}
            unoptimized
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
          />
        </div>
      </Link>

      <div className="p-4 flex flex-col flex-1 gap-2">
        <div>
          <Badge variant="secondary" className="text-xs mb-1">
            {product.category.name}
          </Badge>
          <h3 id={nameId} className="font-semibold text-gray-900 hover:text-blue-600 transition-colors line-clamp-2">
            <Link href={`/products/${product.slug}`}>{product.name}</Link>
          </h3>
        </div>

        <p className="text-lg font-bold text-blue-600 mt-auto">
          {formatPrice(product.price)}
        </p>

        {error && (
          <p className="text-xs text-red-600 bg-red-50 rounded px-2 py-1">{error}</p>
        )}

        {product.stock === 0 ? (
          <Badge variant="destructive" className="self-start">
            Niedostępny
          </Badge>
        ) : (
          <Button
            size="sm"
            className="w-full"
            disabled={loading || !isReady}
            onClick={handleAddToCart}
          >
            {loading ? 'Dodawanie…' : 'Dodaj do koszyka'}
          </Button>
        )}
      </div>
    </article>
  )
}

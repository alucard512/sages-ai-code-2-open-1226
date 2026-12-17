import Link from 'next/link'
import { ProductCard } from '@/components/products/ProductCard'
import { getFavoriteProducts } from '@/lib/favorites'

export default async function FavoritesPage() {
  const products = await getFavoriteProducts()

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Ulubione</h1>
      {products.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <p className="mb-4">Nie masz jeszcze ulubionych produktów.</p>
          <Link href="/products" className="text-blue-600 hover:underline">
            Przejdź do sklepu →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} isFavorite />
          ))}
        </div>
      )}
    </div>
  )
}

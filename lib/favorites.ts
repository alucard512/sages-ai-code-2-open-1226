import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/session'

export interface FavoritesStore {
  // Newest first
  listProductIds(userId: string): Promise<string[]>
  // Sets the target state, so repeating a call changes nothing
  set(userId: string, productId: string, favorite: boolean): Promise<void>
}

// TODO: in-memory fake, lost on restart; replace with a Prisma model in the database cycle
const globalForFavorites = global as typeof globalThis & { _favorites?: Map<string, string[]> }
const data = (globalForFavorites._favorites ??= new Map<string, string[]>())

export const favoritesStore: FavoritesStore = {
  async listProductIds(userId) {
    return data.get(userId) ?? []
  },
  async set(userId, productId, favorite) {
    const current = data.get(userId) ?? []
    if (favorite === current.includes(productId)) return
    data.set(userId, favorite ? [productId, ...current] : current.filter((id) => id !== productId))
  },
}

// Ids of the logged-in client's favorites; empty for a guest
export async function getFavoriteIds(): Promise<string[]> {
  const user = await getSessionUser()
  return user ? favoritesStore.listProductIds(user.id) : []
}

export async function getFavoriteProducts() {
  const ids = await getFavoriteIds()
  const products = await db.product.findMany({ where: { id: { in: ids } }, include: { category: true } })
  return ids.flatMap((id) => products.filter((product) => product.id === id))
}

import { Prisma } from '@prisma/client'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/session'

export interface FavoritesStore {
  // Newest first
  listProductIds(userId: string): Promise<string[]>
  // Sets the target state, so repeating a call changes nothing
  set(userId: string, productId: string, favorite: boolean): Promise<void>
}

export const favoritesStore: FavoritesStore = {
  async listProductIds(userId) {
    const rows = await db.favorite.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: { productId: true },
    })
    return rows.map((row) => row.productId)
  },
  async set(userId, productId, favorite) {
    if (!favorite) {
      await db.favorite.deleteMany({ where: { userId, productId } })
      return
    }
    try {
      await db.favorite.create({ data: { userId, productId } })
    } catch (error) {
      // P2002: the pair is already stored, which is the requested state
      if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')) throw error
    }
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

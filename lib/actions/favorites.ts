'use server'
import { refresh, revalidatePath } from 'next/cache'
import { z } from 'zod'
import { db } from '@/lib/db'
import { favoritesStore } from '@/lib/favorites'
import { getSessionUser } from '@/lib/session'

const SetFavoriteSchema = z.object({ productId: z.string().min(1), favorite: z.boolean() })

export async function setFavorite(productId: string, favorite: boolean) {
  const user = await getSessionUser()
  if (!user) return { error: 'unauthorized' as const }

  const input = SetFavoriteSchema.safeParse({ productId, favorite })
  if (!input.success) return { error: 'invalid' as const }

  const product = await db.product.findUnique({ where: { id: input.data.productId }, select: { id: true } })
  if (!product) return { error: 'invalid' as const }

  await favoritesStore.set(user.id, input.data.productId, input.data.favorite)
  refresh()
  revalidatePath('/account/favorites')
  return { success: true as const }
}

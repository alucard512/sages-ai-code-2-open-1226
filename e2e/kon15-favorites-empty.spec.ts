// Acceptance criteria from docs/spec/zmiany/ulubione.md (KON-15: empty list)
import { expect, test } from './fixtures'

test.use({ role: 'client', cleanFavorites: true })

test('AC-KON15-1: an empty list shows a message and a link to the shop', async ({ favoritesPage }) => {
  await favoritesPage.open()

  await expect(favoritesPage.items).toHaveCount(0)
  await expect(favoritesPage.emptyMessage).toBeVisible()
  await expect(favoritesPage.shopLink).toBeVisible()
})

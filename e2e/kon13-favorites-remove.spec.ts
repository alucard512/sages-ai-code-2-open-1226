// Acceptance criteria from docs/spec/zmiany/ulubione.md (KON-13: removal needs no confirmation)
import { expect, test } from './fixtures'
import { EXPRESS } from './helpers'

test.use({ role: 'client', cleanFavorites: true })

test('AC-KON13-1: removing from the list takes effect at once', async ({ page, productPage, favoritesPage }) => {
  await productPage.saveAsFavorite(EXPRESS.path)
  await favoritesPage.open()
  await expect(favoritesPage.item(EXPRESS.name)).toBeVisible()
  await favoritesPage.favorite(EXPRESS.name).removeButton.click()

  await expect(favoritesPage.item(EXPRESS.name)).toHaveCount(0)
  await page.reload()
  await expect(favoritesPage.heading).toBeVisible()
  await expect(favoritesPage.item(EXPRESS.name)).toHaveCount(0)
})

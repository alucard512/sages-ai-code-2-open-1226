// Acceptance criteria from docs/spec/zmiany/ulubione.md (KAT-10: a product is a favorite at most once)
import { expect, test } from './fixtures'
import { EXPRESS } from './helpers'
import { ProductPage } from './pages/product-page'

test.use({ role: 'client', cleanFavorites: true })

test('AC-KAT10-1: adding in two tabs lists the product once', async ({ page, productPage, favoritesPage }) => {
  await productPage.open(EXPRESS.path)
  const otherTab = new ProductPage(await page.context().newPage(), 'client')
  await otherTab.open(EXPRESS.path)
  await expect(otherTab.favorite.addButton).toBeVisible()

  await productPage.favorite.add()
  await otherTab.favorite.add()
  await favoritesPage.open()

  await expect(favoritesPage.items).toHaveCount(1)
})

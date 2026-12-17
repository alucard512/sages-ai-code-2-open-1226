// Acceptance criteria from docs/spec/zmiany/ulubione.md (KAT-07: the button shows the state)
import { expect, test } from './fixtures'
import { EXPRESS } from './helpers'

test.use({ role: 'client', cleanFavorites: true })

test('AC-KAT07-1: the product list shows a saved favorite', async ({ productPage, productListPage }) => {
  await productPage.saveAsFavorite(EXPRESS.path)
  await productListPage.open()

  await expect(productListPage.favorite(EXPRESS.name).removeButton).toBeVisible()
})

test('AC-KAT07-2: the product page shows a saved favorite', async ({ productPage }) => {
  await productPage.saveAsFavorite(EXPRESS.path)
  await productPage.open(EXPRESS.path)

  await expect(productPage.favorite.removeButton).toBeVisible()
})

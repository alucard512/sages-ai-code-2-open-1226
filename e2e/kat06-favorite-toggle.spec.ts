// Acceptance criteria from docs/spec/zmiany/ulubione.md (KAT-06: add and remove a favorite)
import { expect, test } from './fixtures'
import { EXPRESS } from './helpers'

test.use({ role: 'client', cleanFavorites: true })

test('AC-KAT06-1: the heart on the product list adds a favorite', async ({ productListPage, favoritesPage }) => {
  await productListPage.open()
  await productListPage.favorite(EXPRESS.name).add()

  await expect(productListPage.favorite(EXPRESS.name).removeButton).toBeVisible()
  await favoritesPage.open()
  await expect(favoritesPage.item(EXPRESS.name)).toBeVisible()
})

test('AC-KAT06-2: the heart on the product page adds a favorite', async ({ productPage, favoritesPage }) => {
  await productPage.saveAsFavorite(EXPRESS.path)

  await expect(productPage.favorite.removeButton).toBeVisible()
  await favoritesPage.open()
  await expect(favoritesPage.item(EXPRESS.name)).toBeVisible()
})

test('AC-KAT06-3: the heart on the home page adds a favorite', async ({ homePage, favoritesPage }) => {
  await homePage.open()
  await homePage.favorite(EXPRESS.name).add()

  await expect(homePage.favorite(EXPRESS.name).removeButton).toBeVisible()
  await favoritesPage.open()
  await expect(favoritesPage.item(EXPRESS.name)).toBeVisible()
})

test('AC-KAT06-4: the heart on the product list removes a favorite', async ({ productPage, productListPage, favoritesPage }) => {
  await productPage.saveAsFavorite(EXPRESS.path)
  await productListPage.open()
  await productListPage.favorite(EXPRESS.name).remove()

  await expect(productListPage.favorite(EXPRESS.name).addButton).toBeVisible()
  await favoritesPage.open()
  await expect(favoritesPage.item(EXPRESS.name)).toHaveCount(0)
})

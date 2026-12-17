// Acceptance criteria from docs/spec/zmiany/ulubione.md (KON-10: a client sees own favorites only)
import { expect, test } from './fixtures'
import { EXPRESS } from './helpers'
import { FavoritesPage } from './pages/favorites-page'
import { LoginPage } from './pages/login-page'
import { ProductPage } from './pages/product-page'

test.use({ role: 'client', cleanFavorites: true })

test('AC-KON10-1: another client does not see the favorite', async ({ productPage, otherPage, secondClient }) => {
  await productPage.saveAsFavorite(EXPRESS.path)
  await new LoginPage(otherPage).logIn(secondClient)
  const otherFavorites = new FavoritesPage(otherPage)
  await otherFavorites.open()

  await expect(otherFavorites.emptyMessage).toBeVisible()
})

test('AC-KON10-2: removal by another client keeps the favorite', async ({ productPage, favoritesPage, otherPage, secondClient }) => {
  await productPage.saveAsFavorite(EXPRESS.path)
  await new LoginPage(otherPage).logIn(secondClient)
  const otherProductPage = new ProductPage(otherPage, 'client')
  await otherProductPage.saveAsFavorite(EXPRESS.path)
  await otherProductPage.favorite.remove()
  await favoritesPage.open()

  await expect(favoritesPage.item(EXPRESS.name)).toBeVisible()
})

// Acceptance criteria from docs/spec/zmiany/ulubione.md (KON-09: favorites belong to the account)
import { testDb } from './db'
import { expect, test } from './fixtures'
import { CLIENT, EXPRESS } from './helpers'
import { FavoritesPage } from './pages/favorites-page'
import { LoginPage } from './pages/login-page'

test.use({ role: 'client', cleanFavorites: true })

test('AC-KON09-1: a favorite is stored and survives logout', async ({ productPage, loginPage, favoritesPage }) => {
  await productPage.saveAsFavorite(EXPRESS.path)
  expect(testDb.hasFavorite(CLIENT.email, EXPRESS.id)).toBe(true)
  await loginPage.logOut()
  await loginPage.logIn(CLIENT)
  await favoritesPage.open()

  await expect(favoritesPage.item(EXPRESS.name)).toBeVisible()
})

test('AC-KON09-2: a favorite saved elsewhere shows in another browser', async ({ otherPage }) => {
  testDb.addFavorite(CLIENT.email, EXPRESS.id)
  await new LoginPage(otherPage).logIn(CLIENT)
  const favorites = new FavoritesPage(otherPage)
  await favorites.open()

  await expect(favorites.item(EXPRESS.name)).toBeVisible()
})

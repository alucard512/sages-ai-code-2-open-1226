import { test as base, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { testDb } from './db'
import { CLIENT, EXPRESS, POWERBANK, type Role } from './helpers'
import { CartPage } from './pages/cart-page'
import { FavoritesPage } from './pages/favorites-page'
import { HomePage } from './pages/home-page'
import { LoginPage } from './pages/login-page'
import { ProductListPage } from './pages/product-list-page'
import { ProductPage } from './pages/product-page'

type Fixtures = {
  role: Role
  cleanFavorites: boolean
  favoritesPage: FavoritesPage
  homePage: HomePage
  loginPage: LoginPage
  cartPage: CartPage
  productPage: ProductPage
  productListPage: ProductListPage
  // A second browser with its own session
  otherPage: Page
  // A new activated account, different from the seeded client
  secondClient: { email: string; password: string }
  // Changes a price in the test database and restores it after the test
  changePrice: (productId: string, price: number) => void
}

export const test = base.extend<Fixtures>({
  // Choose with test.use({ role: 'client' })
  role: ['guest', { option: true }],

  // Choose with test.use({ cleanFavorites: true }); needs role: 'client'
  cleanFavorites: [false, { option: true }],

  // A client starts logged in with an empty cart
  page: async ({ page, role, cleanFavorites }, provide) => {
    if (role === 'client') {
      // Built here: the page object fixtures depend on this one
      await new LoginPage(page).logIn(CLIENT)
      await new CartPage(page).empty()
    }
    if (cleanFavorites) {
      const productPage = new ProductPage(page, role)
      for (const product of [EXPRESS, POWERBANK]) await productPage.dropFromFavorites(product.path)
    }
    await provide(page)
  },

  otherPage: async ({ browser }, provide) => {
    const context = await browser.newContext()
    await provide(await context.newPage())
    await context.close()
  },
  secondClient: async ({ request }, provide) => {
    const account = { email: `second-${randomUUID()}@example.com`, password: 'Test1234!' }
    const response = await request.post('/api/auth/register', {
      data: { name: 'Anna Druga', ...account, confirmPassword: account.password },
    })
    if (!response.ok()) throw new Error(`Registration failed: ${response.status()}`)
    testDb.activate(account.email)
    await provide(account)
  },
  changePrice: async ({}, provide) => {
    const originals = new Map<string, number>()
    await provide((productId, price) => {
      if (!originals.has(productId)) originals.set(productId, testDb.price(productId))
      testDb.setPrice(productId, price)
    })
    for (const [productId, price] of originals) testDb.setPrice(productId, price)
  },

  loginPage: async ({ page }, provide) => {
    await provide(new LoginPage(page))
  },
  favoritesPage: async ({ page }, provide) => {
    await provide(new FavoritesPage(page))
  },
  homePage: async ({ page }, provide) => {
    await provide(new HomePage(page))
  },
  cartPage: async ({ page }, provide) => {
    await provide(new CartPage(page))
  },
  productPage: async ({ page, role }, provide) => {
    await provide(new ProductPage(page, role))
  },
  productListPage: async ({ page, role }, provide) => {
    await provide(new ProductListPage(page, role))
  },
})

export { expect } from '@playwright/test'

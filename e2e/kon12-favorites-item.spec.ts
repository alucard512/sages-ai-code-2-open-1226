// Acceptance criteria from docs/spec/zmiany/ulubione.md (KON-12: what a list item shows)
import { expect, test } from './fixtures'
import { EXPRESS } from './helpers'

test.use({ role: 'client', cleanFavorites: true })

test('AC-KON12-1: a list item shows the product and links to it', async ({ page, productPage, favoritesPage }) => {
  await productPage.saveAsFavorite(EXPRESS.path)
  await favoritesPage.open()

  const item = favoritesPage.item(EXPRESS.name)
  await expect(item.getByRole('img', { name: EXPRESS.name })).toBeVisible()
  await expect(item).toContainText(EXPRESS.price)

  await favoritesPage.nameLink(EXPRESS.name).click()
  await expect(page).toHaveURL(EXPRESS.path)
})

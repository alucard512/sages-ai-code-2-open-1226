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

test('AC-KON12-2: the list shows the current price', async ({ productPage, favoritesPage, changePrice }) => {
  await productPage.saveAsFavorite(EXPRESS.path)
  changePrice(EXPRESS.id, 17999)
  await favoritesPage.open()

  await expect(favoritesPage.item(EXPRESS.name)).toContainText('179,99 zł')
})

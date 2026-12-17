// Acceptance criteria from docs/spec/zmiany/ulubione.md (KON-11: newest favorite first)
import { expect, test } from './fixtures'
import { EXPRESS, POWERBANK } from './helpers'

test.use({ role: 'client', cleanFavorites: true })

test('AC-KON11-1: the list shows the newest favorite first', async ({ productPage, favoritesPage }) => {
  await productPage.saveAsFavorite(EXPRESS.path)
  await productPage.saveAsFavorite(POWERBANK.path)
  await favoritesPage.openFromAccountMenu()

  await expect(favoritesPage.itemNames).toHaveText([POWERBANK.name, EXPRESS.name])
})

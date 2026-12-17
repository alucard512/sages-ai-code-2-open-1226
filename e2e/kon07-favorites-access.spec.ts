// Acceptance criteria from docs/spec/zmiany/ulubione.md (KON-07: the account requires login)
import { expect, test } from './fixtures'
import { CLIENT } from './helpers'

test('AC-KON07-3: a guest logs in and lands on the favorites list', async ({ page, loginPage, favoritesPage }) => {
  await page.goto('/account/favorites')
  await expect(page).toHaveURL(/\/login\?next=/)
  await loginPage.submitCredentials(CLIENT)

  await expect(favoritesPage.heading).toBeVisible()
})

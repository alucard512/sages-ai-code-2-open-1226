import { expect, type Locator, type Page } from '@playwright/test'
import { FavoriteButton } from './favorite-button'

export class FavoritesPage {
  readonly page: Page
  readonly heading: Locator
  readonly menuLink: Locator
  readonly items: Locator
  readonly itemNames: Locator
  readonly emptyMessage: Locator
  readonly shopLink: Locator

  constructor(page: Page) {
    this.page = page
    this.heading = page.getByRole('heading', { level: 1, name: 'Ulubione' })
    this.menuLink = page.getByRole('link', { name: 'Ulubione' })
    this.items = page.getByRole('article')
    this.itemNames = this.items.getByRole('heading')
    this.emptyMessage = page.getByText('Nie masz jeszcze ulubionych produktów.')
    this.shopLink = page.getByRole('link', { name: 'Przejdź do sklepu →' })
  }

  item(productName: string) {
    return this.page.getByRole('article', { name: productName })
  }

  nameLink(productName: string) {
    return this.item(productName).getByRole('heading').getByRole('link')
  }

  favorite(productName: string) {
    return new FavoriteButton(this.item(productName))
  }

  async open() {
    await this.page.goto('/account/favorites')
    await expect(this.heading).toBeVisible()
  }

  async openFromAccountMenu() {
    await this.page.goto('/account/profile')
    await this.menuLink.click()
    await expect(this.heading).toBeVisible()
  }
}

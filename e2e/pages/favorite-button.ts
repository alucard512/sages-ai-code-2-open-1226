import { expect, type Locator, type Page } from '@playwright/test'

// Heart toggle shown on a product card and on the product page
export class FavoriteButton {
  readonly addButton: Locator
  readonly removeButton: Locator

  constructor(root: Page | Locator) {
    this.addButton = root.getByRole('button', { name: 'Dodaj do ulubionych' })
    this.removeButton = root.getByRole('button', { name: 'Usuń z ulubionych' })
  }

  // The button switches its name only after the change is saved
  async add() {
    await expect(this.addButton).toBeEnabled()
    await this.addButton.click()
    await expect(this.removeButton).toBeVisible()
  }

  async remove() {
    await expect(this.removeButton).toBeEnabled()
    await this.removeButton.click()
    await expect(this.addButton).toBeVisible()
  }
}

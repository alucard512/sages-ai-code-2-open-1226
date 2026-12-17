import { expect, type Locator, type Page } from '@playwright/test'
import { addToCart, PRODUCT, type Role } from '../helpers'
import { FavoriteButton } from './favorite-button'

export class ProductPage {
  readonly page: Page
  readonly role: Role
  readonly quantity: Locator
  readonly quantityOptions: Locator
  readonly addButton: Locator
  readonly favorite: FavoriteButton

  constructor(page: Page, role: Role) {
    this.page = page
    this.role = role
    this.quantity = page.getByLabel('Ilość:')
    this.quantityOptions = this.quantity.getByRole('option')
    this.addButton = page.getByRole('button', { name: 'Dodaj do koszyka' })
    this.favorite = new FavoriteButton(page)
  }

  async open(path = PRODUCT.path) {
    await this.page.goto(path)
  }

  async saveAsFavorite(path: string) {
    await this.open(path)
    await this.favorite.add()
  }

  // Cleanup: does nothing when the product is not a favorite
  async dropFromFavorites(path: string) {
    await this.open(path)
    await expect(this.page.getByRole('heading', { level: 1 })).toBeVisible()
    if (await this.favorite.removeButton.count()) await this.favorite.remove()
  }

  async add(quantity: number) {
    // Disabled until the app is ready; a quantity selected earlier could be lost
    await expect(this.addButton).toBeEnabled()
    await this.quantity.selectOption(String(quantity))
    await addToCart(this.page, this.role, this.addButton)
  }
}

import type { Page } from '@playwright/test'
import { FavoriteButton } from './favorite-button'

export class HomePage {
  readonly page: Page

  constructor(page: Page) {
    this.page = page
  }

  async open() {
    await this.page.goto('/')
  }

  favorite(productName: string) {
    return new FavoriteButton(this.page.getByRole('article', { name: productName }))
  }
}

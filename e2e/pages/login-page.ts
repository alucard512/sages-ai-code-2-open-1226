import { expect, type Locator, type Page } from '@playwright/test'

export class LoginPage {
  readonly page: Page
  readonly email: Locator
  readonly password: Locator
  readonly submit: Locator

  constructor(page: Page) {
    this.page = page
    this.email = page.getByLabel('E-mail')
    this.password = page.getByLabel('Hasło')
    this.submit = page.getByRole('button', { name: 'Zaloguj się' })
  }

  async open() {
    await this.page.goto('/login')
    // Disabled until hydration: typing and submitting earlier would bypass React
    await expect(this.submit).toBeEnabled()
  }

  async logIn(account: { email: string; password: string }) {
    await this.open()
    await this.submitCredentials(account)
    await this.page.waitForURL('/')
  }

  async logOut() {
    await this.page.getByRole('button', { name: 'Wyloguj' }).click()
    await this.page.waitForURL('/login')
  }

  // For a login page reached by a redirect; the target address is up to the caller
  async submitCredentials(account: { email: string; password: string }) {
    await expect(this.submit).toBeEnabled()
    await this.email.fill(account.email)
    await this.password.fill(account.password)
    await this.submit.click()
  }
}

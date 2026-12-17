// Direct access to the disposable test database built by start-server.mjs, for setup and
// storage checks only. Never point it at workshop.db.
import Database from 'better-sqlite3'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'

const FILE = resolve(__dirname, '..', '.workshop', 'integration.db')

function run<T>(work: (db: Database.Database) => T): T {
  const db = new Database(FILE, { fileMustExist: true })
  try {
    return work(db)
  } finally {
    db.close()
  }
}

const userIdByEmail = 'SELECT id FROM "User" WHERE email = ?'

export const testDb = {
  hasFavorite(email: string, productId: string) {
    const sql = `SELECT 1 FROM "Favorite" WHERE userId = (${userIdByEmail}) AND productId = ?`
    return run((db) => db.prepare(sql).get(email, productId) !== undefined)
  },
  // Ensures the favorite exists, whatever an earlier test left behind
  addFavorite(email: string, productId: string) {
    const sql = `INSERT OR IGNORE INTO "Favorite" (id, userId, productId) VALUES (?, (${userIdByEmail}), ?)`
    run((db) => db.prepare(sql).run(randomUUID(), email, productId))
  },
  activate(email: string) {
    run((db) => db.prepare('UPDATE "User" SET emailVerified = 1 WHERE email = ?').run(email))
  },
  price(productId: string) {
    return run((db) => (db.prepare('SELECT price FROM "Product" WHERE id = ?').get(productId) as { price: number }).price)
  },
  setPrice(productId: string, price: number) {
    run((db) => db.prepare('UPDATE "Product" SET price = ? WHERE id = ?').run(price, productId))
  },
}

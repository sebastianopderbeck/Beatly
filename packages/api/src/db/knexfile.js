import { dirname, resolve } from 'path'
import { fileURLToPath } from 'url'
import { env } from '../config/env.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

export default {
  client: 'pg',
  connection: env.databaseUrl,
  migrations: {
    directory: resolve(__dirname, 'migrations'),
    tableName: 'knex_migrations',
  },
  seeds: {
    directory: resolve(__dirname, 'seeds'),
  },
  pool: {
    min: 2,
    max: 10,
  },
}

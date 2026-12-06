import { env } from '../config/env.js'
import { createLocalDriver } from './local.driver.js'

export const storage = createLocalDriver({ root: env.storageDir })

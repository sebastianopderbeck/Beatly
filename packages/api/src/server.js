import { createApp } from './app.js'
import { env } from './config/env.js'

const app = createApp()

app.listen(env.port, () => {
  console.warn(`API running on http://localhost:${env.port}`)
  console.warn(`Environment: ${env.nodeEnv}`)
})

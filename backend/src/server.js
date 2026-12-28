// src/server.js — process entry point: connect, listen, shut down cleanly.
import app from './app.js'
import { checkIndexes, connectDB, disconnectDB } from './config/db.js'
import { emailEnabled, env, isProd } from './config/env.js'
import { startReminders } from './services/reminder.service.js'

const start = async () => {
  // Connect before listening so the first request never races the connection.
  await connectDB()
  checkIndexes() // only reports, so visitors don't wait for it

  const server = app.listen(env.PORT, () => {
    console.log(`\n🎬 Prince White Photography Studio API`)
    console.log(`   Listening on port ${env.PORT}`)
    console.log(`   Environment: ${env.NODE_ENV}\n`)
  })

  // Production only: a developer's .env can point at the live database, and a laptop
  // must never email the studio's clients.
  if (isProd && emailEnabled) startReminders()

  // Render sends SIGTERM on deploy and on scale-down; finish in-flight requests
  // and close the DB connection instead of dropping them.
  const shutdown = (signal) => {
    console.log(`\n${signal} received — shutting down gracefully…`)

    const forceExit = setTimeout(() => {
      console.error('Shutdown timed out — forcing exit.')
      process.exit(1)
    }, 10_000)
    forceExit.unref()

    server.close(async () => {
      await disconnectDB()
      console.log('Closed out remaining connections.')
      process.exit(0)
    })
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT', () => shutdown('SIGINT'))

  process.on('unhandledRejection', (reason) => {
    console.error('Unhandled promise rejection:', reason)
  })
}

start().catch((err) => {
  console.error('❌ Failed to start server:', err)
  process.exit(1)
})

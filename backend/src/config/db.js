// src/config/db.js — single shared Mongoose connection.
import mongoose from 'mongoose'
import { env, isProd } from './env.js'

// Return plain `id` strings (not ObjectIds) and drop mongo internals from every
// response body, so the API surface stays the same shape the frontend expects.
mongoose.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret._id?.toString?.() ?? ret._id
    delete ret._id
    return ret
  },
})

mongoose.set('strictQuery', true)
if (!isProd) mongoose.set('debug', false)

export const connectDB = async () => {
  mongoose.connection.on('error', (err) => console.error('MongoDB error:', err.message))
  mongoose.connection.on('disconnected', () => console.warn('⚠️  MongoDB disconnected'))

  await mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10_000,
    maxPoolSize: 10,
    retryWrites: true,
  })

  console.log(`🍃 MongoDB connected → ${mongoose.connection.name}`)
  return mongoose.connection
}

/**
 * Mongoose builds the indexes itself but says nothing when one fails, and some of them
 * are rules, such as "no hour is booked twice". So the log says how it went.
 */
export const checkIndexes = async () => {
  const models = Object.values(mongoose.models)
  const results = await Promise.allSettled(models.map((model) => model.init()))

  const failed = results.flatMap(({ reason }, i) =>
    // MongoDB's message ends with the clashing values, which can be a client's details.
    reason ? [`${models[i].modelName}: ${reason.message.split(' dup key:')[0]}`] : [],
  )
  for (const line of failed) console.error(`❌ Index not built → ${line}`)
  if (!failed.length) console.log('🔒 All database indexes are in place')

  return failed
}

export const disconnectDB = () => mongoose.disconnect()

export default mongoose

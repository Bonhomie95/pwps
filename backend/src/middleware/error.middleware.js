// src/middleware/error.middleware.js
import { isProd } from '../config/env.js'
import ApiError from '../utils/ApiError.js'

export const notFound = (req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` })
}

/** Translate the errors Mongoose throws into the status the client should see. */
const normalise = (err) => {
  if (err instanceof ApiError) return err

  if (err?.name === 'ValidationError' && err.errors) {
    const details = Object.entries(err.errors).map(([field, e]) => ({ field, message: e.message }))
    return ApiError.unprocessable('Validation failed', details)
  }

  if (err?.name === 'CastError') {
    return ApiError.badRequest(`Invalid value for "${err.path}"`)
  }

  // Duplicate key on a unique index.
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern ?? {}).join(', ') || 'value'
    return ApiError.conflict(`That ${field} is already taken`)
  }

  if (err?.type === 'entity.too.large') {
    return new ApiError(413, 'Payload too large')
  }

  return null
}

// Express identifies error middleware by its four-argument signature.
export const errorHandler = (err, req, res, next) => {
  const known = normalise(err)

  if (!known) {
    console.error(`💥 ${req.method} ${req.originalUrl}`, err)
    return res.status(500).json({
      error: isProd ? 'Something went wrong. Please try again.' : err.message,
      ...(isProd ? {} : { stack: err.stack }),
    })
  }

  if (known.statusCode >= 500) console.error(`💥 ${req.method} ${req.originalUrl}`, err)

  return res.status(known.statusCode).json({
    error: known.message,
    ...(known.details ? { details: known.details } : {}),
  })
}

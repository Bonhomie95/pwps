// src/middleware/auth.middleware.js
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { User } from '../models/index.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'

const bearerToken = (req) => {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return null
  return header.slice('Bearer '.length).trim() || null
}

const userFromToken = async (token) => {
  const decoded = jwt.verify(token, env.JWT_SECRET)
  // passwordHash is `select: false`, so req.user never carries the hash.
  return User.findById(decoded.userId)
}

export const authenticate = asyncHandler(async (req, res, next) => {
  const token = bearerToken(req)
  if (!token) throw ApiError.unauthorized()

  let user
  try {
    user = await userFromToken(token)
  } catch (err) {
    if (err.name === 'TokenExpiredError') throw ApiError.unauthorized('Token expired')
    throw ApiError.unauthorized('Invalid token')
  }

  if (!user) throw ApiError.unauthorized('User not found')
  req.user = user
  next()
})

export const requireAdmin = (req, res, next) => {
  if (req.user?.role !== 'ADMIN') return next(ApiError.forbidden('Admin access required'))
  next()
}

/** Attaches req.user when a valid token is present; never rejects the request. */
export const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = bearerToken(req)
  if (token) {
    try {
      req.user = (await userFromToken(token)) ?? undefined
    } catch {
      // An invalid token on a public route is simply treated as "not logged in".
    }
  }
  next()
})

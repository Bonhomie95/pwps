// src/controllers/auth.controller.js
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { User } from '../models/index.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'

const BCRYPT_ROUNDS = 12

const generateToken = (userId) =>
  jwt.sign({ userId: userId.toString() }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN })

/** A user document as the client should see it — never includes the hash. */
const publicUser = (user) => {
  const { passwordHash: _hash, ...safe } = user.toJSON()
  return safe
}

export const register = asyncHandler(async (req, res) => {
  const { email, password, firstName, lastName, phone } = req.body

  const exists = await User.exists({ email })
  if (exists) throw ApiError.conflict('Email already registered')

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
  const user = await User.create({
    email,
    passwordHash,
    firstName,
    lastName,
    phone: phone || null,
    isVerified: true,
  })

  res.status(201).json({ user: publicUser(user), token: generateToken(user._id) })
})

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body

  const user = await User.findOne({ email }).select('+passwordHash')
  // Compare against a dummy hash when the user is missing so that a wrong email
  // and a wrong password take the same amount of time.
  const hash = user?.passwordHash ?? '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidin'
  const valid = await bcrypt.compare(password, hash)

  if (!user || !valid) throw ApiError.unauthorized('Invalid email or password')

  res.json({ user: publicUser(user), token: generateToken(user._id) })
})

export const getProfile = asyncHandler(async (req, res) => {
  res.json({ user: publicUser(req.user) })
})

export const updateProfile = asyncHandler(async (req, res) => {
  const { firstName, lastName, phone } = req.body

  const user = await User.findByIdAndUpdate(
    req.user._id,
    // Only touch fields the client actually sent.
    Object.fromEntries(
      Object.entries({ firstName, lastName, phone }).filter(([, v]) => v !== undefined),
    ),
    { returnDocument: 'after', runValidators: true },
  )
  if (!user) throw ApiError.notFound('User not found')

  res.json({ user: publicUser(user) })
})

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body

  if (!newPassword || newPassword.length < 8) {
    throw ApiError.badRequest('New password must be at least 8 characters')
  }

  // req.user comes from the auth middleware without the hash, so re-read it.
  const user = await User.findById(req.user._id).select('+passwordHash')
  if (!user) throw ApiError.notFound('User not found')

  const valid = await bcrypt.compare(currentPassword ?? '', user.passwordHash)
  if (!valid) throw ApiError.badRequest('Current password is incorrect')

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS)
  await user.save()

  res.json({ message: 'Password updated successfully' })
})

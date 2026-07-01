// src/controllers/auth.controller.js
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { validationResult } from 'express-validator'
import prisma from '../config/db.js'

const generateToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' })

export const register = async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() })

  const { email, password, firstName, lastName, phone } = req.body
  try {
    const exists = await prisma.user.findUnique({ where: { email } })
    if (exists) return res.status(409).json({ error: 'Email already registered' })

    const passwordHash = await bcrypt.hash(password, 12)
    const user = await prisma.user.create({
      data: { email, passwordHash, firstName, lastName, phone, isVerified: true },
      select: { id: true, email: true, firstName: true, lastName: true, phone: true, role: true, createdAt: true },
    })
    const token = generateToken(user.id)
    res.status(201).json({ user, token })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Registration failed' })
  }
}

export const login = async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() })

  const { email, password } = req.body
  try {
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) return res.status(401).json({ error: 'Invalid email or password' })

    const valid = await bcrypt.compare(password, user.passwordHash)
    if (!valid) return res.status(401).json({ error: 'Invalid email or password' })

    const token = generateToken(user.id)
    const { passwordHash, ...safeUser } = user
    res.json({ user: safeUser, token })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Login failed' })
  }
}

export const getProfile = async (req, res) => {
  const { passwordHash, ...safeUser } = req.user
  res.json({ user: safeUser })
}

export const updateProfile = async (req, res) => {
  const { firstName, lastName, phone } = req.body
  try {
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { firstName, lastName, phone },
      select: { id: true, email: true, firstName: true, lastName: true, phone: true, role: true },
    })
    res.json({ user })
  } catch (err) {
    res.status(500).json({ error: 'Update failed' })
  }
}

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body
  try {
    const valid = await bcrypt.compare(currentPassword, req.user.passwordHash)
    if (!valid) return res.status(400).json({ error: 'Current password is incorrect' })

    const passwordHash = await bcrypt.hash(newPassword, 12)
    await prisma.user.update({ where: { id: req.user.id }, data: { passwordHash } })
    res.json({ message: 'Password updated successfully' })
  } catch (err) {
    res.status(500).json({ error: 'Password change failed' })
  }
}

// src/controllers/delivery.controller.js — private galleries for finished photos.
import { Delivery } from '../models/index.js'
import {
  deliveryFolder, destroyAsset, destroyDelivery, privatePhotoUrls, signPrivateUpload,
} from '../services/cloudinary.service.js'
import { deliveryUrl, sendDelivery } from '../services/notification.service.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'

const isExpired = ({ expiresAt }) => Boolean(expiresAt && expiresAt <= new Date())

/** Several upload at once, so they arrive in any order: file names put them back in theirs. */
const photosOf = (delivery) =>
  delivery.photos
    .map((photo) => ({
      id: photo.id, name: `${photo.name}.${photo.format}`,
      width: photo.width, height: photo.height, bytes: photo.bytes,
      ...privatePhotoUrls(photo),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))

// ─── CLIENT ──────────────────────────────────────────────────────────────────
const MAX_TRIES = 5
const LOCK_MINUTES = 15
const UNKNOWN_LINK = 'This link is not valid. Please check it, or ask the studio for a new one.'

/** Asked before the code, so it says nothing about whose photos these are. */
export const getDeliveryStatus = asyncHandler(async (req, res) => {
  const delivery = await Delivery.findOne({ token: req.params.token }).select('expiresAt')
  if (!delivery) throw ApiError.notFound(UNKNOWN_LINK)
  res.json({ expired: isExpired(delivery) })
})

export const openDelivery = asyncHandler(async (req, res) => {
  const { token } = req.params
  const lockEnds = new Date(Date.now() - LOCK_MINUTES * 60 * 1000)
  await Delivery.updateOne({ token, lastTryAt: { $lt: lockEnds } }, { $set: { failedTries: 0 } })

  // Counted against the gallery rather than the visitor's address, and before the code is
  // looked at, so neither many devices nor a burst of guesses gets more than five tries.
  const delivery = await Delivery.findOneAndUpdate(
    { token, failedTries: { $lt: MAX_TRIES } },
    { $inc: { failedTries: 1 }, $set: { lastTryAt: new Date() } },
    { returnDocument: 'after' },
  )
  if (!delivery) {
    if (!(await Delivery.exists({ token }))) throw ApiError.notFound(UNKNOWN_LINK)
    throw new ApiError(429, `Too many wrong codes. Please try again in ${LOCK_MINUTES} minutes.`)
  }
  if (isExpired(delivery)) {
    throw new ApiError(410, 'This link has expired. Please contact the studio.')
  }
  // 403, never 401: the website signs people out when it sees a 401.
  if (req.body.code !== delivery.code) {
    throw ApiError.forbidden('That code is not right. Please check it and try again.')
  }

  await Delivery.updateOne({ _id: delivery._id }, { $set: { failedTries: 0, openedAt: new Date() } })

  res.json({
    delivery: {
      title: delivery.title,
      clientName: delivery.clientName,
      expiresAt: delivery.expiresAt,
      photos: photosOf(delivery),
    },
  })
})

// ─── ADMIN ───────────────────────────────────────────────────────────────────
const adminView = (delivery) => {
  const {
    id, title, clientName, clientEmail, clientPhone, code, expiresAt, openedAt, createdAt, photos,
  } = delivery.toJSON()

  return {
    id, title, clientName, clientEmail, clientPhone, code, expiresAt, openedAt, createdAt,
    link: deliveryUrl(delivery),
    expired: isExpired(delivery),
    photoCount: photos.length,
    totalBytes: photos.reduce((sum, photo) => sum + photo.bytes, 0),
  }
}

const findDelivery = async (id) => {
  const delivery = await Delivery.findById(id)
  if (!delivery) throw ApiError.notFound('Gallery not found')
  return delivery
}

/** "2027-01-31" stays open until that day ends in Lagos; blank never expires. */
const fields = ({ title, clientName, clientEmail, clientPhone, expiresOn }) => ({
  title,
  clientName,
  clientEmail: clientEmail || null,
  clientPhone: clientPhone || null,
  expiresAt: expiresOn ? new Date(`${expiresOn}T23:59:59+01:00`) : null,
})

export const getDeliveries = asyncHandler(async (req, res) => {
  const deliveries = await Delivery.find().sort({ createdAt: -1 })
  res.json({ deliveries: deliveries.map(adminView) })
})

export const getDelivery = asyncHandler(async (req, res) => {
  const delivery = await findDelivery(req.params.id)
  res.json({ delivery: { ...adminView(delivery), photos: photosOf(delivery) } })
})

export const createDelivery = asyncHandler(async (req, res) => {
  const delivery = await Delivery.create(fields(req.body))
  res.status(201).json({ delivery: adminView(delivery) })
})

export const updateDelivery = asyncHandler(async (req, res) => {
  const delivery = await findDelivery(req.params.id)
  await delivery.set(fields(req.body)).save()
  res.json({ delivery: adminView(delivery) })
})

export const startUpload = asyncHandler(async (req, res) => {
  const delivery = await findDelivery(req.params.id)
  res.json(signPrivateUpload(delivery.id))
})

/** Records a photo the browser has finished sending to Cloudinary. */
export const addPhoto = asyncHandler(async (req, res) => {
  const { publicId, version, format, name, bytes, width, height } = req.body
  if (!publicId.startsWith(deliveryFolder(req.params.id))) {
    throw ApiError.badRequest('That photo belongs to another gallery')
  }

  const photo = {
    publicId, version, format, bytes, width, height,
    // The name ends up inside a web address, so keep to characters that are safe there.
    name: name.replace(/\.[^.]*$/, '').replace(/[^\w-]+/g, '_').slice(0, 80) || 'photo',
  }
  const delivery = await Delivery.findByIdAndUpdate(
    req.params.id,
    { $push: { photos: photo } },
    { returnDocument: 'after', runValidators: true },
  )
  if (!delivery) throw ApiError.notFound('Gallery not found')

  res.status(201).json({ photoCount: delivery.photos.length })
})

export const removePhoto = asyncHandler(async (req, res) => {
  const delivery = await findDelivery(req.params.id)
  const photo = delivery.photos.id(req.params.photoId)
  if (!photo) throw ApiError.notFound('Photo not found')

  // The file first: if that fails, the photo stays listed instead of using space unseen.
  await destroyAsset(photo.publicId, { type: 'authenticated' })
  await Delivery.updateOne({ _id: delivery._id }, { $pull: { photos: { _id: photo._id } } })
  res.json({ message: 'Photo deleted' })
})

export const deleteDelivery = asyncHandler(async (req, res) => {
  const delivery = await findDelivery(req.params.id)
  await destroyDelivery(delivery.id, delivery.photos.map((photo) => photo.publicId))
  await delivery.deleteOne()
  res.json({ message: 'Gallery deleted' })
})

export const emailDelivery = asyncHandler(async (req, res) => {
  const delivery = await findDelivery(req.params.id)
  if (!delivery.clientEmail) throw ApiError.badRequest('Add the client’s email address first')
  res.json({ sent: await sendDelivery(delivery) })
})

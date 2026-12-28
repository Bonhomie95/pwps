// src/controllers/gallery.controller.js
import mongoose from 'mongoose'
import slugify from 'slugify'
import { Category, MediaItem } from '../models/index.js'
import { deriveThumbnail, destroyAsset, uploadBuffer } from '../services/cloudinary.service.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'

const toSlug = (name) => slugify(name, { lower: true, strict: true })

/**
 * Attach `mediaCount` and a cover to categories with a single grouped query, rather than
 * one query per category. The cover is whatever the gallery shows first, so it never
 * points at a deleted picture.
 */
const withMediaCounts = async (categories) => {
  if (!categories.length) return []

  const groups = await MediaItem.aggregate([
    { $match: { category: { $in: categories.map((c) => c._id) } } },
    { $sort: { category: 1, isFeatured: -1, sortOrder: 1, createdAt: -1 } },
    { $group: { _id: '$category', count: { $sum: 1 }, cover: { $first: '$thumbnailUrl' } } },
  ])
  const groupBy = new Map(groups.map((g) => [g._id.toString(), g]))

  return categories.map((category) => {
    const group = groupBy.get(category._id.toString())
    return {
      ...category.toJSON(),
      mediaCount: group?.count ?? 0,
      coverImage: category.coverImage ?? group?.cover ?? null,
    }
  })
}

// ─── PUBLIC ──────────────────────────────────────────────────────────────────
export const getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 })
  res.json({ categories: await withMediaCounts(categories) })
})

export const getCategoryWithMedia = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ slug: req.params.slug })
  if (!category) throw ApiError.notFound('Category not found')

  const media = await MediaItem.find({ category: category._id }).sort({
    isFeatured: -1,
    sortOrder: 1,
    createdAt: -1,
  })

  res.json({ category: { ...category.toJSON(), media: media.map((m) => m.toJSON()) } })
})

export const getFeaturedMedia = asyncHandler(async (req, res) => {
  const media = await MediaItem.find({ isFeatured: true })
    .populate('category')
    .sort({ sortOrder: 1, createdAt: -1 })
    .limit(20)

  res.json({ media: media.map((m) => m.toJSON()) })
})

// ─── ADMIN: MEDIA ────────────────────────────────────────────────────────────
export const uploadMedia = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('No file provided')

  const { categoryId, caption, altText, isFeatured, sortOrder } = req.body
  if (!mongoose.isValidObjectId(categoryId)) throw ApiError.badRequest('Invalid category')

  const category = await Category.findById(categoryId)
  if (!category) throw ApiError.notFound('Category not found')

  const isVideo = req.file.mimetype.startsWith('video')
  const result = await uploadBuffer(req.file.buffer, { mimetype: req.file.mimetype })

  let mediaItem
  try {
    mediaItem = await MediaItem.create({
      category: category._id,
      type: isVideo ? 'VIDEO' : 'IMAGE',
      cloudinaryId: result.public_id,
      url: result.secure_url,
      thumbnailUrl: deriveThumbnail(result.secure_url, isVideo),
      caption: caption || null,
      altText: altText || null,
      isFeatured: isFeatured === 'true' || isFeatured === true,
      sortOrder: Number.parseInt(sortOrder, 10) || 0,
    })
  } catch (err) {
    // Don't leave an orphaned asset in Cloudinary if the DB write fails.
    await destroyAsset(result.public_id, { isVideo }).catch(() => {})
    throw err
  }

  await mediaItem.populate('category')
  res.status(201).json({ mediaItem: mediaItem.toJSON() })
})

export const updateMedia = asyncHandler(async (req, res) => {
  const { caption, altText, isFeatured, sortOrder } = req.body

  const update = {}
  if (caption !== undefined) update.caption = caption
  if (altText !== undefined) update.altText = altText
  if (isFeatured !== undefined) update.isFeatured = isFeatured === 'true' || isFeatured === true
  if (sortOrder !== undefined) update.sortOrder = Number.parseInt(sortOrder, 10) || 0

  const media = await MediaItem.findByIdAndUpdate(req.params.id, update, {
    returnDocument: 'after',
    runValidators: true,
  })
  if (!media) throw ApiError.notFound('Media not found')

  res.json({ media: media.toJSON() })
})

export const deleteMedia = asyncHandler(async (req, res) => {
  const media = await MediaItem.findById(req.params.id)
  if (!media) throw ApiError.notFound('Media not found')

  // Remove the remote asset first; if that fails we keep the record so the
  // orphan stays discoverable rather than silently billing storage forever.
  await destroyAsset(media.cloudinaryId, { isVideo: media.type === 'VIDEO' })
  await media.deleteOne()

  res.json({ message: 'Media deleted' })
})

// ─── ADMIN: CATEGORIES ───────────────────────────────────────────────────────
export const adminGetCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ sortOrder: 1, name: 1 })
  res.json({ categories: await withMediaCounts(categories) })
})

export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, sortOrder } = req.body
  if (!name?.trim()) throw ApiError.badRequest('Category name is required')

  const category = await Category.create({
    name: name.trim(),
    slug: toSlug(name),
    description: description || null,
    sortOrder: Number.parseInt(sortOrder, 10) || 0,
  })

  res.status(201).json({ category: { ...category.toJSON(), mediaCount: 0 } })
})

export const updateCategory = asyncHandler(async (req, res) => {
  const { name, description, sortOrder, isActive, coverImage } = req.body

  const update = {}
  if (name !== undefined) {
    update.name = name
    update.slug = toSlug(name)
  }
  if (description !== undefined) update.description = description
  if (coverImage !== undefined) update.coverImage = coverImage
  if (isActive !== undefined) update.isActive = Boolean(isActive)
  // parseInt(...) || undefined previously turned an explicit 0 into "no change".
  if (sortOrder !== undefined) update.sortOrder = Number.parseInt(sortOrder, 10) || 0

  const category = await Category.findByIdAndUpdate(req.params.id, update, {
    returnDocument: 'after',
    runValidators: true,
  })
  if (!category) throw ApiError.notFound('Category not found')

  res.json({ category: category.toJSON() })
})

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id)
  if (!category) throw ApiError.notFound('Category not found')

  const mediaCount = await MediaItem.countDocuments({ category: category._id })
  if (mediaCount > 0) {
    throw ApiError.conflict(
      `This category still holds ${mediaCount} item(s). Delete or move them first.`,
    )
  }

  await category.deleteOne()
  res.json({ message: 'Category deleted' })
})

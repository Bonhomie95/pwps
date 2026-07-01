// src/controllers/gallery.controller.js
import { v2 as cloudinary } from 'cloudinary'
import slugify from 'slugify'
import prisma from '../config/db.js'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

// ─── CATEGORIES ──────────────────────────────────────────────────────────────
export const getCategories = async (req, res) => {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
    include: { _count: { select: { media: true } } },
  })
  res.json({ categories })
}

export const getCategoryWithMedia = async (req, res) => {
  const { slug } = req.params
  const category = await prisma.category.findUnique({
    where: { slug },
    include: {
      media: {
        orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }],
      },
    },
  })
  if (!category) return res.status(404).json({ error: 'Category not found' })
  res.json({ category })
}

export const getFeaturedMedia = async (req, res) => {
  const media = await prisma.mediaItem.findMany({
    where: { isFeatured: true },
    include: { category: true },
    orderBy: { sortOrder: 'asc' },
    take: 20,
  })
  res.json({ media })
}

// ─── ADMIN: UPLOAD MEDIA ──────────────────────────────────────────────────────
export const uploadMedia = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file provided' })

    const { categoryId, caption, altText, isFeatured, sortOrder } = req.body

    const category = await prisma.category.findUnique({ where: { id: categoryId } })
    if (!category) return res.status(404).json({ error: 'Category not found' })

    // File already uploaded to Cloudinary by multer-storage-cloudinary
    const { public_id, secure_url, resource_type, thumbnail_url } = req.file

    const mediaItem = await prisma.mediaItem.create({
      data: {
        categoryId,
        type: resource_type === 'video' ? 'VIDEO' : 'IMAGE',
        cloudinaryId: public_id,
        url: secure_url,
        thumbnailUrl: thumbnail_url || (resource_type === 'video'
          ? secure_url.replace('/upload/', '/upload/w_400,h_300,c_fill,so_0/').replace(/\.[^.]+$/, '.jpg')
          : secure_url.replace('/upload/', '/upload/w_400,h_300,c_fill/')),
        caption,
        altText,
        isFeatured: isFeatured === 'true',
        sortOrder: parseInt(sortOrder) || 0,
      },
      include: { category: true },
    })

    // Update category cover if none set
    if (!category.coverImage) {
      await prisma.category.update({
        where: { id: categoryId },
        data: { coverImage: secure_url },
      })
    }

    res.status(201).json({ mediaItem })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Upload failed' })
  }
}

// ─── ADMIN: DELETE MEDIA ──────────────────────────────────────────────────────
export const deleteMedia = async (req, res) => {
  const { id } = req.params
  try {
    const media = await prisma.mediaItem.findUnique({ where: { id } })
    if (!media) return res.status(404).json({ error: 'Media not found' })
    // Delete from Cloudinary
    await cloudinary.uploader.destroy(media.cloudinaryId, {
      resource_type: media.type === 'VIDEO' ? 'video' : 'image'
    })
    await prisma.mediaItem.delete({ where: { id } })
    res.json({ message: 'Media deleted' })
  } catch (err) {
    res.status(500).json({ error: 'Delete failed' })
  }
}

// ─── ADMIN: UPDATE MEDIA ──────────────────────────────────────────────────────
export const updateMedia = async (req, res) => {
  const { id } = req.params
  const { caption, altText, isFeatured, sortOrder } = req.body
  const media = await prisma.mediaItem.update({
    where: { id },
    data: { caption, altText, isFeatured, sortOrder: parseInt(sortOrder) || 0 },
  })
  res.json({ media })
}

// ─── ADMIN: CATEGORY CRUD ─────────────────────────────────────────────────────
export const createCategory = async (req, res) => {
  const { name, description, sortOrder } = req.body
  const slug = slugify(name, { lower: true, strict: true })
  const category = await prisma.category.create({ data: { name, slug, description, sortOrder: parseInt(sortOrder) || 0 } })
  res.status(201).json({ category })
}

export const updateCategory = async (req, res) => {
  const { id } = req.params
  const { name, description, sortOrder, isActive, coverImage } = req.body
  const data = { description, sortOrder: parseInt(sortOrder) || undefined, isActive, coverImage }
  if (name) { data.name = name; data.slug = slugify(name, { lower: true, strict: true }) }
  const category = await prisma.category.update({ where: { id }, data })
  res.json({ category })
}

export const adminGetCategories = async (req, res) => {
  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: 'asc' },
    include: { _count: { select: { media: true } } },
  })
  res.json({ categories })
}

// src/controllers/blog.controller.js
import slugify from 'slugify'
import { BlogPost } from '../models/index.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'

const toSlug = (value) => slugify(value, { lower: true, strict: true })

/** ["Weddings", " lagos "] -> [{ name, slug }], de-duplicated. */
const normaliseTags = (tags) => {
  if (!Array.isArray(tags)) return []

  const seen = new Map()
  for (const raw of tags) {
    const name = String(raw ?? '').trim()
    if (!name) continue
    const slug = toSlug(name)
    if (slug && !seen.has(slug)) seen.set(slug, { name, slug })
  }
  return [...seen.values()]
}

const LIST_FIELDS = 'title slug excerpt coverImage publishedAt tags createdAt'

// ─── PUBLIC ──────────────────────────────────────────────────────────────────
export const getPosts = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1)
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 9))

  const filter = { isPublished: true }
  if (req.query.tag) filter['tags.slug'] = req.query.tag

  const [posts, total] = await Promise.all([
    BlogPost.find(filter)
      .select(LIST_FIELDS)
      .sort({ publishedAt: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    BlogPost.countDocuments(filter),
  ])

  res.json({
    posts: posts.map((p) => p.toJSON()),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  })
})

export const getPostBySlug = asyncHandler(async (req, res) => {
  const post = await BlogPost.findOne({ slug: req.params.slug, isPublished: true })
  if (!post) throw ApiError.notFound('Post not found')
  res.json({ post: post.toJSON() })
})

export const getTags = asyncHandler(async (req, res) => {
  const tags = await BlogPost.aggregate([
    { $match: { isPublished: true } },
    { $unwind: '$tags' },
    { $group: { _id: '$tags.slug', name: { $first: '$tags.name' }, count: { $sum: 1 } } },
    { $project: { _id: 0, slug: '$_id', name: 1, count: 1 } },
    { $sort: { count: -1, name: 1 } },
  ])
  res.json({ tags })
})

// ─── ADMIN ───────────────────────────────────────────────────────────────────
export const adminGetPosts = asyncHandler(async (req, res) => {
  const posts = await BlogPost.find().sort({ createdAt: -1 })
  res.json({ posts: posts.map((p) => p.toJSON()) })
})

export const adminGetPostById = asyncHandler(async (req, res) => {
  const post = await BlogPost.findById(req.params.id)
  if (!post) throw ApiError.notFound('Post not found')
  res.json({ post: post.toJSON() })
})

export const createPost = asyncHandler(async (req, res) => {
  const { title, excerpt, content, coverImage, isPublished, tags } = req.body
  if (!title?.trim()) throw ApiError.badRequest('Title is required')
  if (!content?.trim()) throw ApiError.badRequest('Content is required')

  const published = Boolean(isPublished)
  const post = await BlogPost.create({
    title: title.trim(),
    slug: toSlug(title),
    excerpt: excerpt || null,
    content,
    coverImage: coverImage || null,
    isPublished: published,
    publishedAt: published ? new Date() : null,
    tags: normaliseTags(tags),
  })

  res.status(201).json({ post: post.toJSON() })
})

export const updatePost = asyncHandler(async (req, res) => {
  const { title, excerpt, content, coverImage, isPublished, tags } = req.body

  const post = await BlogPost.findById(req.params.id)
  if (!post) throw ApiError.notFound('Post not found')

  if (title !== undefined) {
    post.title = title
    post.slug = toSlug(title)
  }
  if (excerpt !== undefined) post.excerpt = excerpt
  if (content !== undefined) post.content = content
  if (coverImage !== undefined) post.coverImage = coverImage
  if (tags !== undefined) post.tags = normaliseTags(tags)

  if (isPublished !== undefined) {
    post.isPublished = Boolean(isPublished)
    // Stamp publishedAt the first time it goes live, and keep it thereafter.
    if (post.isPublished && !post.publishedAt) post.publishedAt = new Date()
  }

  await post.save()
  res.json({ post: post.toJSON() })
})

export const deletePost = asyncHandler(async (req, res) => {
  const post = await BlogPost.findByIdAndDelete(req.params.id)
  if (!post) throw ApiError.notFound('Post not found')
  res.json({ message: 'Post deleted' })
})

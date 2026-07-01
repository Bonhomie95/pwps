// src/controllers/blog.controller.js
import slugify from 'slugify'
import prisma from '../config/db.js'

export const getPosts = async (req, res) => {
  const { page = 1, limit = 9, tag } = req.query
  const where = { isPublished: true }
  if (tag) where.tags = { some: { slug: tag } }
  const [posts, total] = await Promise.all([
    prisma.blogPost.findMany({
      where,
      orderBy: { publishedAt: 'desc' },
      select: { id: true, title: true, slug: true, excerpt: true, coverImage: true, publishedAt: true, tags: true },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
    }),
    prisma.blogPost.count({ where }),
  ])
  res.json({ posts, total, totalPages: Math.ceil(total / Number(limit)) })
}

export const getPostBySlug = async (req, res) => {
  const post = await prisma.blogPost.findUnique({
    where: { slug: req.params.slug },
    include: { tags: true },
  })
  if (!post || !post.isPublished) return res.status(404).json({ error: 'Post not found' })
  res.json({ post })
}

export const adminGetPosts = async (req, res) => {
  const posts = await prisma.blogPost.findMany({
    orderBy: { createdAt: 'desc' },
    include: { tags: true },
  })
  res.json({ posts })
}

export const createPost = async (req, res) => {
  const { title, excerpt, content, coverImage, isPublished, tags } = req.body
  const slug = slugify(title, { lower: true, strict: true })
  const post = await prisma.blogPost.create({
    data: {
      title, slug, excerpt, content, coverImage,
      isPublished: !!isPublished,
      publishedAt: isPublished ? new Date() : null,
      tags: tags?.length ? {
        connectOrCreate: tags.map(t => ({
          where: { slug: slugify(t, { lower: true, strict: true }) },
          create: { name: t, slug: slugify(t, { lower: true, strict: true }) },
        }))
      } : undefined,
    },
    include: { tags: true },
  })
  res.status(201).json({ post })
}

export const updatePost = async (req, res) => {
  const { id } = req.params
  const { title, excerpt, content, coverImage, isPublished, tags } = req.body
  const existing = await prisma.blogPost.findUnique({ where: { id } })
  const data = { excerpt, content, coverImage, isPublished: !!isPublished }
  if (title) { data.title = title; data.slug = slugify(title, { lower: true, strict: true }) }
  if (isPublished && !existing.publishedAt) data.publishedAt = new Date()
  if (tags) {
    data.tags = {
      set: [],
      connectOrCreate: tags.map(t => ({
        where: { slug: slugify(t, { lower: true, strict: true }) },
        create: { name: t, slug: slugify(t, { lower: true, strict: true }) },
      })),
    }
  }
  const post = await prisma.blogPost.update({ where: { id }, data, include: { tags: true } })
  res.json({ post })
}

export const deletePost = async (req, res) => {
  await prisma.blogPost.delete({ where: { id: req.params.id } })
  res.json({ message: 'Post deleted' })
}

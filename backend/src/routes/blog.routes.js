// src/routes/blog.routes.js
import { Router } from 'express'
import { getPosts, getPostBySlug, adminGetPosts, createPost, updatePost, deletePost } from '../controllers/blog.controller.js'
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js'

const router = Router()
router.get('/', getPosts)
router.get('/admin/all', authenticate, requireAdmin, adminGetPosts)
router.get('/:slug', getPostBySlug)
router.post('/', authenticate, requireAdmin, createPost)
router.put('/:id', authenticate, requireAdmin, updatePost)
router.delete('/:id', authenticate, requireAdmin, deletePost)
export default router

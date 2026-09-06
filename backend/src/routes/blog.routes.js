// src/routes/blog.routes.js
import { Router } from 'express'
import { body, param } from 'express-validator'
import {
  adminGetPostById, adminGetPosts, createPost, deletePost, getPostBySlug, getPosts, getTags, updatePost,
} from '../controllers/blog.controller.js'
import { authenticate, requireAdmin } from '../middleware/auth.middleware.js'
import { validate } from '../middleware/validate.middleware.js'

const router = Router()

router.get('/', getPosts)
router.get('/tags', getTags)
// Both registered before "/:slug" so they are not read as slugs.
router.get('/admin/all', authenticate, requireAdmin, adminGetPosts)
router.get('/admin/:id', authenticate, requireAdmin, [param('id').isMongoId()], validate, adminGetPostById)
router.get('/:slug', getPostBySlug)

router.post(
  '/',
  authenticate,
  requireAdmin,
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('content').trim().notEmpty().withMessage('Content is required'),
    body('tags').optional().isArray(),
  ],
  validate,
  createPost,
)

router.put(
  '/:id',
  authenticate,
  requireAdmin,
  [param('id').isMongoId(), body('tags').optional().isArray()],
  validate,
  updatePost,
)

router.delete('/:id', authenticate, requireAdmin, [param('id').isMongoId()], validate, deletePost)

export default router

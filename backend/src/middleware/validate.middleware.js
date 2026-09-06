// src/middleware/validate.middleware.js
import { validationResult } from 'express-validator'
import ApiError from '../utils/ApiError.js'

/**
 * Runs after an express-validator chain and turns any failures into a 422.
 * Previously each controller repeated this block; several routes declared
 * validators but never checked the result, so invalid input reached the DB.
 */
export const validate = (req, res, next) => {
  const result = validationResult(req)
  if (result.isEmpty()) return next()

  const details = result.array().map((e) => ({ field: e.path, message: e.msg }))
  return next(ApiError.unprocessable('Please check the highlighted fields', details))
}

export default validate

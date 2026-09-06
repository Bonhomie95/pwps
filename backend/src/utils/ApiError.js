// src/utils/ApiError.js — errors that carry an intended HTTP status.
export default class ApiError extends Error {
  constructor(statusCode, message, details) {
    super(message)
    this.name = 'ApiError'
    this.statusCode = statusCode
    this.details = details
    this.expected = true // distinguishes "told the client no" from "we broke"
  }

  static badRequest(msg, details) { return new ApiError(400, msg, details) }
  static unauthorized(msg = 'Authentication required') { return new ApiError(401, msg) }
  static forbidden(msg = 'Access denied') { return new ApiError(403, msg) }
  static notFound(msg = 'Not found') { return new ApiError(404, msg) }
  static conflict(msg) { return new ApiError(409, msg) }
  static unprocessable(msg, details) { return new ApiError(422, msg, details) }
}

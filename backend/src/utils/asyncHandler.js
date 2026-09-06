// src/utils/asyncHandler.js
// Express 5 forwards rejected promises to the error middleware on its own, but
// wrapping keeps the intent explicit and stays correct if the app is ever run
// on Express 4, where an unhandled rejection silently hangs the request.
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next)

export default asyncHandler

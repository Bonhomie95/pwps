// src/services/cloudinary.service.js
//
// Uploads stream straight from memory to Cloudinary. The previous setup used
// `multer-storage-cloudinary`, which is unmaintained and pinned to multer 1.x
// (deprecated); doing the upload here keeps multer on 2.x and puts the folder
// and transformation rules in one place.
import crypto from 'node:crypto'
import { v2 as cloudinary } from 'cloudinary'
import { cloudinaryEnabled, env } from '../config/env.js'
import ApiError from '../utils/ApiError.js'

if (cloudinaryEnabled) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  })
}

const assertConfigured = () => {
  if (!cloudinaryEnabled) {
    throw new ApiError(503, 'Media uploads are not configured on this server')
  }
}

/**
 * @param {Buffer} buffer raw file bytes from multer's memory storage
 * @param {{ mimetype: string, folder?: string }} options
 */
export const uploadBuffer = (buffer, { mimetype, folder = 'pwps/gallery' }) => {
  assertConfigured()

  const isVideo = mimetype.startsWith('video')

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: isVideo ? 'video' : 'image',
        transformation: isVideo
          ? [{ quality: 'auto' }]
          : [{ quality: 'auto', width: 2000, crop: 'limit' }],
      },
      (error, result) => (error ? reject(error) : resolve(result)),
    )
    stream.end(buffer)
  })
}

export const destroyAsset = async (publicId, { isVideo = false, type = 'upload' } = {}) => {
  assertConfigured()
  return cloudinary.uploader.destroy(publicId, {
    resource_type: isVideo ? 'video' : 'image',
    type,
    invalidate: true, // or copies on the delivery network outlive the file
  })
}

/** A preview of the whole picture, at most 800px wide: cropping here would cut heads off upright photos. */
export const deriveThumbnail = (secureUrl, isVideo) => {
  if (!secureUrl?.includes('/upload/')) return secureUrl ?? null

  if (isVideo) {
    return secureUrl
      .replace('/upload/', '/upload/w_800,c_limit,so_0/')
      .replace(/\.[^./]+$/, '.jpg')
  }
  return secureUrl.replace('/upload/', '/upload/w_800,c_limit,q_auto,f_auto/')
}

// ─── PRIVATE CLIENT PHOTOS ───────────────────────────────────────────────────
// Stored as "authenticated": no size of the picture opens without an address signed
// with our secret, so only this server can hand out working links.

/** The folder holding one client's photos, and nothing but theirs. */
export const deliveryFolder = (deliveryId) => {
  // Deleting a gallery deletes everything under this path. A blank id would make that
  // every client's photos, so refuse anything that isn't exactly an id.
  if (!/^[a-f\d]{24}$/.test(String(deliveryId))) throw new Error('Invalid delivery id')
  return `pwps/deliveries/${deliveryId}/`
}

/**
 * Lets the studio's browser send a photo straight to Cloudinary, so large originals never
 * pass through this small server. Good for this one address, for one hour.
 */
export const signPrivateUpload = (deliveryId) => {
  assertConfigured()
  const params = {
    allowed_formats: 'jpg,png,webp',
    public_id: deliveryFolder(deliveryId) + crypto.randomBytes(12).toString('hex'),
    timestamp: Math.floor(Date.now() / 1000),
    type: 'authenticated',
  }
  const signature = cloudinary.utils.api_sign_request(params, env.CLOUDINARY_API_SECRET)
  return {
    url: cloudinary.utils.api_url('upload', { resource_type: 'image' }),
    fields: { ...params, api_key: env.CLOUDINARY_API_KEY, signature },
  }
}

/** Signed addresses for one private photo: grid, full screen, and the original to keep. */
export const privatePhotoUrls = ({ publicId, version, format, name }) => {
  const signed = (options) =>
    cloudinary.url(publicId, { type: 'authenticated', sign_url: true, version, format, ...options })
  const fitted = (width) => signed({ width, crop: 'limit', quality: 'auto', fetch_format: 'auto' })

  return {
    thumbUrl: fitted(600),
    url: fitted(1600),
    downloadUrl: signed({ flags: `attachment:${name}` }),
  }
}

/** Removes a whole gallery, including uploads that were cut off before they were recorded. */
export const destroyDelivery = async (deliveryId, publicIds) => {
  assertConfigured()
  const folder = deliveryFolder(deliveryId)

  for (let i = 0; i < publicIds.length; i += 10) {
    await Promise.all(
      publicIds.slice(i, i + 10).map((id) => destroyAsset(id, { type: 'authenticated' })),
    )
  }
  await cloudinary.api.delete_resources_by_prefix(folder, { type: 'authenticated' })
}

export default cloudinary

// src/services/cloudinary.service.js
//
// Uploads stream straight from memory to Cloudinary. The previous setup used
// `multer-storage-cloudinary`, which is unmaintained and pinned to multer 1.x
// (deprecated); doing the upload here keeps multer on 2.x and puts the folder
// and transformation rules in one place.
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
          : [{ quality: 'auto', fetch_format: 'auto', width: 2000, crop: 'limit' }],
      },
      (error, result) => (error ? reject(error) : resolve(result)),
    )
    stream.end(buffer)
  })
}

export const destroyAsset = async (publicId, { isVideo = false } = {}) => {
  assertConfigured()
  return cloudinary.uploader.destroy(publicId, { resource_type: isVideo ? 'video' : 'image' })
}

/** A 400x300 preview derived from the delivered URL. */
export const deriveThumbnail = (secureUrl, isVideo) => {
  if (!secureUrl?.includes('/upload/')) return secureUrl ?? null

  if (isVideo) {
    return secureUrl
      .replace('/upload/', '/upload/w_400,h_300,c_fill,so_0/')
      .replace(/\.[^./]+$/, '.jpg')
  }
  return secureUrl.replace('/upload/', '/upload/w_400,h_300,c_fill,q_auto,f_auto/')
}

export default cloudinary

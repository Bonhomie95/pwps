// src/lib/uploadPhoto.js — sends one finished picture into a client's private gallery.
import { deliveryAPI } from './api'

export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const MAX_BYTES = 10_000_000 // the largest picture a free Cloudinary account takes

/** The same picture at its full size in pixels, saved again as a smaller JPEG. */
const shrink = async (file) => {
  const picture = await createImageBitmap(file)
  const canvas = Object.assign(document.createElement('canvas'), {
    width: picture.width,
    height: picture.height,
  })
  const context = canvas.getContext('2d')
  context.fillStyle = '#fff' // a JPEG has no transparency
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(picture, 0, 0)
  picture.close()

  // Phones leave a canvas this large blank instead of failing, and a blank picture must
  // never be sent in place of the real one.
  if (context.getImageData(canvas.width - 1, canvas.height - 1, 1, 1).data[3] === 0) {
    throw new Error('This picture is too large for this device. Please upload it from a computer.')
  }

  for (const quality of [0.92, 0.85, 0.75]) {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (blob?.size <= MAX_BYTES) return blob
  }
  throw new Error('This picture is over 10 MB. Please export it a little smaller.')
}

// One at a time: a large picture needs hundreds of megabytes of memory while it is redrawn.
let shrinking = Promise.resolve()
const shrinkInTurn = (file) => {
  const turn = shrinking.then(() => shrink(file))
  shrinking = turn.catch(() => {})
  return turn
}

/**
 * The picture goes straight from the browser to Cloudinary, then our server is told about it.
 * Resolves to whether it had to be saved smaller first.
 */
export const uploadPhoto = async (deliveryId, file) => {
  const isTooLarge = file.size > MAX_BYTES
  const picture = isTooLarge ? await shrinkInTurn(file) : file

  const { url, fields } = await deliveryAPI.startUpload(deliveryId)
  const form = new FormData()
  for (const [name, value] of Object.entries(fields)) form.append(name, value)
  form.append('file', picture)

  // Not our axios client: that would send the studio's sign-in along.
  const response = await fetch(url, { method: 'POST', body: form }).catch(() => {
    throw new Error('The connection dropped.')
  })
  const stored = await response.json()
  if (!response.ok) throw new Error(stored.error?.message ?? 'The upload was refused')

  await deliveryAPI.addPhoto(deliveryId, {
    publicId: stored.public_id,
    version: stored.version,
    format: stored.format,
    name: file.name,
    bytes: stored.bytes,
    width: stored.width,
    height: stored.height,
  })
  return isTooLarge
}

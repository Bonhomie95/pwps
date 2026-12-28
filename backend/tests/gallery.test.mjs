// The studio's gallery: previews show whole pictures, and covers follow what is in it.
// Cloudinary is given made-up keys and its network calls are replaced, so nothing leaves here.
import assert from 'node:assert/strict'
import { boot } from './setup.mjs'

const { models, call, check, finish } = await boot({
  CLOUDINARY_CLOUD_NAME: 'made-up-cloud', CLOUDINARY_API_KEY: '123', CLOUDINARY_API_SECRET: 'made-up-secret',
})
const { default: cloudinary } = await import('../src/services/cloudinary.service.js')
const sent = []
cloudinary.uploader.upload_stream = (options, done) => ({
  end: () => {
    const id = `file-${sent.push(options)}.${options.resource_type === 'video' ? 'mp4' : 'jpg'}`
    done(null, { public_id: id, secure_url: `https://res.cloudinary.com/made-up-cloud/${options.resource_type}/upload/v1/${id}` })
  },
})
cloudinary.uploader.destroy = async () => {}

let r = await call('POST', '/auth/login', { body: { email: 'admin@test.com', password: 'AdminPass123!' } })
const token = r.body.token
const { id: categoryId } = await models.Category.create({ name: 'Model Shoots', slug: 'model-shoots' })
const upload = async (type) => {
  const body = new FormData()
  body.append('categoryId', categoryId)
  body.append('file', new Blob(['x'], { type }), 'file')
  r = await call('POST', '/gallery/upload', { token, body, raw: true })
  return r.body.mediaItem
}
const shown = async () => {
  r = await call('GET', '/gallery/categories')
  return [r.body.categories[0].mediaCount, r.body.categories[0].coverImage]
}

const empty = await shown()
check('an empty category has no cover', () => assert.deepEqual(empty, [0, null]))

const clip = await upload('video/mp4')
const clipOnly = await shown()
check('a clip is covered by a still, which an image tag can show', () => {
  assert.match(clip.thumbnailUrl, /\.jpg$/)
  assert.deepEqual(clipOnly, [1, clip.thumbnailUrl])
})

const first = await upload('image/jpeg')
const second = await upload('image/jpeg')
const newest = await shown()
check('previews keep the whole picture', () => {
  for (const item of [clip, first, second]) assert.match(item.thumbnailUrl, /\/upload\/w_800,c_limit,/)
})
check('uploads leave the format alone, as Cloudinary asks', () => assert.ok(!JSON.stringify(sent).includes('fetch_format')))
check('the newest picture is the cover', () => assert.deepEqual(newest, [3, second.thumbnailUrl]))

await call('PUT', `/gallery/media/${first.id}`, { token, body: { isFeatured: true } })
const starred = await shown()
check('a featured picture goes before newer ones', () => assert.deepEqual(starred, [3, first.thumbnailUrl]))

await call('DELETE', `/gallery/media/${first.id}`, { token })
const afterDelete = await shown()
check('a deleted picture is no longer the cover', () => assert.deepEqual(afterDelete, [2, second.thumbnailUrl]))

await finish()

import mongoose from 'mongoose'

// Tags are embedded rather than a separate collection with a join: they are a
// small, read-mostly label set that is always fetched with its post.
const tagSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true },
  },
  { _id: false },
)

const blogPostSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, index: true },
    excerpt: { type: String, default: null },
    content: { type: String, required: true },
    coverImage: { type: String, default: null },
    isPublished: { type: Boolean, default: false, index: true },
    publishedAt: { type: Date, default: null },
    tags: { type: [tagSchema], default: [] },
  },
  { timestamps: true },
)

blogPostSchema.index({ isPublished: 1, publishedAt: -1 })
blogPostSchema.index({ 'tags.slug': 1 })

export default mongoose.model('BlogPost', blogPostSchema)

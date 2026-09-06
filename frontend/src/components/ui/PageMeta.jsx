import { useEffect } from 'react'

const setMeta = (selector, attr, value) => {
  if (!value) return
  const el = document.head.querySelector(selector)
  if (el) el.setAttribute(attr, value)
}

/**
 * Minimal per-route document head management. React 19 hoists <title> and
 * <meta> rendered anywhere in the tree, but doing it here keeps the pages free
 * of head markup and guarantees the OG tags stay in sync with the title.
 */
export default function PageMeta({ title, description }) {
  useEffect(() => {
    const previous = document.title
    const fullTitle = title
      ? `${title} — Prince White Photography Studio`
      : 'Prince White Photography Studio — Lagos'

    document.title = fullTitle
    setMeta('meta[property="og:title"]', 'content', fullTitle)
    setMeta('meta[name="description"]', 'content', description)
    setMeta('meta[property="og:description"]', 'content', description)

    return () => {
      document.title = previous
    }
  }, [title, description])

  return null
}

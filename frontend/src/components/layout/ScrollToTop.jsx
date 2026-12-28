import { useEffect } from 'react'

/** Routers preserve scroll position between routes; this resets it. */
export default function ScrollToTop({ pathname }) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  return null
}

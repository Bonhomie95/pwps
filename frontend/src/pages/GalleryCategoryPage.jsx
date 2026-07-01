// src/pages/GalleryCategoryPage.jsx
// Category browsing is now handled inside GalleryPage via tabs.
// This page redirects any old /gallery/:slug links to /gallery
import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

export default function GalleryCategoryPage() {
  const navigate = useNavigate()
  const { slug } = useParams()
  useEffect(() => {
    navigate('/gallery', { replace: true, state: { slug } })
  }, [])
  return null
}

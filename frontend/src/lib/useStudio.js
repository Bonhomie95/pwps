// src/lib/useStudio.js
import { useQuery } from '@tanstack/react-query'
import { adminAPI } from './api'

export const studioQuery = {
  queryKey: ['public-settings'],
  queryFn: adminAPI.getPublicSettings,
  staleTime: 60 * 60 * 1000,
}

/** The studio's details from Admin → Settings: `studio_phone`, `studio_email` and so on. */
export const useStudio = () => {
  const { data } = useQuery(studioQuery)
  const settings = data?.settings ?? {}
  return { ...settings, whatsapp: settings.studio_whatsapp || settings.studio_phone }
}

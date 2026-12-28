// src/components/ui/BusyGuard.jsx
import { useEffect, useState } from 'react'
import { useIsMutating, useQueryClient } from '@tanstack/react-query'
import { BusySign } from './Spinner'

/**
 * While an action is being sent, no other button or link on the page does anything, and a
 * sign says why. If the action opens another page, that lasts until the page is there: the
 * old one stays up meanwhile, and its button would send the same booking twice. Mounted once,
 * in App.jsx: it covers every action that goes through useMutation, so a new button needs
 * nothing of its own.
 */
export default function BusyGuard({ isLoadingPage }) {
  const queryClient = useQueryClient()
  const isSending = useIsMutating() > 0
  const [locks, setLocks] = useState(false)
  const stillLocks = isSending || (locks && isLoadingPage)
  if (stillLocks !== locks) setLocks(stillLocks)

  useEffect(() => {
    // Enter and Space on a button arrive as clicks too, and Escape would close the dialog
    // being saved. Focus and typing are left alone, so nobody loses their place.
    const hold = (event) => {
      if (event.type === 'keydown' && event.key !== 'Escape') return
      // Asked now as well: `locks` is a render behind, and a double-click would get by.
      if (!locks && !queryClient.isMutating()) return
      event.preventDefault()
      event.stopPropagation()
    }
    const types = ['click', 'submit', 'keydown']
    types.forEach((type) => window.addEventListener(type, hold, true))
    return () => types.forEach((type) => window.removeEventListener(type, hold, true))
  }, [queryClient, locks])

  return (
    <BusySign
      on={isSending || isLoadingPage}
      locks={locks}
      label={isSending ? 'Working…' : 'Loading…'}
    />
  )
}

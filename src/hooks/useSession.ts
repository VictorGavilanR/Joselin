import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.ts'

/** `undefined` while the stored session is loading, `null` when signed out. */
export function useSession() {
  const [session, setSession] = useState<Session | null>()

  useEffect(() => {
    // Emits INITIAL_SESSION once the stored session has been read.
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
    })

    return () => data.subscription.unsubscribe()
  }, [])

  return session
}

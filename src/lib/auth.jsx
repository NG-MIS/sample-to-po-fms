import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { forgetLoaded } from './data.js'
import { loadRemembered } from './remember.js'
import { supabase } from './supabase.js'

const AuthContext = createContext(null)

const SEES_ALL_DEPARTMENTS = ['management', 'cad', 'fabric store', 'accessory store']

// Holds who is signed in (session) and their row in the user master (profile).
// `undefined` means "still finding out"; `null` means "no".
export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined)
  const [profileState, setProfileState] = useState({ userId: undefined, profile: undefined })
  const [recovery, setRecovery] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession)
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session === undefined ? undefined : (session?.user?.id ?? null)

  const loadProfile = useCallback(async (id) => {
    // The person, with the name of their department (it decides whether they see everything).
    // A person is tied to departments in two ways (their own, and the ones their authority
    // covers), so the tie meant here is named.
    const withDepartment = await supabase
      .from('app_users')
      .select('*, department:departments!app_users_department_id_fkey(name)')
      .eq('auth_user_id', id)
      .maybeSingle()
    if (!withDepartment.error) return withDepartment.data
    // Signing in must never depend on that extra: without it the person is read as before.
    const { data, error } = await supabase.from('app_users').select('*').eq('auth_user_id', id).maybeSingle()
    return error ? null : data
  }, [])

  useEffect(() => {
    if (!userId) return undefined
    let cancelled = false
    loadProfile(userId).then(async (profile) => {
      // the person's saved screen choices are needed before any list is drawn
      if (profile) await loadRemembered(profile.id)
      if (!cancelled) setProfileState({ userId, profile })
    })
    return () => {
      cancelled = true
    }
  }, [userId, loadProfile])

  const value = useMemo(() => {
    const profile = !userId ? null : profileState.userId === userId ? profileState.profile : undefined
    return {
      session,
      profile,
      loading: session === undefined || profile === undefined,
      isAdmin: profile?.authority === 'all',
      // sees every sample and what follows from it: authority All, and the departments that do
      // (Management, CAD and the two stores); everyone else sees only what is theirs
      seesAll: profile?.authority === 'all' || SEES_ALL_DEPARTMENTS.includes((profile?.department?.name ?? '').trim().toLowerCase()),
      recovery,
      finishRecovery: () => setRecovery(false),
      signOut: () => {
        forgetLoaded()
        return supabase.auth.signOut()
      },
      reloadProfile: async () => {
        if (!userId) return
        const next = await loadProfile(userId)
        setProfileState({ userId, profile: next })
      },
    }
  }, [session, userId, profileState, recovery, loadProfile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}

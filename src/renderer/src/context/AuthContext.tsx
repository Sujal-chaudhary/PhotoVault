import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '@renderer/lib/supabase'

// AuthProvider gave this values:-
interface AuthContextValue {
  session: Session | null
  user: User | null
  loading: boolean
  signUp: (email: string, password: string) => Promise<{ needsEmailConfirmation: boolean }> // bcz method is asynchronous, void bcz it does not reuturn any data, it either finshies or throws an error
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

interface AuthContextProps {
  children: ReactNode
}

//context:
const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: AuthContextProps): React.JSX.Element {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const user = session?.user ?? null

  useEffect(() => {
    let isMounted = true
    supabase.auth.getSession().then(({ data, error }) => {
      if (isMounted) {
        setSession(error ? null : data.session)
        setLoading(false)
      }
    })

    //listener
    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setLoading(false)
    })

    //cleanup
    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  //async function (actions i expose)
  async function signUp(
    email: string,
    password: string
  ): Promise<{ needsEmailConfirmation: boolean }> {
    // Supabase returns { error } instead of throwing; re-throw so AuthForm can display it
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) throw error
    return { needsEmailConfirmation: data.session === null }
  }

  async function signIn(email: string, password: string): Promise<void> {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  }

  async function signOut(): Promise<void> {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }

  return (
    <AuthContext.Provider value={{ session, user, loading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

// Co-located with AuthProvider intentionally;
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return context
}

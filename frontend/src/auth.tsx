import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import useSWR from 'swr'
import { authService, tokenStore } from './services'
import type { User } from './types'

type Auth = { user: User | null; loading: boolean; error: string; login: (email: string, password: string) => Promise<void>; register: (name: string, email: string, password: string) => Promise<void>; logout: () => void; retry: () => void }
const Context = createContext<Auth | null>(null)
export function AuthProvider({children}: {children: ReactNode}) {
  const [token, setToken] = useState(tokenStore.get)
  const {data: user, error: sessionError, isLoading, mutate} = useSWR(token ? ['session', token] : null, authService.me, {shouldRetryOnError: false, revalidateOnFocus: false})
  useEffect(() => { const expired = () => setToken(null); window.addEventListener('session-expired', expired); return () => window.removeEventListener('session-expired', expired) }, [])
  const login = async (email: string, password: string) => { const result = await authService.login(email, password); tokenStore.set(result.token); setToken(result.token) }
  const register = async (name: string, email: string, password: string) => { const result = await authService.register(name, email, password); tokenStore.set(result.token); setToken(result.token) }
  const logout = useCallback(() => {tokenStore.clear(); setToken(null)}, [])
  return <Context.Provider value={{user: user || null, loading: isLoading, error: token && sessionError ? 'We could not verify your session. Check your connection and try again.' : '', login, register, logout, retry: () => {void mutate()} }}>{children}</Context.Provider>
}
export function useAuth() { const value = useContext(Context); if (!value) throw new Error('AuthProvider is missing'); return value }

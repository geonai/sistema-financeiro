import { useAuth } from '@/lib/auth-context'

export function useAuthHook() {
  const auth = useAuth()
  return auth
}

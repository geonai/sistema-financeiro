import { supabase } from './supabase'

export type UserRole = 'admin' | 'comprador' | 'vendedor' | 'financeiro' | 'visualizador'

export interface PerfilUsuario {
  id: string
  user_id: string
  role: UserRole
  is_socio: boolean
  ativo: boolean
  data_criacao: string
  data_atualizacao: string
}

let perfilCache: PerfilUsuario | null = null
let perfilCacheTime: number = 0
const CACHE_DURATION = 5 * 60 * 1000 // 5 minutos

async function getPerfilUsuario(): Promise<PerfilUsuario | null> {
  const now = Date.now()
  
  // Retornar cache se ainda válido
  if (perfilCache && (now - perfilCacheTime) < CACHE_DURATION) {
    return perfilCache
  }

  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null

    const { data, error } = await supabase
      .from('perfis_usuario')
      .select('*')
      .eq('user_id', user.id)
      .eq('ativo', true)
      .single()

    if (error || !data) {
      perfilCache = null
      return null
    }

    perfilCache = data as PerfilUsuario
    perfilCacheTime = now
    return perfilCache
  } catch (error) {
    console.error('Erro ao buscar perfil:', error)
    return null
  }
}

export async function hasRole(role: UserRole | UserRole[]): Promise<boolean> {
  const perfil = await getPerfilUsuario()
  if (!perfil) return false

  if (Array.isArray(role)) {
    return role.includes(perfil.role)
  }

  return perfil.role === role
}

export async function isSocio(): Promise<boolean> {
  const perfil = await getPerfilUsuario()
  return perfil?.is_socio ?? false
}

export async function canApprove(): Promise<boolean> {
  const perfil = await getPerfilUsuario()
  if (!perfil) return false

  // Admin e sócios podem aprovar
  return perfil.role === 'admin' || perfil.is_socio
}

export async function isAdmin(): Promise<boolean> {
  return hasRole('admin')
}

export async function getCurrentRole(): Promise<UserRole | null> {
  const perfil = await getPerfilUsuario()
  return perfil?.role ?? null
}

export function clearPerfilCache() {
  perfilCache = null
  perfilCacheTime = 0
}

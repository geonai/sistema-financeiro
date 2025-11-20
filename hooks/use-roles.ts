'use client'

import { useEffect, useState } from 'react'
import { hasRole, isSocio, canApprove, isAdmin, getCurrentRole, clearPerfilCache } from '@/lib/auth-helpers'
import type { UserRole } from '@/lib/supabase-types'

export function useRoles() {
  const [role, setRole] = useState<UserRole | null>(null)
  const [isSocioUser, setIsSocioUser] = useState(false)
  const [canApproveUser, setCanApproveUser] = useState(false)
  const [isAdminUser, setIsAdminUser] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadRole() {
      try {
        setLoading(true)
        const currentRole = await getCurrentRole()
        const socio = await isSocio()
        const approve = await canApprove()
        const admin = await isAdmin()

        setRole(currentRole)
        setIsSocioUser(socio)
        setCanApproveUser(approve)
        setIsAdminUser(admin)
      } catch (error) {
        console.error('Erro ao carregar role:', error)
      } finally {
        setLoading(false)
      }
    }

    loadRole()

    // Limpar cache quando componente desmontar
    return () => {
      clearPerfilCache()
    }
  }, [])

  const checkRole = async (requiredRole: UserRole | UserRole[]) => {
    return hasRole(requiredRole)
  }

  return {
    role,
    isSocio: isSocioUser,
    canApprove: canApproveUser,
    isAdmin: isAdminUser,
    loading,
    checkRole,
  }
}

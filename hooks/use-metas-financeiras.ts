'use client'

import { useEffect, useState } from 'react'
import { getMetasFinanceiras } from '@/lib/supabase-queries'
import type { MetaFinanceira } from '@/lib/supabase-types'

export function useMetasFinanceiras(periodo?: string) {
  const [metas, setMetas] = useState<MetaFinanceira[]>([])
  const [loading, setLoading] = useState(true)
  const [hasMetas, setHasMetas] = useState(false)

  useEffect(() => {
    async function loadMetas() {
      try {
        setLoading(true)
        const data = await getMetasFinanceiras(periodo)
        setMetas(data || [])
        setHasMetas((data || []).length > 0)
      } catch (error) {
        console.error('Erro ao carregar metas:', error)
        setMetas([])
        setHasMetas(false)
      } finally {
        setLoading(false)
      }
    }

    loadMetas()

    // Ouvir eventos de atualização de metas
    const handleMetasAtualizadas = () => {
      loadMetas()
    }

    window.addEventListener('metas-atualizadas', handleMetasAtualizadas)
    return () => {
      window.removeEventListener('metas-atualizadas', handleMetasAtualizadas)
    }
  }, [periodo])

  return {
    metas,
    hasMetas,
    loading,
  }
}


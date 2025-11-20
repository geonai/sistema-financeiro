'use client'

import { useEffect, useState } from 'react'
import { getCentrosCusto, getCentroCustoById, createCentroCusto, updateCentroCusto, deleteCentroCusto } from '@/lib/supabase-queries'
import type { CentroCusto } from '@/lib/supabase-types'
import { showError, showSuccess } from '@/lib/toast-utils'

export function useCentrosCusto(tipo?: CentroCusto['tipo']) {
  const [centrosCusto, setCentrosCusto] = useState<CentroCusto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchCentrosCusto = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getCentrosCusto()
      const filtered = tipo ? data.filter((cc) => cc.tipo === tipo) : data
      setCentrosCusto(filtered)
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao carregar centros de custo')
      setError(error)
      showError('Erro ao carregar centros de custo', error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCentrosCusto()
  }, [tipo])

  const create = async (centroCusto: Omit<CentroCusto, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>) => {
    try {
      const novoCentroCusto = await createCentroCusto(centroCusto)
      setCentrosCusto([...centrosCusto, novoCentroCusto])
      showSuccess('Centro de custo criado com sucesso!')
      return novoCentroCusto
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao criar centro de custo')
      showError('Erro ao criar centro de custo', error.message)
      throw error
    }
  }

  const update = async (id: string, centroCusto: Partial<CentroCusto>) => {
    try {
      const centroCustoAtualizado = await updateCentroCusto(id, centroCusto)
      setCentrosCusto(centrosCusto.map(c => c.id === id ? centroCustoAtualizado : c))
      showSuccess('Centro de custo atualizado com sucesso!')
      return centroCustoAtualizado
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao atualizar centro de custo')
      showError('Erro ao atualizar centro de custo', error.message)
      throw error
    }
  }

  const remove = async (id: string) => {
    try {
      await deleteCentroCusto(id)
      setCentrosCusto(centrosCusto.filter(c => c.id !== id))
      showSuccess('Centro de custo excluído com sucesso!')
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao excluir centro de custo')
      showError('Erro ao excluir centro de custo', error.message)
      throw error
    }
  }

  return {
    centrosCusto,
    loading,
    error,
    refetch: fetchCentrosCusto,
    create,
    update,
    remove,
  }
}


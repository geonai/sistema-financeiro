'use client'

import { useEffect, useState } from 'react'
import { 
  getCotacoes, 
  getCotacaoById,
  createCotacao,
  updateCotacao,
  deleteCotacao 
} from '@/lib/supabase-queries'
import type { Cotacao } from '@/lib/supabase-types'
import { showError, showSuccess } from '@/lib/toast-utils'

export function useCotacoes(solicitacaoId?: string, status?: Cotacao['status']) {
  const [cotacoes, setCotacoes] = useState<Cotacao[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchCotacoes = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getCotacoes(solicitacaoId, status)
      setCotacoes(data)
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao carregar cotações')
      setError(error)
      showError('Erro ao carregar cotações', error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCotacoes()
  }, [solicitacaoId, status])

  const create = async (cotacao: Omit<Cotacao, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>) => {
    try {
      const novaCotacao = await createCotacao(cotacao)
      setCotacoes([novaCotacao, ...cotacoes])
      showSuccess('Cotação criada com sucesso!')
      return novaCotacao
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao criar cotação')
      showError('Erro ao criar cotação', error.message)
      throw error
    }
  }

  const update = async (id: string, cotacao: Partial<Cotacao>) => {
    try {
      const cotacaoAtualizada = await updateCotacao(id, cotacao)
      setCotacoes(cotacoes.map(c => c.id === id ? cotacaoAtualizada : c))
      showSuccess('Cotação atualizada com sucesso!')
      return cotacaoAtualizada
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao atualizar cotação')
      showError('Erro ao atualizar cotação', error.message)
      throw error
    }
  }

  const remove = async (id: string) => {
    try {
      await deleteCotacao(id)
      setCotacoes(cotacoes.filter(c => c.id !== id))
      showSuccess('Cotação excluída com sucesso!')
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao excluir cotação')
      showError('Erro ao excluir cotação', error.message)
      throw error
    }
  }

  return {
    cotacoes,
    loading,
    error,
    refetch: fetchCotacoes,
    create,
    update,
    remove,
  }
}


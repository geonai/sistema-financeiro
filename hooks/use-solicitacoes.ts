'use client'

import { useEffect, useState } from 'react'
import { 
  getSolicitacoesCampo, 
  getSolicitacaoCampoById,
  createSolicitacaoCampo,
  updateSolicitacaoCampo,
  deleteSolicitacaoCampo 
} from '@/lib/supabase-queries'
import type { SolicitacaoCampo } from '@/lib/supabase-types'
import { showError, showSuccess } from '@/lib/toast-utils'

export function useSolicitacoesCampo(status?: SolicitacaoCampo['status']) {
  const [solicitacoes, setSolicitacoes] = useState<SolicitacaoCampo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchSolicitacoes = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getSolicitacoesCampo(status)
      setSolicitacoes(data)
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao carregar solicitações')
      setError(error)
      showError('Erro ao carregar solicitações', error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSolicitacoes()
  }, [status])

  const create = async (solicitacao: Omit<SolicitacaoCampo, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>) => {
    try {
      const novaSolicitacao = await createSolicitacaoCampo(solicitacao)
      setSolicitacoes([novaSolicitacao, ...solicitacoes])
      showSuccess('Solicitação criada com sucesso!')
      return novaSolicitacao
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao criar solicitação')
      showError('Erro ao criar solicitação', error.message)
      throw error
    }
  }

  const update = async (id: string, solicitacao: Partial<SolicitacaoCampo>) => {
    try {
      const solicitacaoAtualizada = await updateSolicitacaoCampo(id, solicitacao)
      setSolicitacoes(solicitacoes.map(s => s.id === id ? solicitacaoAtualizada : s))
      showSuccess('Solicitação atualizada com sucesso!')
      return solicitacaoAtualizada
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao atualizar solicitação')
      showError('Erro ao atualizar solicitação', error.message)
      throw error
    }
  }

  const remove = async (id: string) => {
    try {
      await deleteSolicitacaoCampo(id)
      setSolicitacoes(solicitacoes.filter(s => s.id !== id))
      showSuccess('Solicitação excluída com sucesso!')
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao excluir solicitação')
      showError('Erro ao excluir solicitação', error.message)
      throw error
    }
  }

  return {
    solicitacoes,
    loading,
    error,
    refetch: fetchSolicitacoes,
    create,
    update,
    remove,
  }
}


'use client'

import { useEffect, useState } from 'react'
import { 
  getPrecificacoes, 
  getPrecificacaoById,
  createPrecificacao,
  updatePrecificacao,
  deletePrecificacao 
} from '@/lib/supabase-queries'
import type { Precificacao } from '@/lib/supabase-types'
import { showError, showSuccess } from '@/lib/toast-utils'

export function usePrecificacoes(cotacaoId?: string) {
  const [precificacoes, setPrecificacoes] = useState<Precificacao[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchPrecificacoes = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getPrecificacoes(cotacaoId)
      setPrecificacoes(data)
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao carregar precificações')
      setError(error)
      showError('Erro ao carregar precificações', error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPrecificacoes()
  }, [cotacaoId])

  const create = async (precificacao: Omit<Precificacao, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>) => {
    try {
      const novaPrecificacao = await createPrecificacao(precificacao)
      setPrecificacoes([novaPrecificacao, ...precificacoes])
      showSuccess('Precificação criada com sucesso!')
      return novaPrecificacao
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao criar precificação')
      showError('Erro ao criar precificação', error.message)
      throw error
    }
  }

  const update = async (id: string, precificacao: Partial<Precificacao>) => {
    try {
      const precificacaoAtualizada = await updatePrecificacao(id, precificacao)
      setPrecificacoes(precificacoes.map(p => p.id === id ? precificacaoAtualizada : p))
      showSuccess('Precificação atualizada com sucesso!')
      return precificacaoAtualizada
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao atualizar precificação')
      showError('Erro ao atualizar precificação', error.message)
      throw error
    }
  }

  const remove = async (id: string) => {
    try {
      await deletePrecificacao(id)
      setPrecificacoes(precificacoes.filter(p => p.id !== id))
      showSuccess('Precificação excluída com sucesso!')
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao excluir precificação')
      showError('Erro ao excluir precificação', error.message)
      throw error
    }
  }

  return {
    precificacoes,
    loading,
    error,
    refetch: fetchPrecificacoes,
    create,
    update,
    remove,
  }
}


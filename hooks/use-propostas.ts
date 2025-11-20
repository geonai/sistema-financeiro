'use client'

import { useEffect, useState } from 'react'
import { 
  getPropostasComerciais, 
  getPropostaComercialById,
  createPropostaComercial,
  updatePropostaComercial,
  deletePropostaComercial 
} from '@/lib/supabase-queries'
import type { PropostaComercial } from '@/lib/supabase-types'
import { showError, showSuccess } from '@/lib/toast-utils'

export function usePropostasComerciais(status?: PropostaComercial['status']) {
  const [propostas, setPropostas] = useState<PropostaComercial[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchPropostas = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getPropostasComerciais(status)
      setPropostas(data)
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao carregar propostas')
      setError(error)
      showError('Erro ao carregar propostas', error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPropostas()
  }, [status])

  const create = async (proposta: Omit<PropostaComercial, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>) => {
    try {
      const novaProposta = await createPropostaComercial(proposta)
      setPropostas([novaProposta, ...propostas])
      showSuccess('Proposta criada com sucesso!')
      return novaProposta
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao criar proposta')
      showError('Erro ao criar proposta', error.message)
      throw error
    }
  }

  const update = async (id: string, proposta: Partial<PropostaComercial>) => {
    try {
      const propostaAtualizada = await updatePropostaComercial(id, proposta)
      setPropostas(propostas.map(p => p.id === id ? propostaAtualizada : p))
      showSuccess('Proposta atualizada com sucesso!')
      return propostaAtualizada
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao atualizar proposta')
      showError('Erro ao atualizar proposta', error.message)
      throw error
    }
  }

  const remove = async (id: string) => {
    try {
      await deletePropostaComercial(id)
      setPropostas(propostas.filter(p => p.id !== id))
      showSuccess('Proposta excluída com sucesso!')
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao excluir proposta')
      showError('Erro ao excluir proposta', error.message)
      throw error
    }
  }

  return {
    propostas,
    loading,
    error,
    refetch: fetchPropostas,
    create,
    update,
    remove,
  }
}


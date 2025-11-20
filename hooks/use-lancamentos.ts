'use client'

import { useEffect, useState } from 'react'
import { 
  getLancamentosPrevios, 
  getLancamentosVencendo,
  createLancamentoPrevio,
  updateLancamentoPrevio 
} from '@/lib/supabase-queries'
import type { LancamentoPrevio } from '@/lib/supabase-types'
import { showError, showSuccess } from '@/lib/toast-utils'

export function useLancamentosPrevios(tipo?: LancamentoPrevio['tipo_lancamento'], realizado?: boolean) {
  const [lancamentos, setLancamentos] = useState<LancamentoPrevio[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchLancamentos = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getLancamentosPrevios(tipo, realizado)
      setLancamentos(data)
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao carregar lançamentos')
      setError(error)
      showError('Erro ao carregar lançamentos', error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLancamentos()
  }, [tipo, realizado])

  const create = async (lancamento: Omit<LancamentoPrevio, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao' | 'realizado'>) => {
    try {
      const novoLancamento = await createLancamentoPrevio(lancamento)
      setLancamentos([...lancamentos, novoLancamento])
      showSuccess('Lançamento criado com sucesso!')
      return novoLancamento
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao criar lançamento')
      showError('Erro ao criar lançamento', error.message)
      throw error
    }
  }

  const update = async (id: string, lancamento: Partial<LancamentoPrevio>) => {
    try {
      const lancamentoAtualizado = await updateLancamentoPrevio(id, lancamento)
      setLancamentos(lancamentos.map(l => l.id === id ? lancamentoAtualizado : l))
      showSuccess('Lançamento atualizado com sucesso!')
      return lancamentoAtualizado
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao atualizar lançamento')
      showError('Erro ao atualizar lançamento', error.message)
      throw error
    }
  }

  const marcarRealizado = async (id: string) => {
    try {
      await updateLancamentoPrevio(id, { realizado: true, data_pagamento: new Date().toISOString().split('T')[0] })
      setLancamentos(lancamentos.map(l => l.id === id ? { ...l, realizado: true } : l))
      showSuccess('Lançamento marcado como realizado!')
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao marcar lançamento')
      showError('Erro ao marcar lançamento', error.message)
      throw error
    }
  }

  const refresh = fetchLancamentos

  return {
    lancamentos,
    loading,
    error,
    refetch: fetchLancamentos,
    refresh,
    create,
    update,
    marcarRealizado,
  }
}

export function useLancamentosVencendo(dias: number = 7) {
  const [lancamentos, setLancamentos] = useState<LancamentoPrevio[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    const fetchLancamentos = async () => {
      try {
        setLoading(true)
        setError(null)
        const data = await getLancamentosVencendo(dias)
        setLancamentos(data)
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Erro ao carregar lançamentos')
        setError(error)
        showError('Erro ao carregar lançamentos', error.message)
      } finally {
        setLoading(false)
      }
    }

    fetchLancamentos()
  }, [dias])

  return { lancamentos, loading, error, refetch: () => {} }
}

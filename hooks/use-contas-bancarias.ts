'use client'

import { useEffect, useState } from 'react'
import { getContasBancarias, createContaBancaria } from '@/lib/supabase-queries'
import type { ContaBancaria } from '@/lib/supabase-types'
import { showError, showSuccess } from '@/lib/toast-utils'

export function useContasBancarias() {
  const [contas, setContas] = useState<ContaBancaria[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchContas = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getContasBancarias()
      setContas(data)
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao carregar contas bancárias')
      setError(error)
      showError('Erro ao carregar contas bancárias', error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchContas()
  }, [])

  const create = async (conta: Omit<ContaBancaria, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao' | 'saldo_atual'>) => {
    try {
      const novaConta = await createContaBancaria(conta)
      setContas([...contas, novaConta])
      showSuccess('Conta bancária criada com sucesso!')
      return novaConta
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao criar conta bancária')
      showError('Erro ao criar conta bancária', error.message)
      throw error
    }
  }

  return {
    contas,
    loading,
    error,
    refetch: fetchContas,
    create,
  }
}

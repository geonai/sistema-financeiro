'use client'

import { useEffect, useState } from 'react'
import { getContratos, createContrato, updateContrato } from '@/lib/supabase-queries'
import type { Contrato } from '@/lib/supabase-types'
import { showError, showSuccess } from '@/lib/toast-utils'

export function useContratos(status?: Contrato['status']) {
  const [contratos, setContratos] = useState<Contrato[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchContratos = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getContratos(status)
      setContratos(data)
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao carregar contratos')
      setError(error)
      showError('Erro ao carregar contratos', error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchContratos()
  }, [status])

  const create = async (contrato: Omit<Contrato, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao' | 'valor_pago'>) => {
    try {
      const novoContrato = await createContrato(contrato)
      setContratos([novoContrato, ...contratos])
      showSuccess('Contrato criado com sucesso!')
      return novoContrato
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao criar contrato')
      showError('Erro ao criar contrato', error.message)
      throw error
    }
  }

  const update = async (id: string, contrato: Partial<Contrato>) => {
    try {
      const contratoAtualizado = await updateContrato(id, contrato)
      setContratos(contratos.map(c => c.id === id ? contratoAtualizado : c))
      showSuccess('Contrato atualizado com sucesso!')
      return contratoAtualizado
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao atualizar contrato')
      showError('Erro ao atualizar contrato', error.message)
      throw error
    }
  }

  return {
    contratos,
    loading,
    error,
    refetch: fetchContratos,
    create,
    update,
  }
}


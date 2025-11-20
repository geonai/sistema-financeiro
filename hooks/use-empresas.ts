'use client'

import { useEffect, useState } from 'react'
import { getEmpresas, getEmpresaById, createEmpresa, updateEmpresa, deleteEmpresa } from '@/lib/supabase-queries'
import type { Empresa } from '@/lib/supabase-types'
import { showError, showSuccess } from '@/lib/toast-utils'

export function useEmpresas(tipo?: Empresa['tipo_entidade']) {
  const [empresas, setEmpresas] = useState<Empresa[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchEmpresas = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getEmpresas(tipo)
      setEmpresas(data)
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao carregar empresas')
      setError(error)
      showError('Erro ao carregar empresas', error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchEmpresas()
  }, [tipo])

  const create = async (empresa: Omit<Empresa, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>) => {
    try {
      const novaEmpresa = await createEmpresa(empresa)
      setEmpresas([...empresas, novaEmpresa])
      showSuccess('Empresa criada com sucesso!')
      return novaEmpresa
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao criar empresa')
      showError('Erro ao criar empresa', error.message)
      throw error
    }
  }

  const update = async (id: string, empresa: Partial<Empresa>) => {
    try {
      const empresaAtualizada = await updateEmpresa(id, empresa)
      setEmpresas(empresas.map(e => e.id === id ? empresaAtualizada : e))
      showSuccess('Empresa atualizada com sucesso!')
      return empresaAtualizada
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao atualizar empresa')
      showError('Erro ao atualizar empresa', error.message)
      throw error
    }
  }

  const remove = async (id: string) => {
    try {
      await deleteEmpresa(id)
      setEmpresas(empresas.filter(e => e.id !== id))
      showSuccess('Empresa excluída com sucesso!')
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao excluir empresa')
      showError('Erro ao excluir empresa', error.message)
      throw error
    }
  }

  return {
    empresas,
    loading,
    error,
    refetch: fetchEmpresas,
    create,
    update,
    remove,
  }
}

export function useEmpresa(id: string | null) {
  const [empresa, setEmpresa] = useState<Empresa | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    if (!id) {
      setLoading(false)
      return
    }

    const fetchEmpresa = async () => {
      try {
        setLoading(true)
        setError(null)
        const data = await getEmpresaById(id)
        setEmpresa(data)
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Erro ao carregar empresa')
        setError(error)
        showError('Erro ao carregar empresa', error.message)
      } finally {
        setLoading(false)
      }
    }

    fetchEmpresa()
  }, [id])

  return { empresa, loading, error }
}

'use client'

import { useEffect, useState } from 'react'
import { 
  getContatos, 
  getContatoById,
  createContato,
  updateContato,
  deleteContato 
} from '@/lib/supabase-queries'
import type { Contato } from '@/lib/supabase-types'
import { showError, showSuccess } from '@/lib/toast-utils'

export function useContatos() {
  const [contatos, setContatos] = useState<Contato[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchContatos = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getContatos()
      setContatos(data)
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao carregar contatos')
      setError(error)
      showError('Erro ao carregar contatos', error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchContatos()
  }, [])

  const create = async (contato: Omit<Contato, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>) => {
    try {
      const novoContato = await createContato(contato)
      setContatos([...contatos, novoContato])
      showSuccess('Contato criado com sucesso!')
      return novoContato
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao criar contato')
      showError('Erro ao criar contato', error.message)
      throw error
    }
  }

  const update = async (id: string, contato: Partial<Contato>) => {
    try {
      const contatoAtualizado = await updateContato(id, contato)
      setContatos(contatos.map(c => c.id === id ? contatoAtualizado : c))
      showSuccess('Contato atualizado com sucesso!')
      return contatoAtualizado
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao atualizar contato')
      showError('Erro ao atualizar contato', error.message)
      throw error
    }
  }

  const remove = async (id: string) => {
    try {
      await deleteContato(id)
      setContatos(contatos.filter(c => c.id !== id))
      showSuccess('Contato excluído com sucesso!')
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao excluir contato')
      showError('Erro ao excluir contato', error.message)
      throw error
    }
  }

  return {
    contatos,
    loading,
    error,
    refetch: fetchContatos,
    create,
    update,
    remove,
  }
}


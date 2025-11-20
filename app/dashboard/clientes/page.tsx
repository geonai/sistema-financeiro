'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { IconPlus, IconSearch, IconLoader2, IconEdit, IconTrash, IconEye } from '@tabler/icons-react'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { getEmpresas, deleteEmpresa } from '@/lib/supabase-queries'
import { useEmpresas } from '@/hooks/use-empresas'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import type { Empresa } from '@/lib/supabase-types'
import { ModalEmpresaRapido } from '@/components/entidades/modal-empresa-rapido'
import { getContratos } from '@/lib/supabase-queries'

export default function ClientesPage() {
  const [busca, setBusca] = useState('')
  const [modalAberto, setModalAberto] = useState(false)
  const [clientes, setClientes] = useState<Empresa[]>([])
  const [loading, setLoading] = useState(true)
  const [estatisticas, setEstatisticas] = useState({
    total: 0,
    ativos: 0,
    comContratos: 0,
    valorTotalContratos: 0,
  })

  useEffect(() => {
    loadClientes()
  }, [])

  async function loadClientes() {
    try {
      setLoading(true)
      const dados = await getEmpresas('cliente')
      setClientes(dados || [])

      // Calcular estatísticas
      const ativos = (dados || []).filter((c: Empresa) => c.ativo).length
      
      // Buscar contratos para calcular valor total
      const contratos = await getContratos('ativo')
      const clientesComContratos = new Set<string>()
      let valorTotal = 0

      ;(contratos || []).forEach((contrato: any) => {
        if (contrato.empresa_id) {
          clientesComContratos.add(contrato.empresa_id)
          valorTotal += parseFloat(contrato.valor_total?.toString() || '0')
        }
      })

      setEstatisticas({
        total: dados?.length || 0,
        ativos,
        comContratos: clientesComContratos.size,
        valorTotalContratos: valorTotal,
      })
    } catch (error: any) {
      toast.error('Erro ao carregar clientes', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  const clientesFiltrados = clientes.filter((cliente) => {
    const matchBusca =
      cliente.nome_razao_social?.toLowerCase().includes(busca.toLowerCase()) ||
      cliente.nome_fantasia?.toLowerCase().includes(busca.toLowerCase()) ||
      cliente.cnpj?.toLowerCase().includes(busca.toLowerCase()) ||
      cliente.email?.toLowerCase().includes(busca.toLowerCase())
    return matchBusca
  })

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este cliente?')) return

    try {
      await deleteEmpresa(id)
      toast.success('Cliente excluído com sucesso!')
      loadClientes()
    } catch (error: any) {
      toast.error('Erro ao excluir cliente', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Clientes Ativos' },
        ]}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Clientes Ativos</h1>
          <p className="text-muted-foreground">
            Gerencie seus clientes e visualize estatísticas
          </p>
        </div>
        <ModalEmpresaRapido
          open={modalAberto}
          onOpenChange={setModalAberto}
          onSuccess={async (empresa: Empresa) => {
            await loadClientes()
            toast.success('Cliente criado com sucesso!')
          }}
          tipoEntidade="cliente"
        >
          <Button onClick={() => setModalAberto(true)}>
            <IconPlus className="mr-2 h-4 w-4" />
            Novo Cliente
          </Button>
        </ModalEmpresaRapido>
      </div>

      {/* Estatísticas */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total de Clientes</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="text-2xl font-bold">{estatisticas.total}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Clientes Ativos</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="text-2xl font-bold text-green-600">{estatisticas.ativos}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Com Contratos</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="text-2xl font-bold text-blue-600">{estatisticas.comContratos}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Valor Total em Contratos</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <div className="text-2xl font-bold">
                {new Intl.NumberFormat('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                }).format(estatisticas.valorTotalContratos)}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <IconSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome, CNPJ, email..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabela de Clientes */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Clientes</CardTitle>
          <CardDescription>
            {clientesFiltrados.length} cliente(s) encontrado(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : clientesFiltrados.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum cliente encontrado
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome/Razão Social</TableHead>
                  <TableHead>Nome Fantasia</TableHead>
                  <TableHead>CNPJ/CPF</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Telefone</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clientesFiltrados.map((cliente) => (
                  <TableRow key={cliente.id}>
                    <TableCell className="font-medium">
                      {cliente.nome_razao_social}
                    </TableCell>
                    <TableCell>{cliente.nome_fantasia || '-'}</TableCell>
                    <TableCell className="font-mono text-sm">
                      {cliente.cnpj || '-'}
                    </TableCell>
                    <TableCell>{cliente.email || '-'}</TableCell>
                    <TableCell>{cliente.telefone || '-'}</TableCell>
                    <TableCell>
                      {cliente.ativo ? (
                        <Badge variant="default">Ativo</Badge>
                      ) : (
                        <Badge variant="secondary">Inativo</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="sm">
                          <IconEye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm">
                          <IconEdit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(cliente.id)}
                        >
                          <IconTrash className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}


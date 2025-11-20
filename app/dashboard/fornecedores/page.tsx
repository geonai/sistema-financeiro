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
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import type { Empresa } from '@/lib/supabase-types'
import { ModalEmpresaRapido } from '@/components/entidades/modal-empresa-rapido'
import { getPedidosCompra } from '@/lib/supabase-queries'

export default function FornecedoresPage() {
  const [busca, setBusca] = useState('')
  const [modalAberto, setModalAberto] = useState(false)
  const [fornecedores, setFornecedores] = useState<Empresa[]>([])
  const [loading, setLoading] = useState(true)
  const [estatisticas, setEstatisticas] = useState({
    total: 0,
    ativos: 0,
    totalCompras: 0,
    valorTotalCompras: 0,
  })

  useEffect(() => {
    loadFornecedores()
  }, [])

  async function loadFornecedores() {
    try {
      setLoading(true)
      const dados = await getEmpresas('fornecedor')
      setFornecedores(dados || [])

      // Calcular estatísticas
      const ativos = (dados || []).filter((f: Empresa) => f.ativo).length
      
      // Buscar pedidos de compra para calcular estatísticas
      const pedidos = await getPedidosCompra()
      const fornecedoresComCompras = new Set<string>()
      let valorTotal = 0
      let totalCompras = 0

      ;(pedidos || []).forEach((pedido: any) => {
        if (pedido.fornecedor_id) {
          fornecedoresComCompras.add(pedido.fornecedor_id)
          valorTotal += parseFloat(pedido.valor_total?.toString() || '0')
          totalCompras++
        }
      })

      setEstatisticas({
        total: dados?.length || 0,
        ativos,
        totalCompras,
        valorTotalCompras: valorTotal,
      })
    } catch (error: any) {
      toast.error('Erro ao carregar fornecedores', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  const fornecedoresFiltrados = fornecedores.filter((fornecedor) => {
    const matchBusca =
      fornecedor.nome_razao_social?.toLowerCase().includes(busca.toLowerCase()) ||
      fornecedor.nome_fantasia?.toLowerCase().includes(busca.toLowerCase()) ||
      fornecedor.cnpj?.toLowerCase().includes(busca.toLowerCase()) ||
      fornecedor.email?.toLowerCase().includes(busca.toLowerCase())
    return matchBusca
  })

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este fornecedor?')) return

    try {
      await deleteEmpresa(id)
      toast.success('Fornecedor excluído com sucesso!')
      loadFornecedores()
    } catch (error: any) {
      toast.error('Erro ao excluir fornecedor', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Fornecedores' },
        ]}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Fornecedores</h1>
          <p className="text-muted-foreground">
            Gerencie seus fornecedores e visualize estatísticas de compras
          </p>
        </div>
        <Button onClick={() => setModalAberto(true)}>
          <IconPlus className="mr-2 h-4 w-4" />
          Novo Fornecedor
        </Button>
        
        <ModalEmpresaRapido
          open={modalAberto}
          onOpenChange={setModalAberto}
          onSuccess={async (empresa: Empresa) => {
            await loadFornecedores()
            toast.success('Fornecedor criado com sucesso!')
          }}
          tipoEntidade="fornecedor"
        />
      </div>

      {/* Estatísticas */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total de Fornecedores</CardTitle>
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
            <CardTitle className="text-sm font-medium">Fornecedores Ativos</CardTitle>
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
            <CardTitle className="text-sm font-medium">Total de Compras</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="text-2xl font-bold text-blue-600">{estatisticas.totalCompras}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Valor Total em Compras</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <div className="text-2xl font-bold">
                {new Intl.NumberFormat('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                }).format(estatisticas.valorTotalCompras)}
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

      {/* Tabela de Fornecedores */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Fornecedores</CardTitle>
          <CardDescription>
            {fornecedoresFiltrados.length} fornecedor(es) encontrado(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : fornecedoresFiltrados.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum fornecedor encontrado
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
                {fornecedoresFiltrados.map((fornecedor) => (
                  <TableRow key={fornecedor.id}>
                    <TableCell className="font-medium">
                      {fornecedor.nome_razao_social}
                    </TableCell>
                    <TableCell>{fornecedor.nome_fantasia || '-'}</TableCell>
                    <TableCell className="font-mono text-sm">
                      {fornecedor.cnpj || '-'}
                    </TableCell>
                    <TableCell>{fornecedor.email || '-'}</TableCell>
                    <TableCell>{fornecedor.telefone || '-'}</TableCell>
                    <TableCell>
                      {fornecedor.ativo ? (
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
                          onClick={() => handleDelete(fornecedor.id)}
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


'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { IconPlus, IconSearch, IconUpload, IconLoader2, IconEdit, IconTrash } from '@tabler/icons-react'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { getProdutos, deleteProduto } from '@/lib/supabase-queries'
import { ModalProduto } from '@/components/produtos/modal-produto'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import Link from 'next/link'

export default function ProdutosPage() {
  const [produtos, setProdutos] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [busca, setBusca] = useState('')
  const [produtoEditando, setProdutoEditando] = useState<any>(null)
  const [modalAberto, setModalAberto] = useState(false)

  useEffect(() => {
    loadProdutos()
  }, [busca])

  async function loadProdutos() {
    try {
      setLoading(true)
      const dados = await getProdutos(busca || undefined)
      setProdutos(dados || [])
    } catch (error: any) {
      toast.error('Erro ao carregar produtos', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Tem certeza que deseja excluir este produto?')) return

    try {
      await deleteProduto(id)
      toast.success('Produto excluído com sucesso!')
      loadProdutos()
    } catch (error: any) {
      toast.error('Erro ao excluir produto', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  function handleEdit(produto: any) {
    setProdutoEditando(produto)
    setModalAberto(true)
  }

  function handleNovo() {
    setProdutoEditando(null)
    setModalAberto(true)
  }

  function handleModalClose() {
    setModalAberto(false)
    setProdutoEditando(null)
    loadProdutos()
  }

  if (loading && produtos.length === 0) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Produtos' },
        ]}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Produtos</h1>
          <p className="text-muted-foreground">
            Gerencie seu catálogo de produtos
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/produtos/importar">
            <Button variant="outline">
              <IconUpload className="mr-2 h-4 w-4" />
              Importar
            </Button>
          </Link>
          <Button onClick={handleNovo}>
            <IconPlus className="mr-2 h-4 w-4" />
            Novo Produto
          </Button>
        </div>
      </div>

      {/* Busca */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <IconSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome ou código..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      {/* Tabela de Produtos */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Produtos</CardTitle>
          <CardDescription>
            {produtos.length} produto(s) encontrado(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {produtos.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {busca ? 'Nenhum produto encontrado' : 'Nenhum produto cadastrado'}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Código</TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead>Unidade</TableHead>
                  <TableHead>Preço Compra</TableHead>
                  <TableHead>Preço Venda</TableHead>
                  <TableHead>Estoque</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {produtos.map((produto) => (
                  <TableRow key={produto.id}>
                    <TableCell className="font-mono text-sm">
                      {produto.codigo || '-'}
                    </TableCell>
                    <TableCell className="font-medium">
                      {produto.nome}
                    </TableCell>
                    <TableCell>{produto.unidade_medida}</TableCell>
                    <TableCell>
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(produto.preco_compra || 0)}
                    </TableCell>
                    <TableCell>
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(produto.preco_venda || 0)}
                    </TableCell>
                    <TableCell>
                      {produto.estoque_atual?.toFixed(3) || '0.000'} {produto.unidade_medida}
                    </TableCell>
                    <TableCell>
                      <Badge variant={produto.ativo ? 'default' : 'secondary'}>
                        {produto.ativo ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(produto)}
                        >
                          <IconEdit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(produto.id)}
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

      {/* Modal de Produto */}
      <ModalProduto
        produto={produtoEditando}
        open={modalAberto}
        onOpenChange={setModalAberto}
        onSuccess={handleModalClose}
      />
    </div>
  )
}


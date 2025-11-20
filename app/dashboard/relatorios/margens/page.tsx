'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { IconTrendingUp, IconTrendingDown, IconLoader2 } from '@tabler/icons-react'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { calcularMargemProduto, getProdutos, getPedidosCompra } from '@/lib/supabase-queries'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'

export default function MargensPage() {
  const [loading, setLoading] = useState(true)
  const [produtos, setProdutos] = useState<any[]>([])
  const [pedidos, setPedidos] = useState<any[]>([])
  const [margens, setMargens] = useState<any[]>([])

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [produtosData, pedidosData] = await Promise.all([
        getProdutos(),
        getPedidosCompra(),
      ])
      
      setProdutos(produtosData || [])
      setPedidos(pedidosData || [])

      // Calcular margens para produtos que têm pedidos de compra
      const margensCalculadas = await Promise.all(
        produtosData.map(async (produto) => {
          try {
            // Buscar pedido de compra mais recente para este produto
            const pedidoProduto = pedidosData
              ?.flatMap((p: any) => p.itens || [])
              .find((item: any) => item.produto_id === produto.id)

            if (pedidoProduto) {
              const margem = await calcularMargemProduto(
                produto.id,
                pedidoProduto.pedido_id
              )
              return margem
            } else {
              // Calcular margem baseada apenas no produto
              const margem = await calcularMargemProduto(produto.id)
              return margem
            }
          } catch (error) {
            console.error(`Erro ao calcular margem para produto ${produto.id}:`, error)
            return null
          }
        })
      )

      setMargens(margensCalculadas.filter((m) => m !== null))
    } catch (error: any) {
      toast.error('Erro ao carregar dados de margem', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  const margemMedia = margens.length > 0
    ? margens.reduce((sum, m) => sum + (m.margem_percentual || 0), 0) / margens.length
    : 0

  const margemTotal = margens.reduce((sum, m) => sum + (m.margem_bruta || 0), 0)

  return (
    <div className="flex flex-col gap-6 p-6">
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Relatórios', href: '/dashboard/relatorios' },
          { label: 'Margens' },
        ]}
      />

      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Análise de Margens</h1>
        <p className="text-muted-foreground">
          Comparação entre custos de compra e preços de venda
        </p>
      </div>

      {/* Cards de Resumo */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Margem Média
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {margemMedia.toFixed(2)}%
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Lucro Total Estimado
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(margemTotal)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Produtos Analisados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {margens.length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabela de Margens */}
      <Card>
        <CardHeader>
          <CardTitle>Margens por Produto</CardTitle>
          <CardDescription>
            Análise detalhada de margem de cada produto
          </CardDescription>
        </CardHeader>
        <CardContent>
          {margens.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum produto com dados de margem encontrado
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produto</TableHead>
                  <TableHead>Custo de Compra</TableHead>
                  <TableHead>Preço de Venda</TableHead>
                  <TableHead>Margem Bruta</TableHead>
                  <TableHead>% Margem</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {margens.map((margem) => {
                  const isPositiva = margem.margem_bruta >= 0
                  const isAlta = margem.margem_percentual >= 30

                  return (
                    <TableRow key={margem.produto_id}>
                      <TableCell className="font-medium">
                        {margem.produto?.codigo ? `${margem.produto.codigo} - ` : ''}
                        {margem.produto?.nome || 'Produto não encontrado'}
                      </TableCell>
                      <TableCell>
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        }).format(margem.custo_compra || 0)}
                      </TableCell>
                      <TableCell>
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        }).format(margem.preco_venda || 0)}
                      </TableCell>
                      <TableCell>
                        <div className={`flex items-center gap-2 font-semibold ${isPositiva ? 'text-green-600' : 'text-red-600'}`}>
                          {isPositiva ? (
                            <IconTrendingUp className="h-4 w-4" />
                          ) : (
                            <IconTrendingDown className="h-4 w-4" />
                          )}
                          {new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          }).format(margem.margem_bruta || 0)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={isAlta ? 'default' : isPositiva ? 'secondary' : 'destructive'}>
                          {margem.margem_percentual?.toFixed(2) || '0.00'}%
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {isPositiva ? (
                          <Badge variant="default">Lucrativo</Badge>
                        ) : (
                          <Badge variant="destructive">Prejuízo</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}


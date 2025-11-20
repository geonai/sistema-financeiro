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
import { IconLoader2 } from '@tabler/icons-react'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { getPagamentosPorEmpresa } from '@/lib/supabase-queries'
import { useEmpresas } from '@/hooks/use-empresas'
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

export default function RelatorioEmpresasPage() {
  const [loading, setLoading] = useState(true)
  const [periodo, setPeriodo] = useState<string>(format(new Date(), 'yyyy-MM'))
  const [empresaSelecionada, setEmpresaSelecionada] = useState<string>('')
  const [dados, setDados] = useState<any>(null)

  const { empresas } = useEmpresas()

  useEffect(() => {
    if (empresaSelecionada) {
      loadData()
    } else {
      setDados(null)
    }
  }, [periodo, empresaSelecionada])

  async function loadData() {
    if (!empresaSelecionada) return

    try {
      setLoading(true)
      const resultado = await getPagamentosPorEmpresa(empresaSelecionada, periodo)
      setDados(resultado)
    } catch (error: any) {
      toast.error('Erro ao carregar dados', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  if (loading && !dados) {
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
          { label: 'Relatórios', href: '/dashboard/relatorios' },
          { label: 'Pagamentos por Empresa' },
        ]}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Pagamentos por Empresa</h1>
          <p className="text-muted-foreground">
            Rastreie o que cada empresa pagou no período
          </p>
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <Select
              value={empresaSelecionada}
              onValueChange={setEmpresaSelecionada}
            >
              <SelectTrigger className="w-[300px]">
                <SelectValue placeholder="Selecione uma empresa" />
              </SelectTrigger>
              <SelectContent>
                {empresas.map((empresa) => (
                  <SelectItem key={empresa.id} value={empresa.id}>
                    {empresa.nome_razao_social}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={periodo}
              onValueChange={setPeriodo}
            >
              <SelectTrigger className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 12 }, (_, i) => {
                  const data = new Date()
                  data.setMonth(data.getMonth() - i)
                  const periodoValue = format(data, 'yyyy-MM')
                  const periodoLabel = format(data, 'MMMM yyyy', { locale: ptBR })
                  return (
                    <SelectItem key={periodoValue} value={periodoValue}>
                      {periodoLabel}
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Dados */}
      {dados ? (
        <>
          {/* Cards de Resumo */}
          <div className="grid gap-4 md:grid-cols-5">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Custos Fixos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dados.custos_fixos || 0)}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Custos Variáveis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dados.custos_variaveis || 0)}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Despesas Fixas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dados.despesas_fixas || 0)}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Despesas Variáveis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dados.despesas_variaveis || 0)}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-primary">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dados.total || 0)}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Tabela de Transações */}
          <Card>
            <CardHeader>
              <CardTitle>Transações Detalhadas</CardTitle>
              <CardDescription>
                {dados.transacoes?.length || 0} transação(ões) encontrada(s)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {dados.transacoes?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Nenhuma transação encontrada para este período
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Descrição</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead className="text-right">Valor</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dados.transacoes.map((transacao: any) => (
                      <TableRow key={transacao.id}>
                        <TableCell>
                          {format(new Date(transacao.data_transacao), "dd/MM/yyyy", { locale: ptBR })}
                        </TableCell>
                        <TableCell>{transacao.descricao}</TableCell>
                        <TableCell>
                          {transacao.categoria?.nome || '-'}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {transacao.categoria?.tipo_financeiro?.replace('_', ' ') || '-'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          }).format(parseFloat(transacao.valor?.toString() || '0'))}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardContent className="py-12">
            <div className="text-center text-muted-foreground">
              Selecione uma empresa para visualizar os dados
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}


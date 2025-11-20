'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { IconTrendingUp, IconTrendingDown, IconAlertCircle, IconLoader2 } from '@tabler/icons-react'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { getAdimplenciaPorEmpresa, calcularAdimplencia } from '@/lib/supabase-queries'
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

export default function AdimplenciaPage() {
  const [loading, setLoading] = useState(true)
  const [periodo, setPeriodo] = useState<string>(format(new Date(), 'yyyy-MM'))
  const [dadosAdimplencia, setDadosAdimplencia] = useState<any[]>([])
  const [dadosGerais, setDadosGerais] = useState<any>(null)

  useEffect(() => {
    loadData()
  }, [periodo])

  async function loadData() {
    try {
      setLoading(true)
      const [porEmpresa, geral] = await Promise.all([
        getAdimplenciaPorEmpresa(periodo),
        calcularAdimplencia(undefined, periodo),
      ])
      setDadosAdimplencia(porEmpresa || [])
      setDadosGerais(geral)
    } catch (error: any) {
      toast.error('Erro ao carregar dados de adimplência', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  function getStatusAdimplencia(percentual: number) {
    if (percentual >= 95) return { label: 'Adimplente', variant: 'default' as const, icon: IconTrendingUp }
    if (percentual >= 80) return { label: 'Atenção', variant: 'secondary' as const, icon: IconAlertCircle }
    return { label: 'Inadimplente', variant: 'destructive' as const, icon: IconTrendingDown }
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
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
          { label: 'Adimplência' },
        ]}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Análise de Adimplência</h1>
          <p className="text-muted-foreground">
            Acompanhe o status de pagamento dos seus clientes
          </p>
        </div>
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

      {/* Cards de Resumo Geral */}
      {dadosGerais && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total a Receber
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {new Intl.NumberFormat('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                }).format(dadosGerais.totalAReceber || 0)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                % Adimplência
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {dadosGerais.percentualAdimplencia?.toFixed(2) || '0.00'}%
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Vencido
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {new Intl.NumberFormat('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                }).format(dadosGerais.totalVencido || 0)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Dias Médios de Atraso
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {dadosGerais.diasMediosAtraso || 0} dias
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tabela por Empresa */}
      <Card>
        <CardHeader>
          <CardTitle>Adimplência por Cliente</CardTitle>
          <CardDescription>
            Análise detalhada do status de pagamento de cada cliente
          </CardDescription>
        </CardHeader>
        <CardContent>
          {dadosAdimplencia.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum dado encontrado para o período selecionado
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Total a Receber</TableHead>
                  <TableHead>Total Recebido</TableHead>
                  <TableHead>Total Vencido</TableHead>
                  <TableHead>% Adimplência</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Dias Atraso</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dadosAdimplencia.map((item) => {
                  const status = getStatusAdimplencia(item.percentualAdimplencia || 0)
                  const StatusIcon = status.icon

                  return (
                    <TableRow key={item.empresa.id}>
                      <TableCell className="font-medium">
                        {item.empresa.nome_razao_social}
                      </TableCell>
                      <TableCell>
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        }).format(item.totalAReceber || 0)}
                      </TableCell>
                      <TableCell className="text-green-600">
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        }).format(item.totalRecebido || 0)}
                      </TableCell>
                      <TableCell className="text-red-600">
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        }).format(item.totalVencido || 0)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <StatusIcon className="h-4 w-4" />
                          <span className="font-semibold">
                            {item.percentualAdimplencia?.toFixed(2) || '0.00'}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={status.variant}>
                          {status.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {item.diasMediosAtraso || 0} dias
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


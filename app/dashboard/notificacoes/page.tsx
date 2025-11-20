'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { IconAlertCircle, IconCalendar, IconLoader2, IconX } from '@tabler/icons-react'
import { getLancamentosVencendo, getContratosProximosVencimento } from '@/lib/supabase-queries'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import Link from 'next/link'
import { toast } from 'sonner'

interface LancamentoVencendo {
  id: string
  tipo_lancamento: 'conta_pagar' | 'conta_receber'
  descricao: string
  valor: number
  data_vencimento: string
  empresa_nome?: string
  categoria_nome?: string
}

interface ContratoVencendo {
  id: string
  numero_contrato: string
  descricao: string
  valor_total: number
  data_fim?: string
  tipo_documento?: 'nota_fiscal' | 'recibo_pagamento' | 'nenhum'
  dias_aviso_vencimento?: number
  empresa_nome?: string
}

export default function NotificacoesPage() {
  const [lancamentos, setLancamentos] = useState<LancamentoVencendo[]>([])
  const [contratos, setContratos] = useState<ContratoVencendo[]>([])
  const [loading, setLoading] = useState(true)
  const [dias, setDias] = useState(7)

  useEffect(() => {
    async function loadVencimentos() {
      try {
        setLoading(true)
        const [dataLancamentos, dataContratos] = await Promise.all([
          getLancamentosVencendo(dias),
          getContratosProximosVencimento(dias)
        ])
        
        const lancamentosFormatados: LancamentoVencendo[] = (dataLancamentos || []).map((l: any) => ({
          id: l.id,
          tipo_lancamento: l.tipo_lancamento,
          descricao: l.descricao,
          valor: parseFloat(l.valor?.toString() || '0'),
          data_vencimento: l.data_vencimento,
          empresa_nome: l.empresa?.nome_razao_social,
          categoria_nome: l.categoria?.nome,
        }))

        const contratosFormatados: ContratoVencendo[] = (dataContratos || []).map((c: any) => ({
          id: c.id,
          numero_contrato: c.numero_contrato,
          descricao: c.descricao,
          valor_total: parseFloat(c.valor_total?.toString() || '0'),
          data_fim: c.data_fim,
          tipo_documento: c.tipo_documento,
          dias_aviso_vencimento: c.dias_aviso_vencimento || 10,
          empresa_nome: c.empresa?.nome_razao_social,
        }))

        setLancamentos(lancamentosFormatados)
        setContratos(contratosFormatados)
      } catch (error: any) {
        console.error('Erro ao carregar vencimentos:', error)
        toast.error('Erro ao carregar notificações', {
          description: error.message || 'Tente novamente.',
        })
      } finally {
        setLoading(false)
      }
    }

    loadVencimentos()
  }, [dias])

  const getUrgencia = (dataVencimento: string) => {
    const hoje = new Date()
    hoje.setHours(0, 0, 0, 0)
    const vencimento = new Date(dataVencimento)
    vencimento.setHours(0, 0, 0, 0)
    
    const diffDias = Math.floor((vencimento.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24))
    
    if (diffDias < 0) return { label: 'Vencida', color: 'bg-red-500', textColor: 'text-red-700 dark:text-red-400' }
    if (diffDias <= 1) return { label: 'Hoje/Amanhã', color: 'bg-red-500', textColor: 'text-red-700 dark:text-red-400' }
    if (diffDias <= 3) return { label: 'Urgente', color: 'bg-orange-500', textColor: 'text-orange-700 dark:text-orange-400' }
    return { label: 'Próximo', color: 'bg-yellow-500', textColor: 'text-yellow-700 dark:text-yellow-400' }
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <Skeleton className="h-9 w-64" />
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const lancamentosOrdenados = [...lancamentos].sort((a, b) => {
    const dataA = new Date(a.data_vencimento).getTime()
    const dataB = new Date(b.data_vencimento).getTime()
    return dataA - dataB
  })

  const contasPagar = lancamentosOrdenados.filter((l) => l.tipo_lancamento === 'conta_pagar')
  const contasReceber = lancamentosOrdenados.filter((l) => l.tipo_lancamento === 'conta_receber')
  const valorTotalPagar = contasPagar.reduce((acc, l) => acc + l.valor, 0)
  const valorTotalReceber = contasReceber.reduce((acc, l) => acc + l.valor, 0)

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Breadcrumbs */}
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Notificações' },
        ]}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Notificações e Alertas</h1>
          <p className="text-muted-foreground mt-2">
            Acompanhe contas vencendo e alertas importantes
          </p>
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Período</label>
              <Select value={dias.toString()} onValueChange={(value) => setDias(parseInt(value))}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="3">Próximos 3 dias</SelectItem>
                  <SelectItem value="7">Próximos 7 dias</SelectItem>
                  <SelectItem value="15">Próximos 15 dias</SelectItem>
                  <SelectItem value="30">Próximos 30 dias</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Resumo */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-red-600 dark:text-red-400">Contas a Pagar</CardTitle>
            <CardDescription>
              {contasPagar.length} conta(s) vencendo
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-red-600 dark:text-red-400">
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
                minimumFractionDigits: 0,
              }).format(valorTotalPagar)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-green-600 dark:text-green-400">Contas a Receber</CardTitle>
            <CardDescription>
              {contasReceber.length} conta(s) vencendo
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-green-600 dark:text-green-400">
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
                minimumFractionDigits: 0,
              }).format(valorTotalReceber)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Contratos que precisam de nota/recibo */}
      {contratos.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconAlertCircle className="h-5 w-5 text-orange-600" />
              Contratos - Envio de Documentos
            </CardTitle>
            <CardDescription>
              {contratos.length} contrato(s) precisam ter {contratos[0]?.tipo_documento === 'nota_fiscal' ? 'nota fiscal' : 'recibo'} enviado
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {contratos.map((contrato) => {
                const dataVencimento = contrato.data_fim ? new Date(contrato.data_fim) : null
                const diasAviso = contrato.dias_aviso_vencimento || 10
                const hoje = new Date()
                hoje.setHours(0, 0, 0, 0)
                
                let diasRestantes = null
                if (dataVencimento) {
                  dataVencimento.setHours(0, 0, 0, 0)
                  diasRestantes = Math.floor((dataVencimento.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24))
                }

                return (
                  <Link
                    key={contrato.id}
                    href="/dashboard/financeiro/contratos"
                    className="block p-4 border rounded-lg hover:bg-accent transition-colors bg-orange-50 dark:bg-orange-950/20 border-orange-200 dark:border-orange-900"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline" className="bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300">
                            {contrato.tipo_documento === 'nota_fiscal' ? 'Nota Fiscal' : contrato.tipo_documento === 'recibo_pagamento' ? 'Recibo' : 'Documento'}
                          </Badge>
                          {diasRestantes !== null && (
                            <Badge variant={diasRestantes <= diasAviso ? "destructive" : "secondary"}>
                              {diasRestantes <= 0 ? 'Vencido' : `${diasRestantes} dia(s) restante(s)`}
                            </Badge>
                          )}
                        </div>
                        <p className="font-medium mb-1">{contrato.numero_contrato}</p>
                        <p className="text-sm text-muted-foreground mb-2">{contrato.descricao}</p>
                        {contrato.empresa_nome && (
                          <p className="text-sm text-muted-foreground mb-2">
                            {contrato.empresa_nome}
                          </p>
                        )}
                        {dataVencimento && (
                          <p className="text-xs text-muted-foreground">
                            Vencimento: {format(dataVencimento, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                          </p>
                        )}
                        <p className="text-xs text-orange-600 dark:text-orange-400 mt-2 font-medium">
                          ⚠️ Enviar {contrato.tipo_documento === 'nota_fiscal' ? 'nota fiscal' : 'recibo'} {diasAviso} dias antes do vencimento
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                          {new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                            minimumFractionDigits: 0,
                          }).format(contrato.valor_total)}
                        </p>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Lista de Vencimentos */}
      <Card>
        <CardHeader>
          <CardTitle>Vencimentos Próximos</CardTitle>
          <CardDescription>
            {lancamentosOrdenados.length} conta(s) vencendo nos próximos {dias} dias
          </CardDescription>
        </CardHeader>
        <CardContent>
          {lancamentosOrdenados.length === 0 ? (
            <div className="text-center py-12">
              <IconCalendar className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhum vencimento próximo</h3>
              <p className="text-muted-foreground">
                Não há contas vencendo nos próximos {dias} dias
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {lancamentosOrdenados.map((lancamento) => {
                const urgencia = getUrgencia(lancamento.data_vencimento)
                const vencimento = new Date(lancamento.data_vencimento)
                const linkHref = lancamento.tipo_lancamento === 'conta_pagar'
                  ? '/dashboard/financeiro/contas-pagar'
                  : '/dashboard/financeiro/contas-receber'

                return (
                  <Link
                    key={lancamento.id}
                    href={linkHref}
                    className="block p-4 border rounded-lg hover:bg-accent transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge
                            variant="secondary"
                            className={`${urgencia.color} ${urgencia.textColor} border-none`}
                          >
                            {urgencia.label}
                          </Badge>
                          <Badge variant="outline">
                            {lancamento.tipo_lancamento === 'conta_pagar' ? 'A Pagar' : 'A Receber'}
                          </Badge>
                          {lancamento.categoria_nome && (
                            <Badge variant="secondary">
                              {lancamento.categoria_nome}
                            </Badge>
                          )}
                        </div>
                        <p className="font-medium mb-1">{lancamento.descricao}</p>
                        {lancamento.empresa_nome && (
                          <p className="text-sm text-muted-foreground mb-2">
                            {lancamento.empresa_nome}
                          </p>
                        )}
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <IconCalendar className="h-4 w-4" />
                            {format(vencimento, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                          </span>
                          {Math.floor((vencimento.getTime() - new Date().setHours(0, 0, 0, 0)) / (1000 * 60 * 60 * 24)) < 0 && (
                            <Badge variant="destructive" className="text-xs">
                              Vencida há {Math.abs(Math.floor((vencimento.getTime() - new Date().setHours(0, 0, 0, 0)) / (1000 * 60 * 60 * 24)))} dia(s)
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p
                          className={`text-2xl font-bold ${
                            lancamento.tipo_lancamento === 'conta_pagar'
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-green-600 dark:text-green-400'
                          }`}
                        >
                          {lancamento.tipo_lancamento === 'conta_pagar' ? '-' : '+'}
                          {new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                            minimumFractionDigits: 0,
                          }).format(lancamento.valor)}
                        </p>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}


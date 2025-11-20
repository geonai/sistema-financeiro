'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { IconAlertCircle, IconCalendar, IconArrowRight, IconLoader2 } from '@tabler/icons-react'
import { getLancamentosVencendo } from '@/lib/supabase-queries'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Skeleton } from '@/components/ui/skeleton'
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

export function AlertasVencimento() {
  const [lancamentos, setLancamentos] = useState<LancamentoVencendo[]>([])
  const [loading, setLoading] = useState(true)
  const [dias] = useState(7) // Próximos 7 dias

  useEffect(() => {
    async function loadVencimentos() {
      try {
        setLoading(true)
        const data = await getLancamentosVencendo(dias)
        
        const lancamentosFormatados: LancamentoVencendo[] = (data || []).map((l: any) => ({
          id: l.id,
          tipo_lancamento: l.tipo_lancamento,
          descricao: l.descricao,
          valor: parseFloat(l.valor?.toString() || '0'),
          data_vencimento: l.data_vencimento,
          empresa_nome: l.empresa?.nome_razao_social,
          categoria_nome: l.categoria?.nome,
        }))

        setLancamentos(lancamentosFormatados)

        // Mostrar toast para vencimentos críticos (próximos 3 dias)
        const hoje = new Date()
        hoje.setHours(0, 0, 0, 0)
        const tresDias = new Date(hoje)
        tresDias.setDate(tresDias.getDate() + 3)

        const vencimentosCriticos = lancamentosFormatados.filter((l) => {
          const vencimento = new Date(l.data_vencimento)
          vencimento.setHours(0, 0, 0, 0)
          return vencimento <= tresDias && vencimento >= hoje
        })

        if (vencimentosCriticos.length > 0) {
          toast.warning(`${vencimentosCriticos.length} conta(s) vencendo nos próximos 3 dias!`, {
            description: 'Verifique os alertas de vencimento no dashboard.',
          })
        }
      } catch (error: any) {
        console.error('Erro ao carregar vencimentos:', error)
        toast.error('Erro ao carregar alertas de vencimento', {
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
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48 mb-2" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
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
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <IconAlertCircle className="h-5 w-5 text-orange-600" />
              Alertas de Vencimento
            </CardTitle>
            <CardDescription>
              Contas a vencer nos próximos {dias} dias
            </CardDescription>
          </div>
          <Link href="/dashboard/notificacoes">
            <Button variant="ghost" size="sm">
              Ver todas
              <IconArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        {lancamentosOrdenados.length === 0 ? (
          <div className="text-center py-8">
            <IconCalendar className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              Nenhuma conta vencendo nos próximos {dias} dias
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Resumo */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-red-50 dark:bg-red-950 rounded-lg">
                <p className="text-sm text-muted-foreground mb-1">Contas a Pagar</p>
                <p className="text-lg font-bold text-red-600 dark:text-red-400">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(valorTotalPagar)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {contasPagar.length} conta(s)
                </p>
              </div>
              <div className="p-3 bg-green-50 dark:bg-green-950 rounded-lg">
                <p className="text-sm text-muted-foreground mb-1">Contas a Receber</p>
                <p className="text-lg font-bold text-green-600 dark:text-green-400">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(valorTotalReceber)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {contasReceber.length} conta(s)
                </p>
              </div>
            </div>

            {/* Lista de vencimentos */}
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {lancamentosOrdenados.slice(0, 5).map((lancamento) => {
                const urgencia = getUrgencia(lancamento.data_vencimento)
                const vencimento = new Date(lancamento.data_vencimento)
                const linkHref = lancamento.tipo_lancamento === 'conta_pagar'
                  ? '/dashboard/financeiro/contas-pagar'
                  : '/dashboard/financeiro/contas-receber'

                return (
                  <Link
                    key={lancamento.id}
                    href={linkHref}
                    className="block p-3 border rounded-lg hover:bg-accent transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge
                            variant="secondary"
                            className={`${urgencia.color} ${urgencia.textColor} border-none`}
                          >
                            {urgencia.label}
                          </Badge>
                          <Badge variant="outline">
                            {lancamento.tipo_lancamento === 'conta_pagar' ? 'A Pagar' : 'A Receber'}
                          </Badge>
                        </div>
                        <p className="font-medium truncate">{lancamento.descricao}</p>
                        {lancamento.empresa_nome && (
                          <p className="text-sm text-muted-foreground truncate">
                            {lancamento.empresa_nome}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground mt-1">
                          <IconCalendar className="inline h-3 w-3 mr-1" />
                          Vence em {format(vencimento, "dd 'de' MMMM", { locale: ptBR })}
                        </p>
                      </div>
                      <div className="text-right">
                        <p
                          className={`font-bold ${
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

            {lancamentosOrdenados.length > 5 && (
              <div className="pt-2 border-t">
                <Link href="/dashboard/notificacoes">
                  <Button variant="outline" className="w-full">
                    Ver mais {lancamentosOrdenados.length - 5} vencimento(s)
                    <IconArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}


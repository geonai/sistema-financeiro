'use client'

import { useEffect, useState } from 'react'
import { GraficoFaturamentoEmpresa } from '@/components/financeiro/grafico-faturamento-empresa'
import { GraficoDespesasTipo } from '@/components/financeiro/grafico-despesas-tipo'
import { GraficoROIProjeto } from '@/components/financeiro/grafico-roi-projeto'
import { ContasDiaCard } from '@/components/financeiro/contas-dia-card'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { IconFileText, IconChartBar, IconCash, IconArrowRight, IconTrendingUp } from '@tabler/icons-react'
import Link from 'next/link'
import { getContasDia, getFaturamentoPorEmpresa, getDespesasPorTipo, getROIPorProjeto } from '@/lib/supabase-queries'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { Skeleton } from '@/components/ui/skeleton'
import { format } from 'date-fns'

interface ContaDia {
  id: string
  tipo: 'conta_pagar' | 'conta_receber'
  descricao: string
  valor: number
  empresa_nome?: string
  vencimento: string
  realizado: boolean
}

export default function RelatoriosPage() {
  const [loading, setLoading] = useState(true)
  const [contasDoDia, setContasDoDia] = useState<ContaDia[]>([])
  const [faturamentoData, setFaturamentoData] = useState<any[]>([])
  const [despesasData, setDespesasData] = useState<any[]>([])
  const [roiData, setRoiData] = useState<any[]>([])

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true)
        const periodo = format(new Date(), 'yyyy-MM')
        
        // Carregar dados em paralelo
        const [contas, faturamento, despesas, roi] = await Promise.all([
          getContasDia(),
          getFaturamentoPorEmpresa(periodo),
          getDespesasPorTipo(periodo),
          getROIPorProjeto(),
        ])

        // Processar contas do dia
        const contasFormatadas: ContaDia[] = (contas || []).map((c: any) => ({
          id: c.id,
          tipo: c.tipo_lancamento,
          descricao: c.descricao,
          valor: parseFloat(c.valor?.toString() || '0'),
          empresa_nome: c.empresa_nome,
          vencimento: c.data_vencimento,
          realizado: c.realizado,
        }))
        setContasDoDia(contasFormatadas)
        setFaturamentoData(faturamento || [])
        setDespesasData(despesas || [])
        setRoiData(roi || [])
      } catch (error) {
        console.error('Erro ao carregar dados dos relatórios:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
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
    <div className="flex flex-col gap-6">
      {/* Breadcrumbs */}
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Relatórios' },
        ]}
      />

      {/* Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Relatórios Financeiros</h1>
        <p className="text-muted-foreground">
          Análises detalhadas de faturamento, despesas e retorno sobre investimento
        </p>
      </div>

      {/* Links Rápidos para Relatórios */}
      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4">
        <Card className="hover:bg-accent transition-colors cursor-pointer">
          <Link href="/dashboard/relatorios/dre">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <IconChartBar className="h-8 w-8 text-[hsl(var(--financeiro-indicadores))]" />
                <IconArrowRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent>
              <CardTitle className="mb-2">DRE</CardTitle>
              <CardDescription>
                Demonstração do Resultado do Exercício completa
              </CardDescription>
            </CardContent>
          </Link>
        </Card>

        <Card className="hover:bg-accent transition-colors cursor-pointer">
          <Link href="/dashboard/relatorios/movimentacoes">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <IconCash className="h-8 w-8 text-[hsl(var(--financeiro-receita))]" />
                <IconArrowRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent>
              <CardTitle className="mb-2">Movimentações</CardTitle>
              <CardDescription>
                Registro detalhado de todas as transações financeiras
              </CardDescription>
            </CardContent>
          </Link>
        </Card>

        <Card className="hover:bg-accent transition-colors cursor-pointer">
          <Link href="/dashboard/relatorios/adimplencia">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <IconChartBar className="h-8 w-8 text-green-600" />
                <IconArrowRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent>
              <CardTitle className="mb-2">Adimplência</CardTitle>
              <CardDescription>
                Análise de adimplência e inadimplência por cliente
              </CardDescription>
            </CardContent>
          </Link>
        </Card>

        <Card className="hover:bg-accent transition-colors cursor-pointer">
          <Link href="/dashboard/relatorios/empresas">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <IconFileText className="h-8 w-8 text-[hsl(var(--financeiro-despesas))]" />
              <IconArrowRight className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
              <CardTitle className="mb-2">Pagamentos por Empresa</CardTitle>
              <CardDescription>
                Rastreamento de pagamentos por empresa
              </CardDescription>
            </CardContent>
          </Link>
        </Card>

        <Card className="hover:bg-accent transition-colors cursor-pointer">
          <Link href="/dashboard/relatorios/margens">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <IconTrendingUp className="h-8 w-8 text-blue-600" />
                <IconArrowRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent>
              <CardTitle className="mb-2">Análise de Margens</CardTitle>
            <CardDescription>
                Comparação entre custos de compra e preços de venda
            </CardDescription>
          </CardContent>
          </Link>
        </Card>

        <Card className="hover:bg-accent transition-colors cursor-pointer">
          <Link href="/dashboard/relatorios/dfc">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <IconCash className="h-8 w-8 text-purple-600" />
                <IconArrowRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent>
              <CardTitle className="mb-2">DFC</CardTitle>
              <CardDescription>
                Demonstração de Fluxo de Caixa
              </CardDescription>
            </CardContent>
          </Link>
        </Card>

        <Card className="hover:bg-accent transition-colors cursor-pointer">
          <Link href="/dashboard/relatorios/lucratividade">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <IconTrendingUp className="h-8 w-8 text-green-600" />
                <IconArrowRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent>
              <CardTitle className="mb-2">Lucratividade</CardTitle>
              <CardDescription>
                Análise de lucro bruto, líquido e margens
              </CardDescription>
            </CardContent>
          </Link>
        </Card>

        <Card className="hover:bg-accent transition-colors cursor-pointer">
          <Link href="/dashboard/relatorios/ponto-equilibrio">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <IconChartBar className="h-8 w-8 text-orange-600" />
                <IconArrowRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent>
              <CardTitle className="mb-2">Ponto de Equilíbrio</CardTitle>
              <CardDescription>
                Calcule o ponto de equilíbrio da empresa
              </CardDescription>
            </CardContent>
          </Link>
        </Card>
      </div>

      {/* Contas do dia */}
      <ContasDiaCard contas={contasDoDia} />

      {/* Faturamento por empresa */}
      <GraficoFaturamentoEmpresa data={faturamentoData} />

      {/* Despesas por tipo */}
      <GraficoDespesasTipo data={despesasData} />

      {/* ROI por projeto */}
      <GraficoROIProjeto data={roiData} />
    </div>
  )
}

'use client'

import { useEffect, useState } from 'react'
import { SectionCards } from '@/components/section-cards'
import { GraficoFaturamentoEmpresa } from '@/components/financeiro/grafico-faturamento-empresa'
import { GraficoDespesasTipo } from '@/components/financeiro/grafico-despesas-tipo'
import { GraficoIndicadores } from '@/components/financeiro/grafico-indicadores'
import { ContasDiaCard } from '@/components/financeiro/contas-dia-card'
import { GraficoROIProjeto } from '@/components/financeiro/grafico-roi-projeto'
import { AlertasVencimento } from '@/components/dashboard/alertas-vencimento'
import { NotificacoesVencimento } from '@/components/dashboard/notificacoes-vencimento'
import { getContasDia, calcularIndicadoresPeriodo, getContratos } from '@/lib/supabase-queries'
import { Skeleton } from '@/components/ui/skeleton'
import { Card, CardContent } from '@/components/ui/card'
import { IconLoader2 } from '@tabler/icons-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

interface ContaDia {
  id: string
  tipo: 'conta_pagar' | 'conta_receber'
  descricao: string
  valor: number
  empresa_nome?: string
  vencimento: string
  realizado: boolean
}

export default function DashboardPage() {
  const [loading, setLoading] = useState(true)
  const [contasDia, setContasDia] = useState<ContaDia[]>([])
  const [indicadoresData, setIndicadoresData] = useState({
    rentabilidade: 0,
    lucratividade: 0,
    margem_bruta: 0,
    margem_liquida: 0,
  })
  const [faturamentoData, setFaturamentoData] = useState<any[]>([])
  const [despesasData, setDespesasData] = useState<any[]>([])
  const [roiData, setRoiData] = useState<any[]>([])

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true)
        
        // Carregar dados em paralelo
        const [contas, indicadores, contratos] = await Promise.all([
          getContasDia(),
          calcularIndicadoresPeriodo(format(new Date(), 'yyyy-MM')),
          getContratos(),
        ])

        // Processar contas do dia
        const contasFormatadas: ContaDia[] = (contas || []).map((c: any) => ({
          id: c.id,
          tipo: c.tipo_lancamento,
          descricao: c.descricao,
          valor: parseFloat(c.valor) || 0,
          empresa_nome: c.empresa_nome,
          vencimento: c.data_vencimento,
          realizado: c.realizado,
        }))
        setContasDia(contasFormatadas)

        // Processar indicadores
        if (indicadores && indicadores.length > 0) {
          const ind = indicadores[0]
          setIndicadoresData({
            rentabilidade: parseFloat(ind.rentabilidade) || 0,
            lucratividade: parseFloat(ind.margem_lucro_liquida) || 0,
            margem_bruta: parseFloat(ind.margem_lucro_bruta) || 0,
            margem_liquida: parseFloat(ind.margem_lucro_liquida) || 0,
          })
        }

        // Processar faturamento por empresa (dos contratos)
        const faturamentoPorEmpresa = (contratos || []).reduce((acc: any, contrato: any) => {
          const empresaNome = contrato.empresa?.nome_razao_social || 'Sem empresa'
          const mes = format(new Date(contrato.data_criacao), 'yyyy-MM')
          
          if (!acc[empresaNome]) {
            acc[empresaNome] = { empresa: empresaNome, diagonal: 0, g1: 0, outros: 0, total: 0 }
          }
          
          acc[empresaNome].total += parseFloat(contrato.valor_total) || 0
          // Simplificado - pode ser melhorado para agrupar por grupo_despesa
          acc[empresaNome].outros += parseFloat(contrato.valor_total) || 0
          
          return acc
        }, {})
        setFaturamentoData(Object.values(faturamentoPorEmpresa))

        // Despesas - será melhorado quando tivermos transacoes_realizadas
        setDespesasData([])
        setRoiData([])
      } catch (error) {
        console.error('Erro ao carregar dados do dashboard:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  if (loading) {
    return (
      <div className="@container/main flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-8 w-24 mb-2" />
                <Skeleton className="h-12 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardContent className="p-6">
            <Skeleton className="h-64 w-full" />
          </CardContent>
        </Card>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="@container/main flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
      <SectionCards />
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AlertasVencimento />
      <ContasDiaCard contas={contasDia} />
      </div>

      {/* Notificações de Vencimento de Contratos */}
      <NotificacoesVencimento />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {Array.isArray(faturamentoData) && faturamentoData.length > 0 && (
          <GraficoFaturamentoEmpresa data={faturamentoData} />
        )}
        {Array.isArray(despesasData) && despesasData.length > 0 && (
          <GraficoDespesasTipo data={despesasData} />
        )}
      </div>

      <GraficoIndicadores data={indicadoresData} />

      {Array.isArray(roiData) && roiData.length > 0 && (
        <GraficoROIProjeto data={roiData} />
      )}
    </div>
  )
}

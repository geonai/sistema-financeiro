'use client'

import { useEffect, useState } from 'react'
import { CardIndicador } from '@/components/indicadores/card-indicador'
import { GraficoRentabilidade } from '@/components/indicadores/grafico-rentabilidade'
import { GraficoMargens } from '@/components/indicadores/grafico-margens'
import { MetasProgresso } from '@/components/indicadores/metas-progresso'
import { 
  IconCash, 
  IconTrendingUp, 
  IconChartPie,
  IconPercentage,
  IconLoader2
} from '@tabler/icons-react'
import { calcularIndicadoresPeriodo, getHistoricoIndicadores } from '@/lib/supabase-queries'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Skeleton } from '@/components/ui/skeleton'
import { Card, CardContent } from '@/components/ui/card'
import { FiltroPeriodo, type PeriodoSelecionado } from '@/components/financeiro/filtro-periodo'

export default function IndicadoresPage() {
  const [loading, setLoading] = useState(true)
  const [periodo, setPeriodo] = useState<PeriodoSelecionado>({
    tipo: 'mes',
    dataInicio: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    dataFim: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0),
    label: format(new Date(), 'MMMM yyyy', { locale: ptBR }),
  })
  const [indicadores, setIndicadores] = useState({
    receitaTotal: 0,
    lucroLiquido: 0,
    margemLiquida: 0,
    rentabilidade: 0,
    margemBruta: 0,
  })
  const [historico, setHistorico] = useState<any[]>([])

  useEffect(() => {
    async function loadIndicadores() {
      try {
        setLoading(true)
        const periodoStr = format(periodo.dataInicio, 'yyyy-MM')
        
        // Carregar indicadores atuais e histórico em paralelo
        const [resultado, historicoData] = await Promise.all([
          calcularIndicadoresPeriodo(periodo),
          getHistoricoIndicadores(6), // Últimos 6 meses
        ])
        
        if (resultado && resultado.length > 0) {
          const ind = resultado[0]
          setIndicadores({
            receitaTotal: parseFloat(ind.receita_total?.toString() || '0'),
            lucroLiquido: parseFloat(ind.lucro_liquido?.toString() || '0'),
            margemLiquida: parseFloat(ind.margem_lucro_liquida?.toString() || '0'),
            rentabilidade: parseFloat(ind.rentabilidade?.toString() || '0'),
            margemBruta: parseFloat(ind.margem_lucro_bruta?.toString() || '0'),
          })
        }

        // Definir histórico para os gráficos
        setHistorico(historicoData || [])
      } catch (error) {
        console.error('Erro ao carregar indicadores:', error)
      } finally {
        setLoading(false)
      }
    }

    loadIndicadores()
  }, [periodo])

  if (loading) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-5 w-96" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Breadcrumbs */}
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Indicadores' },
        ]}
      />

      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Indicadores Financeiros</h1>
        <p className="text-muted-foreground">
          Acompanhe métricas e indicadores de desempenho financeiro
        </p>
      </div>

      {/* Cards de indicadores principais */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <CardIndicador
          titulo="Receita Total"
          valor={new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL',
            minimumFractionDigits: 0
          }).format(indicadores.receitaTotal)}
          subtitulo="Faturamento do mês"
          tendencia={indicadores.receitaTotal > 0 ? "alta" : "neutro"}
          percentual={0}
          icone={<IconCash className="size-6" />}
          corIcone="bg-green-500/10 text-green-600 dark:text-green-400"
        />
        
        <CardIndicador
          titulo="Lucro Líquido"
          valor={new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL',
            minimumFractionDigits: 0
          }).format(indicadores.lucroLiquido)}
          subtitulo="Resultado do mês"
          tendencia={indicadores.lucroLiquido > 0 ? "alta" : indicadores.lucroLiquido < 0 ? "baixa" : "neutro"}
          percentual={0}
          icone={<IconTrendingUp className="size-6" />}
          corIcone="bg-blue-500/10 text-blue-600 dark:text-blue-400"
        />
        
        <CardIndicador
          titulo="Margem Líquida"
          valor={`${indicadores.margemLiquida.toFixed(1)}%`}
          subtitulo="Percentual sobre receita"
          tendencia={indicadores.margemLiquida > 0 ? "alta" : "neutro"}
          percentual={0}
          icone={<IconPercentage className="size-6" />}
          corIcone="bg-purple-500/10 text-purple-600 dark:text-purple-400"
        />
        
        <CardIndicador
          titulo="Rentabilidade"
          valor={`${indicadores.rentabilidade.toFixed(1)}%`}
          subtitulo="ROI sobre investimento"
          tendencia={indicadores.rentabilidade > 0 ? "alta" : "neutro"}
          percentual={0}
          icone={<IconChartPie className="size-6" />}
          corIcone="bg-orange-500/10 text-orange-600 dark:text-orange-400"
        />
      </div>

      {/* Gráfico de rentabilidade */}
      <GraficoRentabilidade data={historico.length > 0 ? historico : undefined} />

      {/* Gráficos menores em grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <GraficoMargens data={indicadores} />
        <MetasProgresso />
      </div>
    </div>
  )
}

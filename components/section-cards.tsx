'use client'

import { useEffect, useState } from 'react'
import { IconTrendingDown, IconTrendingUp } from '@tabler/icons-react'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { calcularIndicadoresPeriodo } from '@/lib/supabase-queries'
import { format } from 'date-fns'
import { Skeleton } from '@/components/ui/skeleton'

export function SectionCards() {
  const [loading, setLoading] = useState(true)
  const [indicadores, setIndicadores] = useState({
    receitaTotal: 0,
    lucroLiquido: 0,
    margemLiquida: 0,
    rentabilidade: 0,
  })

  useEffect(() => {
    async function loadIndicadores() {
      try {
        setLoading(true)
        const periodo = format(new Date(), 'yyyy-MM')
        const resultado = await calcularIndicadoresPeriodo(periodo)
        
        if (resultado && resultado.length > 0) {
          const ind = resultado[0]
          setIndicadores({
            receitaTotal: parseFloat(ind.receita_total?.toString() || '0'),
            lucroLiquido: parseFloat(ind.lucro_liquido?.toString() || '0'),
            margemLiquida: parseFloat(ind.margem_lucro_liquida?.toString() || '0'),
            rentabilidade: parseFloat(ind.rentabilidade?.toString() || '0'),
          })
        }
      } catch (error) {
        console.error('Erro ao carregar indicadores:', error)
      } finally {
        setLoading(false)
      }
    }

    loadIndicadores()
  }, [])

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 px-4 lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-4 w-24 mb-2" />
              <Skeleton className="h-8 w-32 mb-2" />
              <Skeleton className="h-6 w-16" />
            </CardHeader>
          </Card>
        ))}
      </div>
    )
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value)
  }

  return (
    <div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Receita Total</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl text-[hsl(var(--financeiro-receita))]">
            {formatCurrency(indicadores.receitaTotal)}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconTrendingUp />
              Mês atual
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Faturamento do período <IconTrendingUp className="size-4" />
          </div>
          <div className="text-muted-foreground">
            Baseado em contratos e transações
          </div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Lucro Líquido</CardDescription>
          <CardTitle className={`text-2xl font-semibold tabular-nums @[250px]/card:text-3xl ${indicadores.lucroLiquido >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
            {formatCurrency(indicadores.lucroLiquido)}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              {indicadores.lucroLiquido >= 0 ? <IconTrendingUp /> : <IconTrendingDown />}
              {indicadores.lucroLiquido >= 0 ? 'Positivo' : 'Negativo'}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            {indicadores.lucroLiquido >= 0 ? 'Resultado positivo' : 'Resultado negativo'} {indicadores.lucroLiquido >= 0 ? <IconTrendingUp className="size-4" /> : <IconTrendingDown className="size-4" />}
          </div>
          <div className="text-muted-foreground">
            Após custos e despesas
          </div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Margem Líquida</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {indicadores.margemLiquida.toFixed(1)}%
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              {indicadores.margemLiquida > 0 ? <IconTrendingUp /> : <IconTrendingDown />}
              {indicadores.margemLiquida > 0 ? 'Positiva' : 'Negativa'}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Percentual sobre receita {indicadores.margemLiquida > 0 ? <IconTrendingUp className="size-4" /> : <IconTrendingDown className="size-4" />}
          </div>
          <div className="text-muted-foreground">Eficiência operacional</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Rentabilidade</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {indicadores.rentabilidade.toFixed(1)}%
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconTrendingUp />
              ROI
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Retorno sobre investimento <IconTrendingUp className="size-4" />
          </div>
          <div className="text-muted-foreground">Eficiência de capital</div>
        </CardFooter>
      </Card>
    </div>
  )
}

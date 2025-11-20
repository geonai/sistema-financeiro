"use client"

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

interface FaturamentoData {
  empresa: string
  diagonal: number
  g1: number
  outros: number
  total: number
}

interface GraficoFaturamentoEmpresaProps {
  data?: FaturamentoData[]
}

const DADOS_EXEMPLO: FaturamentoData[] = []

export function GraficoFaturamentoEmpresa({ data }: GraficoFaturamentoEmpresaProps) {
  const formatCurrency = (value: number) => 
    `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`

  // Garantir que data seja sempre um array
  const chartData = (data && Array.isArray(data) && data.length > 0) ? data : DADOS_EXEMPLO

  if (chartData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Faturamento por Empresa</CardTitle>
          <CardDescription>Comparativo de faturamento por grupo de despesas</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-[400px] text-muted-foreground">
            Nenhum dado disponível
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Faturamento por Empresa</CardTitle>
        <CardDescription>Comparativo de faturamento por grupo de despesas</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis 
              dataKey="empresa" 
              angle={-45}
              textAnchor="end"
              height={100}
              className="text-xs"
            />
            <YAxis 
              tickFormatter={formatCurrency}
              className="text-xs"
            />
            <Tooltip
              formatter={(value) => formatCurrency(value as number)}
              cursor={{ fill: 'rgba(148, 163, 184, 0.15)' }}
            />
            <Legend />
            <Bar 
              dataKey="diagonal" 
              name="Diagonal" 
              fill="hsl(var(--grupo-diagonal))"
              radius={[4, 4, 0, 0]}
            />
            <Bar 
              dataKey="g1" 
              name="G1" 
              fill="hsl(var(--grupo-g1))"
              radius={[4, 4, 0, 0]}
            />
            <Bar 
              dataKey="outros" 
              name="Outros" 
              fill="hsl(var(--grupo-outros))"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

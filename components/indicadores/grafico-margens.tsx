"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Line, LineChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis, Legend } from "recharts"

const dataMock = [
  { mes: "Jan", margemBruta: 48, margemLiquida: 20 },
  { mes: "Fev", margemBruta: 51, margemLiquida: 26 },
  { mes: "Mar", margemBruta: 53, margemLiquida: 27 },
  { mes: "Abr", margemBruta: 52, margemLiquida: 27 },
  { mes: "Mai", margemBruta: 52, margemLiquida: 27 },
  { mes: "Jun", margemBruta: 53, margemLiquida: 28 },
]

const chartConfig = {
  margemBruta: {
    label: "Margem Bruta",
    color: "hsl(var(--financeiro-receita))",
  },
  margemLiquida: {
    label: "Margem Líquida",
    color: "hsl(var(--financeiro-lucro))",
  },
}

interface GraficoMargensProps {
  data?: any[] | any
}

export function GraficoMargens({ data: propData }: GraficoMargensProps) {
  // Garantir que chartData seja sempre um array
  let chartData: any[] = dataMock
  
  if (propData) {
    // Se propData for um array, usar diretamente
    if (Array.isArray(propData)) {
      chartData = propData.length > 0 ? propData : dataMock
    } else {
      // Se propData for um objeto (indicadores atuais), converter para array
      if (propData.margemBruta !== undefined || propData.margemLiquida !== undefined) {
        chartData = [{
          mes: new Date().toLocaleDateString('pt-BR', { month: 'short' }),
          margemBruta: propData.margemBruta || 0,
          margemLiquida: propData.margemLiquida || 0,
        }, ...dataMock.slice(0, 5)]
      } else {
        chartData = dataMock
      }
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Margens de Lucro</CardTitle>
        <CardDescription>
          Evolução das margens bruta e líquida (%)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis 
                dataKey="mes" 
                tick={{ fontSize: 12 }}
                className="text-muted-foreground"
              />
              <YAxis 
                tick={{ fontSize: 12 }}
                className="text-muted-foreground"
                tickFormatter={(value) => `${value}%`}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="margemBruta" 
                stroke="var(--color-margemBruta)" 
                strokeWidth={2}
                dot={{ r: 4 }}
              />
              <Line 
                type="monotone" 
                dataKey="margemLiquida" 
                stroke="var(--color-margemLiquida)" 
                strokeWidth={2}
                dot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

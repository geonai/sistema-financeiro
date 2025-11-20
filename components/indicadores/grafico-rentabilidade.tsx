"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, XAxis, YAxis } from "recharts"

const dataMock = [
  { mes: "Jan", receita: 125000, custos: 65000, despesas: 35000, lucro: 25000 },
  { mes: "Fev", receita: 148000, custos: 72000, despesas: 38000, lucro: 38000 },
  { mes: "Mar", receita: 165000, custos: 78000, despesas: 42000, lucro: 45000 },
  { mes: "Abr", receita: 142000, custos: 68000, despesas: 36000, lucro: 38000 },
  { mes: "Mai", receita: 178000, custos: 85000, despesas: 45000, lucro: 48000 },
  { mes: "Jun", receita: 195000, custos: 92000, despesas: 48000, lucro: 55000 },
]

const chartConfig = {
  receita: {
    label: "Receita",
    color: "hsl(var(--financeiro-receita))",
  },
  custos: {
    label: "Custos",
    color: "hsl(var(--financeiro-custos))",
  },
  despesas: {
    label: "Despesas",
    color: "hsl(var(--financeiro-despesas))",
  },
  lucro: {
    label: "Lucro Líquido",
    color: "hsl(var(--financeiro-lucro))",
  },
}

interface GraficoRentabilidadeProps {
  data?: any[] | any
}

export function GraficoRentabilidade({ data: propData }: GraficoRentabilidadeProps) {
  // Garantir que chartData seja sempre um array
  let chartData: any[] = dataMock
  
  if (propData) {
    // Se propData for um array, usar diretamente
    if (Array.isArray(propData)) {
      chartData = propData.length > 0 ? propData : dataMock
    } else {
      // Se propData for um objeto (indicadores atuais), usar dados mock
      // Em versão futura, podemos buscar histórico aqui
      chartData = dataMock
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Rentabilidade Mensal</CardTitle>
        <CardDescription>
          Análise de receitas, custos, despesas e lucro líquido
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[400px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis 
                dataKey="mes" 
                tick={{ fontSize: 12 }}
                className="text-muted-foreground"
              />
              <YAxis 
                tick={{ fontSize: 12 }}
                className="text-muted-foreground"
                tickFormatter={(value) => `R$ ${(value / 1000).toFixed(0)}k`}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Legend />
              <Bar dataKey="receita" fill="var(--color-receita)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="custos" fill="var(--color-custos)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="despesas" fill="var(--color-despesas)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="lucro" fill="var(--color-lucro)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

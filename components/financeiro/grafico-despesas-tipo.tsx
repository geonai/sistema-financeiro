"use client"

import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

interface DespesaTipo {
  tipo: string
  valor: number
  quantidade: number
}

interface GraficoDespesasTipoProps {
  data?: DespesaTipo[] // Tornar prop opcional
}

const CORES_TIPO_FINANCEIRO: Record<string, string> = {
  'custo_fixo': 'hsl(var(--financeiro-custo-fixo))',
  'custo_variavel': 'hsl(var(--financeiro-custo-variavel))',
  'despesa_fixa': 'hsl(var(--financeiro-despesa-fixa))',
  'despesa_variavel': 'hsl(var(--financeiro-despesa-variavel))',
  'retirada_socios': 'hsl(var(--financeiro-retirada))',
}

const DADOS_EXEMPLO: DespesaTipo[] = []

export function GraficoDespesasTipo({ data }: GraficoDespesasTipoProps) {
  const formatCurrency = (value: number) => 
    `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`

  const getColor = (tipo: string) => 
    CORES_TIPO_FINANCEIRO[tipo] || '#8884d8'

  const formatTipo = (tipo: string) => 
    tipo.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())

  // Garantir que data seja sempre um array
  const chartData = (data && Array.isArray(data) && data.length > 0) ? data : DADOS_EXEMPLO

  if (chartData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Despesas por Tipo Financeiro</CardTitle>
          <CardDescription>Distribuição de custos e despesas</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-[300px] text-muted-foreground">
            Nenhum dado disponível
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Despesas por Tipo Financeiro</CardTitle>
        <CardDescription>Distribuição de custos e despesas</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={chartData as any}
                dataKey="valor"
                nameKey="tipo"
                cx="50%"
                cy="50%"
                outerRadius={100}
                innerRadius={60}
                label={(props: any) => {
                  const tipo = (props as any).tipo || ''
                  const percent = (props as any).percent || 0
                  return `${formatTipo(tipo)}: ${(percent * 100).toFixed(0)}%`
                }}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={getColor(entry.tipo)} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => formatCurrency(value as number)} />
            </PieChart>
          </ResponsiveContainer>

          <div className="space-y-3">
            {chartData.map((item) => (
              <div
                key={item.tipo}
                className="flex items-center justify-between p-3 rounded-lg border bg-card"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: getColor(item.tipo) }}
                  />
                  <div>
                    <p className="font-medium text-sm">
                      {formatTipo(item.tipo)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.quantidade} lançamentos
                    </p>
                  </div>
                </div>
                <p className="font-bold text-lg">
                  {formatCurrency(item.valor)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

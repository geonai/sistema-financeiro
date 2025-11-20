"use client"

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp, TrendingDown } from 'lucide-react'

interface ROIProjeto {
  projeto: string
  investimento: number
  retorno: number
  roi: number
}

interface GraficoROIProjetoProps {
  data?: ROIProjeto[]
}

const DADOS_EXEMPLO: ROIProjeto[] = []

export function GraficoROIProjeto({ data }: GraficoROIProjetoProps) {
  const formatCurrency = (value: number) => 
    `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`

  // Garantir que data seja sempre um array
  const dataArray = (data && Array.isArray(data) && data.length > 0) ? data : DADOS_EXEMPLO

  const chartData = dataArray.map(item => ({
    ...item,
    lucro: item.retorno - item.investimento,
  }))

  const getROIColor = (roi: number) => {
    if (roi >= 50) return 'hsl(var(--success))'
    if (roi >= 20) return 'hsl(var(--warning))'
    return 'hsl(var(--danger))'
  }

  if (chartData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>ROI por Projeto/Obra</CardTitle>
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
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>ROI por Projeto/Obra</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis 
                dataKey="projeto" 
                angle={-45}
                textAnchor="end"
                height={100}
                tick={{ fontSize: 11 }}
              />
              <YAxis 
                tickFormatter={formatCurrency}
                tick={{ fontSize: 11 }}
              />
              <Tooltip
                formatter={(value) => formatCurrency(value as number)}
                cursor={{ fill: 'rgba(148, 163, 184, 0.15)' }}
              />
              <Legend />
              <Bar 
                dataKey="investimento" 
                name="Investimento" 
                fill="hsl(var(--financeiro-custo-fixo))"
                radius={[4, 4, 0, 0]}
              />
              <Bar 
                dataKey="retorno" 
                name="Retorno" 
                fill="hsl(var(--financeiro-receita))"
                radius={[4, 4, 0, 0]}
              />
              <Bar 
                dataKey="lucro" 
                name="Lucro Líquido" 
                fill="hsl(var(--indicador-rentabilidade))"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {dataArray.map((item) => (
          <Card key={item.projeto}>
            <CardContent className="pt-6">
              <div className="space-y-3">
                <h4 className="font-semibold text-sm">{item.projeto}</h4>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Investimento:</span>
                    <span className="font-medium">{formatCurrency(item.investimento)}</span>
                  </div>
                  
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Retorno:</span>
                    <span className="font-medium text-green-600">{formatCurrency(item.retorno)}</span>
                  </div>
                  
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Lucro:</span>
                    <span className={`font-medium ${item.retorno >= item.investimento ? 'text-green-600' : 'text-red-600'}`}>
                      {formatCurrency(item.retorno - item.investimento)}
                    </span>
                  </div>
                  
                  <div className="pt-2 border-t">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">ROI:</span>
                      <div className="flex items-center gap-1">
                        {item.roi >= 0 ? (
                          <TrendingUp className="w-4 h-4 text-green-600" />
                        ) : (
                          <TrendingDown className="w-4 h-4 text-red-600" />
                        )}
                        <span 
                          className="font-bold text-sm"
                          style={{ color: getROIColor(item.roi) }}
                        >
                          {item.roi.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

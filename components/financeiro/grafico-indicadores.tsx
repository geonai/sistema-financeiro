"use client"

import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface IndicadoresData {
  rentabilidade: number
  lucratividade: number
  margem_bruta: number
  margem_liquida: number
}

interface GraficoIndicadoresProps {
  data: IndicadoresData
}

export function GraficoIndicadores({ data }: GraficoIndicadoresProps) {
  const radarData = [
    { indicator: 'Rentabilidade', value: data.rentabilidade, fullMark: 100 },
    { indicator: 'Lucratividade', value: data.lucratividade, fullMark: 100 },
    { indicator: 'Margem Bruta', value: data.margem_bruta, fullMark: 100 },
    { indicator: 'Margem Líquida', value: data.margem_liquida, fullMark: 100 },
  ]

  const getStatusIcon = (value: number) => {
    if (value >= 70) return <TrendingUp className="w-4 h-4 text-green-600" />
    if (value >= 40) return <Minus className="w-4 h-4 text-yellow-600" />
    return <TrendingDown className="w-4 h-4 text-red-600" />
  }

  const getStatusColor = (value: number) => {
    if (value >= 70) return 'text-green-600'
    if (value >= 40) return 'text-yellow-600'
    return 'text-red-600'
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Indicadores Financeiros</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="hsl(var(--muted-foreground))" />
              <PolarAngleAxis 
                dataKey="indicator" 
                tick={{ fill: 'hsl(var(--foreground))', fontSize: 12 }}
              />
              <PolarRadiusAxis 
                angle={90} 
                domain={[0, 100]}
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }}
              />
              <Radar
                name="Indicadores"
                dataKey="value"
                stroke="hsl(var(--indicador-rentabilidade))"
                fill="hsl(var(--indicador-rentabilidade))"
                fillOpacity={0.6}
              />
              <Tooltip />
            </RadarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Rentabilidade</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className={`text-3xl font-bold ${getStatusColor(data.rentabilidade)}`}>
                {data.rentabilidade.toFixed(2)}%
              </span>
              {getStatusIcon(data.rentabilidade)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Lucratividade</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className={`text-3xl font-bold ${getStatusColor(data.lucratividade)}`}>
                {data.lucratividade.toFixed(2)}%
              </span>
              {getStatusIcon(data.lucratividade)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Margem Bruta</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className={`text-3xl font-bold ${getStatusColor(data.margem_bruta)}`}>
                {data.margem_bruta.toFixed(2)}%
              </span>
              {getStatusIcon(data.margem_bruta)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Margem Líquida</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className={`text-3xl font-bold ${getStatusColor(data.margem_liquida)}`}>
                {data.margem_liquida.toFixed(2)}%
              </span>
              {getStatusIcon(data.margem_liquida)}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

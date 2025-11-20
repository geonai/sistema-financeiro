"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { IconTarget, IconTrendingUp } from "@tabler/icons-react"
import { useMetasFinanceiras } from "@/hooks/use-metas-financeiras"
import { calcularRealizacaoMeta } from "@/lib/supabase-queries"
import { Skeleton } from "@/components/ui/skeleton"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"

export function MetasProgresso() {
  const { metas, hasMetas, loading } = useMetasFinanceiras(format(new Date(), 'yyyy-MM'))
  const [realizacoes, setRealizacoes] = useState<Record<string, number>>({})

  useEffect(() => {
    async function loadRealizacoes() {
      if (!hasMetas) return

      const realizacoesMap: Record<string, number> = {}
      for (const meta of metas) {
        try {
          const valorRealizado = await calcularRealizacaoMeta(meta)
          realizacoesMap[meta.id] = valorRealizado
        } catch (error) {
          console.error(`Erro ao calcular realização da meta ${meta.id}:`, error)
          realizacoesMap[meta.id] = 0
        }
      }
      setRealizacoes(realizacoesMap)
    }

    loadRealizacoes()
  }, [metas, hasMetas])

  if (!hasMetas && !loading) {
    return null // Não renderizar se não há metas
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <IconTarget className="size-5" />
            Metas Financeiras
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <IconTarget className="size-5" />
              Metas Financeiras
            </CardTitle>
            <CardDescription>
              Acompanhe o progresso das metas estabelecidas
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {metas.length === 0 ? (
          <p className="text-center text-muted-foreground py-4">
            Nenhuma meta financeira configurada
          </p>
        ) : (
          metas.map((meta) => {
            const valorAtual = realizacoes[meta.id] || 0
            const progresso = meta.valor_meta > 0 ? (valorAtual / meta.valor_meta) * 100 : 0
            const atingida = progresso >= 100
            const proximo = progresso >= 80 && !atingida

            const tipoLabel = meta.tipo_meta === 'diaria' ? 'Diária' :
                            meta.tipo_meta === 'mensal' ? 'Mensal' :
                            meta.tipo_meta === 'quinzenal' ? 'Quinzenal' :
                            'Anual'

            return (
              <div key={meta.id} className="space-y-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold">{meta.descricao || `Meta ${tipoLabel}`}</p>
                      {atingida && (
                        <Badge className="bg-green-500/10 text-green-700 dark:text-green-400">
                          Atingida
                        </Badge>
                      )}
                      {!atingida && proximo && (
                        <Badge variant="outline" className="text-yellow-700 dark:text-yellow-400">
                          Próximo
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {tipoLabel} - {meta.periodo_referencia}
                    </p>
                  </div>
                  <Badge variant="secondary">{meta.periodo_referencia}</Badge>
                </div>
                <div className="space-y-2">
                  <Progress value={Math.min(progresso, 100)} className="h-3" />
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL'
                      }).format(valorAtual)}
                    </span>
                    <span className="text-muted-foreground">
                      de {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL'
                      }).format(meta.valor_meta)} ({progresso.toFixed(0)}%)
                    </span>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </CardContent>
    </Card>
  )
}

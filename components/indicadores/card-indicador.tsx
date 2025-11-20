import { ReactNode } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { IconArrowUp, IconArrowDown, IconMinus } from "@tabler/icons-react"

type CardIndicadorProps = {
  titulo: string
  valor: string | number
  subtitulo?: string
  tendencia?: 'alta' | 'baixa' | 'neutro'
  percentual?: number
  icone: ReactNode
  corIcone: string
}

export function CardIndicador({
  titulo,
  valor,
  subtitulo,
  tendencia,
  percentual,
  icone,
  corIcone
}: CardIndicadorProps) {
  const TendenciaIcon = tendencia === 'alta' ? IconArrowUp : tendencia === 'baixa' ? IconArrowDown : IconMinus
  const tendenciaCor = tendencia === 'alta' ? 'text-green-600 dark:text-green-400' : 
                       tendencia === 'baixa' ? 'text-red-600 dark:text-red-400' : 
                       'text-muted-foreground'

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div className="flex-1 space-y-2">
            <p className="text-sm font-medium text-muted-foreground">{titulo}</p>
            <p className="text-3xl font-bold tracking-tight">{valor}</p>
            {subtitulo && (
              <p className="text-xs text-muted-foreground">{subtitulo}</p>
            )}
            {tendencia && percentual !== undefined && (
              <div className={`flex items-center gap-1 text-sm font-medium ${tendenciaCor}`}>
                <TendenciaIcon className="size-4" />
                <span>{Math.abs(percentual)}%</span>
                <span className="text-xs text-muted-foreground">vs mês anterior</span>
              </div>
            )}
          </div>
          <div className={`rounded-lg p-3 ${corIcone}`}>
            {icone}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

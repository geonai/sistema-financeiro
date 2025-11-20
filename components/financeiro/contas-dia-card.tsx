"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Calendar, DollarSign } from 'lucide-react'

interface ContaDia {
  id: string
  tipo: 'conta_pagar' | 'conta_receber'
  descricao: string
  valor: number
  empresa_nome?: string
  vencimento: string
  realizado: boolean
}

interface ContasDiaCardProps {
  contas?: ContaDia[]
}

export function ContasDiaCard({ contas = [] }: ContasDiaCardProps) {
  const formatCurrency = (value: number) => 
    `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`

  const contasPagar = contas.filter(c => c.tipo === 'conta_pagar')
  const contasReceber = contas.filter(c => c.tipo === 'conta_receber')
  
  const totalPagar = contasPagar.reduce((sum, c) => sum + c.valor, 0)
  const totalReceber = contasReceber.reduce((sum, c) => sum + c.valor, 0)
  const saldo = totalReceber - totalPagar

  const hoje = new Date().toLocaleDateString('pt-BR', { 
    day: '2-digit', 
    month: 'long' 
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Calendar className="w-5 h-5" />
          Contas do Dia - {hoje}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
            <p className="text-sm text-muted-foreground mb-1">A Pagar</p>
            <p className="text-2xl font-bold text-red-600 dark:text-red-400">
              {formatCurrency(totalPagar)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {contasPagar.length} conta(s)
            </p>
          </div>

          <div className="p-4 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
            <p className="text-sm text-muted-foreground mb-1">A Receber</p>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">
              {formatCurrency(totalReceber)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {contasReceber.length} conta(s)
            </p>
          </div>

          <div className={`p-4 rounded-lg border ${
            saldo >= 0 
              ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
              : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
          }`}>
            <p className="text-sm text-muted-foreground mb-1">Saldo do Dia</p>
            <p className={`text-2xl font-bold ${
              saldo >= 0 
                ? 'text-green-600 dark:text-green-400'
                : 'text-red-600 dark:text-red-400'
            }`}>
              {formatCurrency(saldo)}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          {contas.map((conta) => (
            <div
              key={conta.id}
              className={`flex items-center justify-between p-3 rounded-lg border ${
                conta.realizado 
                  ? 'bg-muted/50' 
                  : conta.tipo === 'conta_pagar'
                  ? 'bg-red-50/50 dark:bg-red-900/10 border-red-200 dark:border-red-800'
                  : 'bg-green-50/50 dark:bg-green-900/10 border-green-200 dark:border-green-800'
              }`}
            >
              <div className="flex items-center gap-3 flex-1">
                <DollarSign className={`w-4 h-4 ${
                  conta.tipo === 'conta_pagar' ? 'text-red-600' : 'text-green-600'
                }`} />
                <div className="flex-1">
                  <p className="font-medium text-sm">{conta.descricao}</p>
                  {conta.empresa_nome && (
                    <p className="text-xs text-muted-foreground">{conta.empresa_nome}</p>
                  )}
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Badge variant={conta.realizado ? "secondary" : "default"}>
                  {conta.realizado ? 'Realizado' : 'Pendente'}
                </Badge>
                <span className="font-bold text-sm">
                  {formatCurrency(conta.valor)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

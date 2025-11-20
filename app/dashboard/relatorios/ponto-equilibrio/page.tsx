'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { IconDownload, IconLoader2 } from '@tabler/icons-react'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { jsPDF } from 'jspdf'

export default function PontoEquilibrioPage() {
  const [loading, setLoading] = useState(false)
  const [periodo, setPeriodo] = useState<string>(format(new Date(), 'yyyy-MM'))
  const [dados, setDados] = useState<any>(null)

  useEffect(() => {
    calcularPontoEquilibrio()
  }, [periodo])

  async function calcularPontoEquilibrio() {
    try {
      setLoading(true)
      const { data, error } = await supabase.rpc('calcular_ponto_equilibrio', {
        p_periodo: periodo,
      })

      if (error) throw error
      setDados(data && data.length > 0 ? data[0] : null)
    } catch (error: any) {
      toast.error('Erro ao calcular ponto de equilíbrio', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  function exportarPDF() {
    if (!dados) return

    const doc = new jsPDF()
    doc.setFontSize(16)
    doc.text('Ponto de Equilíbrio', 14, 20)
    
    doc.setFontSize(10)
    doc.text(`Período: ${periodo}`, 14, 30)

    let y = 45

    doc.setFontSize(12)
    doc.text('DADOS DE ENTRADA', 14, y)
    y += 8
    doc.setFontSize(10)
    doc.text(`Custos Fixos Mensais: R$ ${dados.custos_fixos_mensais?.toFixed(2) || '0.00'}`, 20, y)
    y += 6
    doc.text(`Preço de Venda Médio: R$ ${dados.preco_venda_medio?.toFixed(2) || '0.00'}`, 20, y)
    y += 6
    doc.text(`Custo Variável Médio: R$ ${dados.custo_variavel_medio?.toFixed(2) || '0.00'}`, 20, y)
    y += 10

    doc.setFontSize(12)
    doc.text('CÁLCULOS', 14, y)
    y += 8
    doc.setFontSize(10)
    doc.text(`Margem de Contribuição Unitária: R$ ${dados.margem_contribuicao_unitaria?.toFixed(2) || '0.00'}`, 20, y)
    y += 6
    doc.text(`Percentual de Margem: ${dados.percentual_margem_contribuicao?.toFixed(2) || '0.00'}%`, 20, y)
    y += 10

    doc.setFontSize(12)
    doc.text('PONTO DE EQUILÍBRIO', 14, y)
    y += 8
    doc.setFontSize(11)
    doc.text(`Em Unidades: ${dados.ponto_equilibrio_unidades?.toFixed(0) || '0'}`, 20, y)
    y += 6
    doc.text(`Em Receita: R$ ${dados.ponto_equilibrio_receita?.toFixed(2) || '0.00'}`, 20, y)

    doc.save(`Ponto_Equilibrio_${periodo}.pdf`)
    toast.success('Relatório exportado com sucesso!')
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Relatórios', href: '/dashboard/relatorios' },
          { label: 'Ponto de Equilíbrio' },
        ]}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Ponto de Equilíbrio</h1>
          <p className="text-muted-foreground">
            Calcule o ponto de equilíbrio baseado em custos fixos, variáveis e preço de venda
          </p>
        </div>
        {dados && (
          <Button onClick={exportarPDF}>
            <IconDownload className="mr-2 h-4 w-4" />
            Exportar PDF
          </Button>
        )}
      </div>

      {/* Filtro de Período */}
      <Card>
        <CardHeader>
          <CardTitle>Período</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="w-[200px]">
            <Select value={periodo} onValueChange={setPeriodo}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o período" />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 12 }, (_, i) => {
                  const date = new Date()
                  date.setMonth(date.getMonth() - i)
                  const value = format(date, 'yyyy-MM')
                  const label = format(date, 'MMMM yyyy', { locale: ptBR })
                  return (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <Card>
          <CardContent className="pt-6">
            <Skeleton className="h-64 w-full" />
          </CardContent>
        </Card>
      ) : dados ? (
        <div className="grid gap-4 md:grid-cols-2">
          {/* Dados de Entrada */}
          <Card>
            <CardHeader>
              <CardTitle>Dados de Entrada</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Custos Fixos Mensais</p>
                <p className="text-2xl font-bold text-red-600">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dados.custos_fixos_mensais || 0)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Preço de Venda Médio</p>
                <p className="text-2xl font-bold text-green-600">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dados.preco_venda_medio || 0)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Custo Variável Médio</p>
                <p className="text-2xl font-bold text-red-600">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dados.custo_variavel_medio || 0)}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Cálculos e Resultado */}
          <Card>
            <CardHeader>
              <CardTitle>Cálculos e Resultado</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Margem de Contribuição Unitária</p>
                <p className="text-2xl font-bold text-blue-600">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dados.margem_contribuicao_unitaria || 0)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {dados.percentual_margem_contribuicao?.toFixed(2) || '0.00'}% do preço de venda
                </p>
              </div>
              <div className="pt-4 border-t">
                <p className="text-sm text-muted-foreground">Ponto de Equilíbrio (Unidades)</p>
                <p className="text-3xl font-bold text-purple-600">
                  {dados.ponto_equilibrio_unidades?.toFixed(0) || '0'}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Quantidade mínima de vendas necessárias
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Ponto de Equilíbrio (Receita)</p>
                <p className="text-2xl font-bold text-purple-600">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dados.ponto_equilibrio_receita || 0)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Receita mínima necessária para cobrir custos
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">Nenhum dado encontrado para o período selecionado</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}


'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { IconDownload, IconLoader2, IconCalendar } from '@tabler/icons-react'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { jsPDF } from 'jspdf'

export default function DFCPage() {
  const [loading, setLoading] = useState(false)
  const [dataInicio, setDataInicio] = useState<Date>(new Date(new Date().getFullYear(), 0, 1))
  const [dataFim, setDataFim] = useState<Date>(new Date())
  const [dfc, setDfc] = useState<any>(null)

  useEffect(() => {
    calcularDFC()
  }, [dataInicio, dataFim])

  async function calcularDFC() {
    try {
      setLoading(true)
      const { data, error } = await supabase.rpc('calcular_dfc', {
        p_data_inicio: format(dataInicio, 'yyyy-MM-dd'),
        p_data_fim: format(dataFim, 'yyyy-MM-dd'),
      })

      if (error) throw error
      setDfc(data && data.length > 0 ? data[0] : null)
    } catch (error: any) {
      toast.error('Erro ao calcular DFC', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  function exportarPDF() {
    if (!dfc) return

    const doc = new jsPDF()
    doc.setFontSize(16)
    doc.text('Demonstração de Fluxo de Caixa (DFC)', 14, 20)
    
    doc.setFontSize(10)
    doc.text(
      `Período: ${format(dataInicio, 'dd/MM/yyyy', { locale: ptBR })} a ${format(dataFim, 'dd/MM/yyyy', { locale: ptBR })}`,
      14,
      30
    )

    let y = 45

    // Fluxo Operacional
    doc.setFontSize(12)
    doc.text('FLUXO OPERACIONAL', 14, y)
    y += 8
    doc.setFontSize(10)
    doc.text(`Receitas Operacionais: R$ ${dfc.receitas_operacionais?.toFixed(2) || '0.00'}`, 20, y)
    y += 6
    doc.text(`Despesas Operacionais: R$ ${dfc.despesas_operacionais?.toFixed(2) || '0.00'}`, 20, y)
    y += 6
    doc.setFontSize(11)
    doc.text(`Fluxo Operacional: R$ ${dfc.fluxo_operacional?.toFixed(2) || '0.00'}`, 20, y)
    y += 10

    // Fluxo de Investimento
    doc.setFontSize(12)
    doc.text('FLUXO DE INVESTIMENTO', 14, y)
    y += 8
    doc.setFontSize(10)
    doc.text(`Compras de Ativos: R$ ${dfc.compras_ativos?.toFixed(2) || '0.00'}`, 20, y)
    y += 6
    doc.text(`Vendas de Ativos: R$ ${dfc.vendas_ativos?.toFixed(2) || '0.00'}`, 20, y)
    y += 6
    doc.setFontSize(11)
    doc.text(`Fluxo de Investimento: R$ ${dfc.fluxo_investimento?.toFixed(2) || '0.00'}`, 20, y)
    y += 10

    // Fluxo de Financiamento
    doc.setFontSize(12)
    doc.text('FLUXO DE FINANCIAMENTO', 14, y)
    y += 8
    doc.setFontSize(10)
    doc.text(`Empréstimos: R$ ${dfc.emprestimos?.toFixed(2) || '0.00'}`, 20, y)
    y += 6
    doc.text(`Pagamentos de Dívidas: R$ ${dfc.pagamentos_dividas?.toFixed(2) || '0.00'}`, 20, y)
    y += 6
    doc.setFontSize(11)
    doc.text(`Fluxo de Financiamento: R$ ${dfc.fluxo_financiamento?.toFixed(2) || '0.00'}`, 20, y)
    y += 10

    // Saldo
    doc.setFontSize(12)
    doc.text('SALDO', 14, y)
    y += 8
    doc.setFontSize(10)
    doc.text(`Saldo Inicial: R$ ${dfc.saldo_inicial?.toFixed(2) || '0.00'}`, 20, y)
    y += 6
    doc.setFontSize(11)
    doc.text(`Saldo Final: R$ ${dfc.saldo_final?.toFixed(2) || '0.00'}`, 20, y)

    doc.save(`DFC_${format(dataInicio, 'yyyyMMdd')}_${format(dataFim, 'yyyyMMdd')}.pdf`)
    toast.success('DFC exportado com sucesso!')
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Relatórios', href: '/dashboard/relatorios' },
          { label: 'DFC' },
        ]}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Demonstração de Fluxo de Caixa (DFC)</h1>
          <p className="text-muted-foreground">
            Visualize o fluxo de caixa operacional, de investimento e financiamento
          </p>
        </div>
        {dfc && (
          <Button onClick={exportarPDF}>
            <IconDownload className="mr-2 h-4 w-4" />
            Exportar PDF
          </Button>
        )}
      </div>

      {/* Filtros de Período */}
      <Card>
        <CardHeader>
          <CardTitle>Período</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Data Início</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal">
                    <IconCalendar className="mr-2 h-4 w-4" />
                    {format(dataInicio, 'dd/MM/yyyy', { locale: ptBR })}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={dataInicio}
                    onSelect={(date) => date && setDataInicio(date)}
                    initialFocus
                    locale={ptBR}
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Data Fim</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal">
                    <IconCalendar className="mr-2 h-4 w-4" />
                    {format(dataFim, 'dd/MM/yyyy', { locale: ptBR })}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={dataFim}
                    onSelect={(date) => date && setDataFim(date)}
                    initialFocus
                    locale={ptBR}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Resultado DFC */}
      {loading ? (
        <Card>
          <CardContent className="pt-6">
            <Skeleton className="h-64 w-full" />
          </CardContent>
        </Card>
      ) : dfc ? (
        <div className="grid gap-4 md:grid-cols-3">
          {/* Fluxo Operacional */}
          <Card>
            <CardHeader>
              <CardTitle>Fluxo Operacional</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Receitas Operacionais</p>
                <p className="text-2xl font-bold text-green-600">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dfc.receitas_operacionais || 0)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Despesas Operacionais</p>
                <p className="text-2xl font-bold text-red-600">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dfc.despesas_operacionais || 0)}
                </p>
              </div>
              <div className="pt-4 border-t">
                <p className="text-sm text-muted-foreground">Fluxo Operacional Líquido</p>
                <p className={`text-2xl font-bold ${(dfc.fluxo_operacional || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dfc.fluxo_operacional || 0)}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Fluxo de Investimento */}
          <Card>
            <CardHeader>
              <CardTitle>Fluxo de Investimento</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Compras de Ativos</p>
                <p className="text-2xl font-bold text-red-600">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dfc.compras_ativos || 0)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Vendas de Ativos</p>
                <p className="text-2xl font-bold text-green-600">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dfc.vendas_ativos || 0)}
                </p>
              </div>
              <div className="pt-4 border-t">
                <p className="text-sm text-muted-foreground">Fluxo de Investimento Líquido</p>
                <p className={`text-2xl font-bold ${(dfc.fluxo_investimento || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dfc.fluxo_investimento || 0)}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Fluxo de Financiamento */}
          <Card>
            <CardHeader>
              <CardTitle>Fluxo de Financiamento</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Empréstimos</p>
                <p className="text-2xl font-bold text-green-600">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dfc.emprestimos || 0)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Pagamentos de Dívidas</p>
                <p className="text-2xl font-bold text-red-600">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dfc.pagamentos_dividas || 0)}
                </p>
              </div>
              <div className="pt-4 border-t">
                <p className="text-sm text-muted-foreground">Fluxo de Financiamento Líquido</p>
                <p className={`text-2xl font-bold ${(dfc.fluxo_financiamento || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dfc.fluxo_financiamento || 0)}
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

      {/* Resumo Final */}
      {dfc && (
        <Card>
          <CardHeader>
            <CardTitle>Resumo do Fluxo de Caixa</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">Saldo Inicial</TableCell>
                  <TableCell className="text-right">
                    {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    }).format(dfc.saldo_inicial || 0)}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Fluxo Operacional</TableCell>
                  <TableCell className={`text-right ${(dfc.fluxo_operacional || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    }).format(dfc.fluxo_operacional || 0)}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Fluxo de Investimento</TableCell>
                  <TableCell className={`text-right ${(dfc.fluxo_investimento || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    }).format(dfc.fluxo_investimento || 0)}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Fluxo de Financiamento</TableCell>
                  <TableCell className={`text-right ${(dfc.fluxo_financiamento || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    }).format(dfc.fluxo_financiamento || 0)}
                  </TableCell>
                </TableRow>
                <TableRow className="font-bold">
                  <TableCell>Saldo Final</TableCell>
                  <TableCell className={`text-right ${(dfc.saldo_final || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    }).format(dfc.saldo_final || 0)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}


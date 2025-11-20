'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { IconDownload, IconLoader2, IconCalendar } from '@tabler/icons-react'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { calcularDreGerencial } from '@/lib/supabase-queries'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { jsPDF } from 'jspdf'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export default function LucratividadePage() {
  const [loading, setLoading] = useState(false)
  const [periodo, setPeriodo] = useState<string>(format(new Date(), 'yyyy-MM'))
  const [dados, setDados] = useState<any>(null)

  useEffect(() => {
    calcularLucratividade()
  }, [periodo])

  async function calcularLucratividade() {
    try {
      setLoading(true)
      const resultado = await calcularDreGerencial(periodo)
      setDados(resultado)
    } catch (error: any) {
      toast.error('Erro ao calcular lucratividade', {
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
    doc.text('Relatório de Lucratividade', 14, 20)
    
    doc.setFontSize(10)
    doc.text(`Período: ${periodo}`, 14, 30)

    let y = 45

    // Receitas
    doc.setFontSize(12)
    doc.text('RECEITAS', 14, y)
    y += 8
    doc.setFontSize(10)
    doc.text(`Faturamento Bruto: R$ ${dados.faturamento_bruto?.toFixed(2) || '0.00'}`, 20, y)
    y += 6
    doc.text(`(-) Impostos: R$ ${dados.impostos?.toFixed(2) || '0.00'}`, 20, y)
    y += 6
    doc.setFontSize(11)
    doc.text(`Faturamento Líquido: R$ ${dados.faturamento_liquido?.toFixed(2) || '0.00'}`, 20, y)
    y += 10

    // Custos
    doc.setFontSize(12)
    doc.text('CUSTOS', 14, y)
    y += 8
    doc.setFontSize(10)
    doc.text(`Custos Fixos: R$ ${dados.custos_fixos?.toFixed(2) || '0.00'}`, 20, y)
    y += 6
    doc.text(`Custos Variáveis: R$ ${dados.custos_variaveis?.toFixed(2) || '0.00'}`, 20, y)
    y += 6
    doc.setFontSize(11)
    doc.text(`Total de Custos: R$ ${(dados.custos_fixos || 0) + (dados.custos_variaveis || 0)}`, 20, y)
    y += 10

    // Despesas
    doc.setFontSize(12)
    doc.text('DESPESAS', 14, y)
    y += 8
    doc.setFontSize(10)
    doc.text(`Despesas Fixas: R$ ${dados.despesas_fixas?.toFixed(2) || '0.00'}`, 20, y)
    y += 6
    doc.text(`Despesas Variáveis: R$ ${dados.despesas_variaveis?.toFixed(2) || '0.00'}`, 20, y)
    y += 6
    doc.setFontSize(11)
    doc.text(`Total de Despesas: R$ ${(dados.despesas_fixas || 0) + (dados.despesas_variaveis || 0)}`, 20, y)
    y += 10

    // Resultado
    doc.setFontSize(12)
    doc.text('RESULTADO', 14, y)
    y += 8
    doc.setFontSize(11)
    doc.text(`Lucro Bruto: R$ ${dados.lucro_bruto?.toFixed(2) || '0.00'}`, 20, y)
    y += 6
    doc.text(`Lucro Líquido: R$ ${dados.lucro_liquido?.toFixed(2) || '0.00'}`, 20, y)
    y += 6
    doc.text(`Margem Bruta: ${dados.margem_bruta?.toFixed(2) || '0.00'}%`, 20, y)
    y += 6
    doc.text(`Margem Líquida: ${dados.margem_liquida?.toFixed(2) || '0.00'}%`, 20, y)

    doc.save(`Lucratividade_${periodo}.pdf`)
    toast.success('Relatório exportado com sucesso!')
  }

  const margemBruta = dados
    ? ((dados.lucro_bruto || 0) / (dados.faturamento_liquido || 1)) * 100
    : 0
  const margemLiquida = dados
    ? ((dados.lucro_liquido || 0) / (dados.faturamento_liquido || 1)) * 100
    : 0

  return (
    <div className="flex flex-col gap-6 p-6">
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Relatórios', href: '/dashboard/relatorios' },
          { label: 'Lucratividade' },
        ]}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Lucratividade</h1>
          <p className="text-muted-foreground">
            Análise de lucro bruto, líquido e margens de lucratividade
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
        <>
          {/* Cards de Resumo */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Faturamento Líquido</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dados.faturamento_liquido || 0)}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Lucro Bruto</CardTitle>
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${(dados.lucro_bruto || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dados.lucro_bruto || 0)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Margem: {margemBruta.toFixed(2)}%
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Lucro Líquido</CardTitle>
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${(dados.lucro_liquido || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(dados.lucro_liquido || 0)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Margem: {margemLiquida.toFixed(2)}%
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total de Custos e Despesas</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(
                    (dados.custos_fixos || 0) +
                    (dados.custos_variaveis || 0) +
                    (dados.despesas_fixas || 0) +
                    (dados.despesas_variaveis || 0)
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Tabela Detalhada */}
          <Card>
            <CardHeader>
              <CardTitle>Demonstração de Lucratividade</CardTitle>
              <CardDescription>
                Detalhamento completo do resultado do período
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableBody>
                  <TableRow>
                    <TableCell className="font-medium">Faturamento Bruto</TableCell>
                    <TableCell className="text-right">
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(dados.faturamento_bruto || 0)}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">(-) Impostos</TableCell>
                    <TableCell className="text-right text-red-600">
                      - {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(dados.impostos || 0)}
                    </TableCell>
                  </TableRow>
                  <TableRow className="font-semibold">
                    <TableCell>Faturamento Líquido</TableCell>
                    <TableCell className="text-right text-green-600">
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(dados.faturamento_liquido || 0)}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">(-) Custos Fixos</TableCell>
                    <TableCell className="text-right text-red-600">
                      - {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(dados.custos_fixos || 0)}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">(-) Custos Variáveis</TableCell>
                    <TableCell className="text-right text-red-600">
                      - {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(dados.custos_variaveis || 0)}
                    </TableCell>
                  </TableRow>
                  <TableRow className="font-semibold">
                    <TableCell>Lucro Bruto</TableCell>
                    <TableCell className={`text-right ${(dados.lucro_bruto || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(dados.lucro_bruto || 0)}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">(-) Despesas Fixas</TableCell>
                    <TableCell className="text-right text-red-600">
                      - {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(dados.despesas_fixas || 0)}
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell className="font-medium">(-) Despesas Variáveis</TableCell>
                    <TableCell className="text-right text-red-600">
                      - {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(dados.despesas_variaveis || 0)}
                    </TableCell>
                  </TableRow>
                  <TableRow className="font-bold bg-muted">
                    <TableCell>Lucro Líquido</TableCell>
                    <TableCell className={`text-right ${(dados.lucro_liquido || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(dados.lucro_liquido || 0)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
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


'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { IconDownload, IconPrinter, IconLoader2 } from '@tabler/icons-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { calcularDrePeriodo, calcularDreGerencial, calcularDreFiscal } from '@/lib/supabase-queries'
import { exportDREToPDF } from '@/lib/export-utils'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { format, startOfYear, endOfYear, startOfMonth, endOfMonth } from 'date-fns'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'

export default function DREPage() {
  const [loading, setLoading] = useState(true)
  const [ano, setAno] = useState<string>(format(new Date(), 'yyyy'))
  const [periodo, setPeriodo] = useState<string>('anual')
  const [tipoDre, setTipoDre] = useState<'gerencial' | 'fiscal'>('gerencial')
  const [dreData, setDreData] = useState<any>(null)

  useEffect(() => {
    loadDRE()
  }, [ano, periodo, tipoDre])

  async function loadDRE() {
    try {
      setLoading(true)
      
      let dataInicio: Date
      let dataFim: Date
      
      const anoNum = parseInt(ano)
      
      if (periodo === 'anual') {
        dataInicio = startOfYear(new Date(anoNum, 0, 1))
        dataFim = endOfYear(new Date(anoNum, 11, 31))
      } else if (periodo === 'trimestral') {
        const hoje = new Date()
        const trimestre = Math.floor(hoje.getMonth() / 3)
        dataInicio = new Date(anoNum, trimestre * 3, 1)
        dataFim = new Date(anoNum, (trimestre + 1) * 3, 0)
      } else {
        // mensal
        const hoje = new Date()
        dataInicio = startOfMonth(new Date(anoNum, hoje.getMonth(), 1))
        dataFim = endOfMonth(new Date(anoNum, hoje.getMonth(), 1))
      }

      let resultado
      if (tipoDre === 'gerencial') {
        resultado = await calcularDreGerencial(
          format(dataInicio, 'yyyy-MM-dd'),
          format(dataFim, 'yyyy-MM-dd')
        )
      } else {
        resultado = await calcularDreFiscal(
        format(dataInicio, 'yyyy-MM-dd'),
        format(dataFim, 'yyyy-MM-dd')
      )
      }

      if (resultado && resultado.length > 0) {
        setDreData(resultado[0])
      }
    } catch (error: any) {
      toast.error('Erro ao carregar DRE', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value || 0)
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-9 w-96" />
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  if (!dreData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>DRE - Demonstração do Resultado do Exercício</CardTitle>
          <CardDescription>
            Nenhum dado encontrado para o período selecionado
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={loadDRE} variant="outline">
            Tentar Novamente
          </Button>
        </CardContent>
      </Card>
    )
  }

  const receitaLiquida = parseFloat(dreData.faturamento_liquido?.toString() || '0')
  const lucroBruto = parseFloat(dreData.lucro_bruto?.toString() || '0')
  const lucroLiquido = parseFloat(dreData.lucro_liquido?.toString() || '0')
  const margemBruta = receitaLiquida > 0 ? (lucroBruto / receitaLiquida) * 100 : 0
  const margemLiquida = receitaLiquida > 0 ? (lucroLiquido / receitaLiquida) * 100 : 0

  const periodoLabel = periodo === 'anual' ? `Ano ${ano}` : periodo === 'trimestral' ? `Trimestre ${ano}` : `Mês ${ano}`
  const tipoDreLabel = tipoDre === 'gerencial' ? 'Gerencial' : 'Fiscal'

  const handleExportPDF = () => {
    if (!dreData) {
      toast.error('Não há dados para exportar')
      return
    }

    try {
      let dataInicio: Date
      let dataFim: Date
      
      const anoNum = parseInt(ano)
      
      if (periodo === 'anual') {
        dataInicio = startOfYear(new Date(anoNum, 0, 1))
        dataFim = endOfYear(new Date(anoNum, 11, 31))
      } else if (periodo === 'trimestral') {
        const hoje = new Date()
        const trimestre = Math.floor(hoje.getMonth() / 3)
        dataInicio = new Date(anoNum, trimestre * 3, 1)
        dataFim = new Date(anoNum, (trimestre + 1) * 3, 0)
      } else {
        const hoje = new Date()
        dataInicio = startOfMonth(new Date(anoNum, hoje.getMonth(), 1))
        dataFim = endOfMonth(new Date(anoNum, hoje.getMonth(), 1))
      }

      // Converter DRE para array de linhas
      const dreLines = [
        { descricao: 'Receita Bruta', valor: parseFloat(dreData.faturamento_bruto?.toString() || '0') },
        { descricao: 'Impostos sobre Faturamento', valor: parseFloat(dreData.impostos_faturamento?.toString() || '0') },
        { descricao: 'Receita Líquida', valor: parseFloat(dreData.faturamento_liquido?.toString() || '0') },
        { descricao: 'Custos Fixos', valor: parseFloat(dreData.custos_fixos?.toString() || '0') },
        { descricao: 'Custos Variáveis', valor: parseFloat(dreData.custos_variaveis?.toString() || '0') },
        { descricao: 'Lucro Bruto', valor: parseFloat(dreData.lucro_bruto?.toString() || '0') },
        { descricao: 'Despesas Fixas', valor: parseFloat(dreData.despesas_fixas?.toString() || '0') },
        { descricao: 'Despesas Variáveis', valor: parseFloat(dreData.despesas_variaveis?.toString() || '0') },
        { descricao: 'Lucro Operacional', valor: parseFloat(dreData.lucro_operacional?.toString() || '0') },
        { descricao: 'Retirada de Sócios', valor: parseFloat(dreData.retirada_socios?.toString() || '0') },
        { descricao: 'Lucro Líquido', valor: parseFloat(dreData.lucro_liquido?.toString() || '0') },
      ]

      exportDREToPDF(
        dreLines,
        format(dataInicio, 'yyyy-MM-dd'),
        format(dataFim, 'yyyy-MM-dd')
      )
      toast.success('DRE exportada com sucesso!')
    } catch (error: any) {
      toast.error('Erro ao exportar DRE', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Breadcrumbs */}
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Relatórios', href: '/dashboard/relatorios' },
          { label: 'DRE' },
        ]}
      />

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            DRE - Demonstração do Resultado do Exercício
          </h1>
          <p className="text-muted-foreground">
            Análise detalhada dos resultados financeiros ({tipoDreLabel}) do período: {periodoLabel}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <IconPrinter className="mr-2 h-4 w-4" />
            Imprimir
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportPDF} disabled={!dreData}>
            <IconDownload className="mr-2 h-4 w-4" />
            Exportar PDF
          </Button>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex gap-4">
        <Select value={tipoDre} onValueChange={(value) => setTipoDre(value as 'gerencial' | 'fiscal')}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Tipo de DRE" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="gerencial">Gerencial (Sem Impostos)</SelectItem>
            <SelectItem value="fiscal">Fiscal (Com Impostos)</SelectItem>
          </SelectContent>
        </Select>
        <Select value={ano} onValueChange={setAno}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Ano" />
          </SelectTrigger>
          <SelectContent>
            {[2025, 2024, 2023, 2022, 2021].map((y) => (
              <SelectItem key={y} value={y.toString()}>
                {y}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={periodo} onValueChange={setPeriodo}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Período" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="anual">Anual</SelectItem>
            <SelectItem value="trimestral">Trimestral</SelectItem>
            <SelectItem value="mensal">Mensal</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Cards de Resumo */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Receita Líquida
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[hsl(var(--financeiro-receita))]">
              {formatCurrency(receitaLiquida)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Lucro Bruto
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
              {formatCurrency(lucroBruto)}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Margem: {margemBruta.toFixed(2)}%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Lucro Líquido
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${lucroLiquido >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
              {formatCurrency(lucroLiquido)}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Margem: {margemLiquida.toFixed(2)}%
            </p>
          </CardContent>
        </Card>
      </div>

      {/* DRE Detalhada */}
      <Card>
        <CardHeader>
          <CardTitle>Demonstração do Resultado do Exercício - {tipoDreLabel}</CardTitle>
          <CardDescription>Período: {periodoLabel}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Receita */}
            <div className="space-y-2">
              <div className="flex items-center justify-between py-2 border-b">
                <span className="font-semibold">(+) Receita Bruta</span>
                <span className="font-mono font-semibold">
                  {formatCurrency(parseFloat(dreData.faturamento_bruto?.toString() || '0'))}
                </span>
              </div>
              {tipoDre === 'fiscal' && (
              <div className="flex items-center justify-between py-2 text-sm text-muted-foreground ml-4">
                <span>(-) Impostos sobre Faturamento</span>
                <span className="font-mono">
                  {formatCurrency(parseFloat(dreData.impostos_faturamento?.toString() || '0'))}
                </span>
              </div>
              )}
              <div className="flex items-center justify-between py-2 border-b-2 border-t-2 font-semibold">
                <span>(=) Receita Líquida</span>
                <span className="font-mono font-semibold text-[hsl(var(--financeiro-receita))]">
                  {formatCurrency(receitaLiquida)}
                </span>
              </div>
            </div>

            <Separator />

            {/* Custos */}
            <div className="space-y-2">
              <div className="flex items-center justify-between py-2 text-sm text-muted-foreground">
                <span>(-) Custos Fixos</span>
                <span className="font-mono">
                  {formatCurrency(parseFloat(dreData.custos_fixos?.toString() || '0'))}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 text-sm text-muted-foreground">
                <span>(-) Custos Variáveis</span>
                <span className="font-mono">
                  {formatCurrency(parseFloat(dreData.custos_variaveis?.toString() || '0'))}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b-2 border-t-2 font-semibold">
                <span>(=) Lucro Bruto</span>
                <span className="font-mono font-semibold text-green-600 dark:text-green-400">
                  {formatCurrency(lucroBruto)}
                </span>
              </div>
            </div>

            <Separator />

            {/* Despesas */}
            <div className="space-y-2">
              <div className="flex items-center justify-between py-2 text-sm text-muted-foreground">
                <span>(-) Despesas Fixas</span>
                <span className="font-mono">
                  {formatCurrency(parseFloat(dreData.despesas_fixas?.toString() || '0'))}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 text-sm text-muted-foreground">
                <span>(-) Despesas Variáveis</span>
                <span className="font-mono">
                  {formatCurrency(parseFloat(dreData.despesas_variaveis?.toString() || '0'))}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b font-semibold">
                <span>(=) Lucro Operacional</span>
                <span className="font-mono font-semibold">
                  {formatCurrency(parseFloat(dreData.lucro_operacional?.toString() || '0'))}
                </span>
              </div>
            </div>

            <Separator />

            {/* Resultado Final */}
            <div className="space-y-2">
              <div className="flex items-center justify-between py-2 text-sm text-muted-foreground">
                <span>(-) Retirada de Sócios</span>
                <span className="font-mono">
                  {formatCurrency(parseFloat(dreData.retirada_socios?.toString() || '0'))}
                </span>
              </div>
              <div className={`flex items-center justify-between py-4 border-t-4 font-bold text-lg ${lucroLiquido >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                <span>(=) Lucro Líquido do Período</span>
                <span className="font-mono font-bold text-xl">
                  {formatCurrency(lucroLiquido)}
                </span>
              </div>
            </div>

            {/* Margens */}
            <div className="grid grid-cols-2 gap-4 pt-4 border-t">
              <div className="text-center p-4 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground mb-1">Margem Bruta</p>
                <p className="text-2xl font-bold">{margemBruta.toFixed(2)}%</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground mb-1">Margem Líquida</p>
                <p className="text-2xl font-bold">{margemLiquida.toFixed(2)}%</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

'use client'

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { TrendingUp, TrendingDown, FileText, Receipt, DollarSign, Calendar, Upload, Table } from 'lucide-react'
import Link from "next/link"
import { TabelaConsolidadaFinanceiro } from "@/components/financeiro/tabela-consolidada"
import { BreadcrumbWrapper } from "@/components/ui/breadcrumb-wrapper"
import { getLancamentosPrevios, getContratos } from "@/lib/supabase-queries"
import { supabase } from "@/lib/supabase"
import { Skeleton } from "@/components/ui/skeleton"

export default function FinanceiroPage() {
  const [loading, setLoading] = useState(true)
  const [totalPagar, setTotalPagar] = useState(0)
  const [totalReceber, setTotalReceber] = useState(0)
  const [numContratos, setNumContratos] = useState(0)
  const [vendasProjetadas, setVendasProjetadas] = useState(0)
  const [comprasProjetadas, setComprasProjetadas] = useState(0)

  useEffect(() => {
    async function loadResumo() {
      try {
        setLoading(true)
        const [lancamentos, contratos] = await Promise.all([
          getLancamentosPrevios(),
          getContratos('ativo'),
        ])
        
        const pagar = (lancamentos || [])
          .filter((l: any) => l.tipo_lancamento === 'conta_pagar' && !l.realizado)
          .reduce((acc: number, l: any) => acc + (parseFloat(l.valor?.toString() || '0')), 0)
        
        const receber = (lancamentos || [])
          .filter((l: any) => l.tipo_lancamento === 'conta_receber' && !l.realizado)
          .reduce((acc: number, l: any) => acc + (parseFloat(l.valor?.toString() || '0')), 0)
        
        // Calcular saldos projetados (apenas futuros)
        const vendasProj = (lancamentos || [])
          .filter((l: any) => {
            const vencimento = new Date(l.data_vencimento)
            const hoje = new Date()
            hoje.setHours(0, 0, 0, 0)
            return l.tipo_lancamento === 'conta_receber' && !l.realizado && vencimento >= hoje
          })
          .reduce((acc: number, l: any) => acc + (parseFloat(l.valor?.toString() || '0')), 0)
        
        const comprasProj = (lancamentos || [])
          .filter((l: any) => {
            const vencimento = new Date(l.data_vencimento)
            const hoje = new Date()
            hoje.setHours(0, 0, 0, 0)
            return l.tipo_lancamento === 'conta_pagar' && !l.realizado && vencimento >= hoje
          })
          .reduce((acc: number, l: any) => acc + (parseFloat(l.valor?.toString() || '0')), 0)
        
        setTotalPagar(pagar)
        setTotalReceber(receber)
        setVendasProjetadas(vendasProj)
        setComprasProjetadas(comprasProj)
        setNumContratos((contratos || []).length)
      } catch (error) {
        console.error('Erro ao carregar resumo financeiro:', error)
      } finally {
        setLoading(false)
      }
    }
    loadResumo()
  }, [])

  const saldo = totalReceber - totalPagar

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Breadcrumbs */}
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Financeiro' },
        ]}
      />

      <div className="flex items-center justify-between">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Módulo Financeiro</h1>
        <p className="text-muted-foreground">
          Gerencie contratos, contas a pagar e receber
        </p>
        </div>
        <Link href="/dashboard/financeiro/importar">
          <Button>
            <Upload className="mr-2 h-4 w-4" />
            Importar Planilha
          </Button>
        </Link>
      </div>

      {/* Cards Resumo */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Contratos</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <>
                <div className="text-2xl font-bold">{numContratos} ativos</div>
            <p className="text-xs text-muted-foreground">Gerencie contratos e acompanhe pagamentos</p>
            <Link href="/dashboard/financeiro/contratos">
              <Button className="mt-4 w-full" variant="outline">
                Acessar Contratos
              </Button>
            </Link>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Contas a Pagar</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <>
                <div className="text-2xl font-bold text-red-600">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                    minimumFractionDigits: 0
                  }).format(totalPagar)}
                </div>
                <p className="text-xs text-muted-foreground">Total pendente</p>
            <Link href="/dashboard/financeiro/contas-pagar">
              <Button className="mt-4 w-full" variant="outline">
                Ver Contas a Pagar
              </Button>
            </Link>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Contas a Receber</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <>
                <div className="text-2xl font-bold text-green-600">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                    minimumFractionDigits: 0
                  }).format(totalReceber)}
                </div>
                <p className="text-xs text-muted-foreground">Total esperado</p>
            <Link href="/dashboard/financeiro/contas-receber">
              <Button className="mt-4 w-full" variant="outline">
                Ver Contas a Receber
              </Button>
            </Link>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Saldo Projetado</CardTitle>
            <DollarSign className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <>
                <div className={`text-2xl font-bold ${saldo >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                    minimumFractionDigits: 0
                  }).format(saldo)}
                </div>
                <p className="text-xs text-muted-foreground">Diferença entre receber e pagar</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Cards de Saldos Projetados */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Vendas Projetadas</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <>
                <div className="text-2xl font-bold text-green-600">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                    minimumFractionDigits: 0
                  }).format(vendasProjetadas)}
                </div>
                <p className="text-xs text-muted-foreground">Contas a receber futuras (não realizadas)</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Compras Projetadas</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <>
                <div className="text-2xl font-bold text-red-600">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                    minimumFractionDigits: 0
                  }).format(comprasProjetadas)}
                </div>
                <p className="text-xs text-muted-foreground">Contas a pagar futuras (não realizadas)</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tabela Consolidada */}
      <TabelaConsolidadaFinanceiro />

      {/* Links Rápidos */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Link href="/dashboard/financeiro/contratos">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Contratos
              </CardTitle>
              <CardDescription>Gerencie seus contratos e serviços</CardDescription>
            </CardHeader>
          </Card>
        </Link>
        <Link href="/dashboard/financeiro/contas-bancarias">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="h-5 w-5" />
                Contas Bancárias
              </CardTitle>
              <CardDescription>Gerencie suas contas bancárias</CardDescription>
            </CardHeader>
          </Card>
        </Link>
        <Link href="/dashboard/financeiro/importar">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Importar Dados
              </CardTitle>
              <CardDescription>Importe dados de planilhas Excel/CSV</CardDescription>
            </CardHeader>
          </Card>
        </Link>
      </div>
    </div>
  )
}

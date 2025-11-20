"use client"

import { useState, useEffect } from "react"
import { 
  IconCreditCard, 
  IconArrowDown, 
  IconArrowUp,
  IconCheck, 
  IconX,
  IconCalendar,
  IconLoader2
} from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { getLancamentosPrevios } from "@/lib/supabase-queries"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { usePagination } from "@/hooks/use-pagination"
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination"
import { Skeleton } from "@/components/ui/skeleton"
import type { LancamentoPrevio } from "@/lib/supabase-types"

export function TabelaConsolidadaFinanceiro() {
  const [loading, setLoading] = useState(true)
  const [lancamentos, setLancamentos] = useState<LancamentoPrevio[]>([])
  const [filtroTipo, setFiltroTipo] = useState<string>("todos")
  const [filtroStatus, setFiltroStatus] = useState<string>("todos")
  const [busca, setBusca] = useState("")

  useEffect(() => {
    async function loadLancamentos() {
      try {
        setLoading(true)
        const data = await getLancamentosPrevios()
        setLancamentos(data || [])
      } catch (error) {
        console.error('Erro ao carregar lançamentos:', error)
      } finally {
        setLoading(false)
      }
    }
    loadLancamentos()
  }, [])

  // Filtrar lançamentos
  const lancamentosFiltrados = lancamentos.filter((lancamento) => {
    // Filtro de tipo
    if (filtroTipo !== "todos" && lancamento.tipo_lancamento !== filtroTipo) {
      return false
    }

    // Filtro de status
    if (filtroStatus === "pendente" && lancamento.realizado) return false
    if (filtroStatus === "realizado" && !lancamento.realizado) return false

    // Busca por descrição ou empresa
    if (busca) {
      const buscaLower = busca.toLowerCase()
      const descricao = lancamento.descricao?.toLowerCase() || ""
      const empresaNome = (lancamento as any).empresa?.nome_razao_social?.toLowerCase() || ""
      if (!descricao.includes(buscaLower) && !empresaNome.includes(buscaLower)) {
        return false
      }
    }

    return true
  })

  // Ordenar por data de vencimento
  const lancamentosOrdenados = [...lancamentosFiltrados].sort((a, b) => {
    const dateA = new Date(a.data_vencimento)
    const dateB = new Date(b.data_vencimento)
    return dateA.getTime() - dateB.getTime()
  })

  // Paginação
  const {
    currentPage,
    totalPages,
    paginatedData,
    goToPage,
    nextPage,
    previousPage,
    hasNextPage,
    hasPreviousPage,
    startIndex,
    endIndex,
    totalItems,
  } = usePagination({
    data: Array.isArray(lancamentosOrdenados) ? lancamentosOrdenados : [],
    itemsPerPage: 10,
  })

  // Totais
  const totalPagar = lancamentos
    .filter((l) => l.tipo_lancamento === 'conta_pagar' && !l.realizado)
    .reduce((acc, l) => acc + (parseFloat(l.valor?.toString() || '0')), 0)

  const totalReceber = lancamentos
    .filter((l) => l.tipo_lancamento === 'conta_receber' && !l.realizado)
    .reduce((acc, l) => acc + (parseFloat(l.valor?.toString() || '0')), 0)

  const saldo = totalReceber - totalPagar

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64 mt-2" />
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Movimentações Financeiras</CardTitle>
            <CardDescription>
              Visão consolidada de todas as contas a pagar e receber
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Resumo */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-red-50 dark:bg-red-950/20 rounded-lg border border-red-200 dark:border-red-900">
            <div className="flex items-center gap-2 mb-2">
              <IconArrowDown className="h-5 w-5 text-red-600" />
              <span className="text-sm font-medium text-red-900 dark:text-red-100">Total a Pagar</span>
            </div>
            <p className="text-2xl font-bold text-red-600">
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(totalPagar)}
            </p>
          </div>
          <div className="p-4 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-900">
            <div className="flex items-center gap-2 mb-2">
              <IconArrowUp className="h-5 w-5 text-green-600" />
              <span className="text-sm font-medium text-green-900 dark:text-green-100">Total a Receber</span>
            </div>
            <p className="text-2xl font-bold text-green-600">
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(totalReceber)}
            </p>
          </div>
          <div className="p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-900">
            <div className="flex items-center gap-2 mb-2">
              <IconCreditCard className="h-5 w-5 text-blue-600" />
              <span className="text-sm font-medium text-blue-900 dark:text-blue-100">Saldo Projetado</span>
            </div>
            <p className={`text-2xl font-bold ${saldo >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(saldo)}
            </p>
          </div>
        </div>

        {/* Filtros */}
        <div className="flex flex-col sm:flex-row gap-4">
          <Input
            placeholder="Buscar por descrição ou empresa..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="flex-1"
          />
          <Select value={filtroTipo} onValueChange={setFiltroTipo}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os tipos</SelectItem>
              <SelectItem value="conta_pagar">A Pagar</SelectItem>
              <SelectItem value="conta_receber">A Receber</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filtroStatus} onValueChange={setFiltroStatus}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os status</SelectItem>
              <SelectItem value="pendente">Pendente</SelectItem>
              <SelectItem value="realizado">Realizado</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Tabela */}
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tipo</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Empresa</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    Nenhum lançamento encontrado
                  </TableCell>
                </TableRow>
              ) : (
                paginatedData.map((lancamento: any) => {
                  const isPagar = lancamento.tipo_lancamento === 'conta_pagar'
                  const isVencido = new Date(lancamento.data_vencimento) < new Date() && !lancamento.realizado

                  return (
                    <TableRow key={lancamento.id} className={isVencido ? "bg-red-50 dark:bg-red-950/20" : ""}>
                      <TableCell>
                        <Badge 
                          variant={isPagar ? "destructive" : "default"}
                          className={isPagar ? "" : "bg-green-600"}
                        >
                          {isPagar ? (
                            <>
                              <IconArrowDown className="h-3 w-3 mr-1" />
                              A Pagar
                            </>
                          ) : (
                            <>
                              <IconArrowUp className="h-3 w-3 mr-1" />
                              A Receber
                            </>
                          )}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">{lancamento.descricao}</TableCell>
                      <TableCell>{lancamento.empresa?.nome_razao_social || '-'}</TableCell>
                      <TableCell className={isPagar ? "text-red-600" : "text-green-600"}>
                        {isPagar ? '-' : '+'}
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        }).format(parseFloat(lancamento.valor?.toString() || '0'))}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <IconCalendar className="h-4 w-4 text-muted-foreground" />
                          {format(new Date(lancamento.data_vencimento), "dd/MM/yyyy", { locale: ptBR })}
                        </div>
                      </TableCell>
                      <TableCell>
                        {lancamento.realizado ? (
                          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                            <IconCheck className="h-3 w-3 mr-1" />
                            Realizado
                          </Badge>
                        ) : isVencido ? (
                          <Badge variant="destructive">
                            <IconX className="h-3 w-3 mr-1" />
                            Vencido
                          </Badge>
                        ) : (
                          <Badge variant="outline">
                            Pendente
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Paginação */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Mostrando {startIndex + 1} a {endIndex} de {totalItems} lançamentos
            </p>
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious 
                    onClick={previousPage}
                    className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                  />
                </PaginationItem>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <PaginationItem key={page}>
                    <PaginationLink
                      onClick={() => goToPage(page)}
                      isActive={currentPage === page}
                      className="cursor-pointer"
                    >
                      {page}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    onClick={nextPage}
                    className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </CardContent>
    </Card>
  )
}


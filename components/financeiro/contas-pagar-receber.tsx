"use client"

import { useState, useEffect } from "react"
import { 
  IconCreditCard, 
  IconPlus, 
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
import { TipoLancamento } from "@/lib/supabase-types"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { useLancamentosPrevios } from "@/hooks/use-lancamentos"
import { updateLancamentoPrevio, convertLancamentoToTransacao } from "@/lib/supabase-queries"
import { ModalNovoLancamento } from "./modal-novo-lancamento"
import { ModalPagamento } from "./modal-pagamento"
import { usePagination } from "@/hooks/use-pagination"
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious, PaginationEllipsis } from "@/components/ui/pagination"
import { toast } from "sonner"
import { Skeleton } from "@/components/ui/skeleton"

type ContasPagarReceberProps = {
  tipo: TipoLancamento
}

export function ContasPagarReceber({ tipo }: ContasPagarReceberProps) {
  const [filtroStatus, setFiltroStatus] = useState<string>("todos")
  const [filtroPeriodo, setFiltroPeriodo] = useState<string>("mes-atual")
  const [processingId, setProcessingId] = useState<string | null>(null)

  const { lancamentos, loading, error, refresh } = useLancamentosPrevios(tipo)

  const titulo = tipo === 'conta_pagar' ? 'Contas a Pagar' : 'Contas a Receber'
  const cor = tipo === 'conta_pagar' ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'

  // Filtrar lançamentos
  const lancamentosFiltrados = (lancamentos || []).filter((lancamento: any) => {
    // Filtro de status
    if (filtroStatus === "pendente" && lancamento.realizado) return false
    if (filtroStatus === "realizado" && !lancamento.realizado) return false

    // Filtro de período
    if (filtroPeriodo === "mes-atual") {
      const hoje = new Date()
      const mesInicio = new Date(hoje.getFullYear(), hoje.getMonth(), 1)
      const mesFim = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0)
      const vencimento = new Date(lancamento.data_vencimento)
      if (vencimento < mesInicio || vencimento > mesFim) return false
    } else if (filtroPeriodo === "proximos-30") {
      const hoje = new Date()
      const proximos30 = new Date(hoje.getTime() + 30 * 24 * 60 * 60 * 1000)
      const vencimento = new Date(lancamento.data_vencimento)
      if (vencimento > proximos30 || vencimento < hoje) return false
    } else if (filtroPeriodo === "vencidos") {
      const hoje = new Date()
      const vencimento = new Date(lancamento.data_vencimento)
      if (vencimento >= hoje || lancamento.realizado) return false
    }

    return true
  })

  const totalPendente = lancamentosFiltrados
    .filter((l: any) => !l.realizado)
    .reduce((acc: number, l: any) => acc + (parseFloat(l.valor) || 0), 0)

  const totalRealizado = lancamentosFiltrados
    .filter((l: any) => l.realizado)
    .reduce((acc: number, l: any) => acc + (parseFloat(l.valor) || 0), 0)

  // Paginação
  const {
    currentPage,
    totalPages,
    paginatedData,
    nextPage,
    previousPage,
    goToPage,
    hasNextPage,
    hasPreviousPage,
    totalItems,
    startIndex,
    endIndex,
  } = usePagination({
    data: Array.isArray(lancamentosFiltrados) ? lancamentosFiltrados : [],
    itemsPerPage: 50,
  })

  const handleRealizar = async (id: string) => {
    setProcessingId(id)
    try {
      // Converter lançamento prévio em transação realizada
      await convertLancamentoToTransacao(id, {
        data_transacao: new Date().toISOString().split('T')[0],
      })
      toast.success('Lançamento realizado e convertido em transação!')
      refresh()
    } catch (error: any) {
      toast.error('Erro ao realizar lançamento', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setProcessingId(null)
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <IconCreditCard className="size-5" />
            {titulo}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <IconX className="size-5" />
            Erro ao carregar {titulo.toLowerCase()}
          </CardTitle>
          <CardDescription>
            {error.message || 'Ocorreu um erro ao carregar os dados.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={refresh} variant="outline">
            Tentar Novamente
          </Button>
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
              <IconCreditCard className="size-5" />
              {titulo}
            </CardTitle>
            <CardDescription>
              Gerencie {tipo === 'conta_pagar' ? 'pagamentos' : 'recebimentos'} futuros e realizados
              {totalPages > 1 && ` - Mostrando ${startIndex + 1} a ${endIndex} de ${totalItems}`}
            </CardDescription>
          </div>
          <ModalNovoLancamento tipo={tipo} trigger={
            <Button>
              <IconPlus className="size-4 mr-2" />
              Novo Lançamento
            </Button>
          } />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Resumo financeiro */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Total Pendente
                  </p>
                  <p className={`text-2xl font-bold ${cor}`}>
                    {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL'
                    }).format(totalPendente)}
                  </p>
                </div>
                <IconCalendar className={`size-8 ${cor}`} />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Total Realizado
                  </p>
                  <p className="text-2xl font-bold text-muted-foreground">
                    {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL'
                    }).format(totalRealizado)}
                  </p>
                </div>
                <IconCheck className="size-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filtros */}
        <div className="flex flex-col gap-4 sm:flex-row">
          <Select value={filtroStatus} onValueChange={setFiltroStatus}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos</SelectItem>
              <SelectItem value="pendente">Pendente</SelectItem>
              <SelectItem value="realizado">Realizado</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filtroPeriodo} onValueChange={setFiltroPeriodo}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Período" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="mes-atual">Mês Atual</SelectItem>
              <SelectItem value="proximos-30">Próximos 30 dias</SelectItem>
              <SelectItem value="vencidos">Vencidos</SelectItem>
              <SelectItem value="todos">Todos</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Tabela de lançamentos */}
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Descrição</TableHead>
                <TableHead>Empresa</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.length > 0 ? (
                paginatedData.map((lancamento: any) => {
                  const dataVencimento = new Date(lancamento.data_vencimento)
                  const hoje = new Date()
                  hoje.setHours(0, 0, 0, 0)
                  dataVencimento.setHours(0, 0, 0, 0)
                  const vencido = !lancamento.realizado && dataVencimento < hoje
                  const empresaNome = lancamento.empresa?.nome_razao_social || lancamento.empresa_nome || "-"

                  return (
                    <TableRow key={lancamento.id}>
                      <TableCell className="font-medium">
                        <div className="flex flex-col gap-1">
                          <span>{lancamento.descricao}</span>
                          {lancamento.recorrente && (
                            <Badge variant="outline" className="w-fit">
                              Recorrente
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">
                        {empresaNome}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <IconCalendar className="size-4 text-muted-foreground" />
                          <span className={vencido ? "text-red-600 dark:text-red-400 font-medium" : ""}>
                            {format(dataVencimento, "dd/MM/yyyy", { locale: ptBR })}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className={`text-right font-mono font-semibold ${cor}`}>
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL'
                        }).format(parseFloat(lancamento.valor) || 0)}
                      </TableCell>
                      <TableCell>
                        {lancamento.realizado ? (
                          <Badge className="bg-green-500/10 text-green-700 dark:text-green-400">
                            <IconCheck className="size-3 mr-1" />
                            Realizado
                          </Badge>
                        ) : vencido ? (
                          <Badge variant="destructive">
                            <IconX className="size-3 mr-1" />
                            Vencido
                          </Badge>
                        ) : (
                          <Badge variant="outline">
                            <IconCalendar className="size-3 mr-1" />
                            Pendente
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {!lancamento.realizado ? (
                          <ModalPagamento
                            lancamento={lancamento}
                            onSuccess={() => refresh()}
                            trigger={
                              <Button 
                                variant="outline" 
                                size="sm"
                              >
                                <IconCheck className="size-3 mr-1" />
                                Registrar {tipo === 'conta_pagar' ? 'Pagamento' : 'Recebimento'}
                              </Button>
                            }
                          />
                        ) : null}
                      </TableCell>
                    </TableRow>
                  )
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <p className="text-muted-foreground">Nenhum lançamento encontrado.</p>
                      <p className="text-sm text-muted-foreground">
                        {filtroStatus !== "todos" || filtroPeriodo !== "todos" 
                          ? "Tente ajustar os filtros."
                          : "Crie seu primeiro lançamento usando o botão acima."
                        }
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Paginação */}
        {totalPages > 1 && (
          <div className="mt-4 pt-4 border-t">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => {
                      e.preventDefault()
                      previousPage()
                    }}
                    className={!hasPreviousPage ? 'pointer-events-none opacity-50' : ''}
                  />
                </PaginationItem>
                
                {(() => {
                  const pages: (number | 'ellipsis')[] = []
                  const maxVisible = 5

                  if (totalPages <= maxVisible) {
                    for (let i = 1; i <= totalPages; i++) {
                      pages.push(i)
                    }
                  } else {
                    if (currentPage <= 3) {
                      pages.push(1, 2, 3, 4, 'ellipsis', totalPages)
                    } else if (currentPage >= totalPages - 2) {
                      pages.push(1, 'ellipsis', totalPages - 3, totalPages - 2, totalPages - 1, totalPages)
                    } else {
                      pages.push(1, 'ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis', totalPages)
                    }
                  }

                  return pages.map((page, idx) => {
                    if (page === 'ellipsis') {
                      return (
                        <PaginationItem key={`ellipsis-${idx}`}>
                          <PaginationEllipsis />
                        </PaginationItem>
                      )
                    }
                    return (
                      <PaginationItem key={page}>
                        <PaginationLink
                          href="#"
                          onClick={(e) => {
                            e.preventDefault()
                            goToPage(page)
                          }}
                          isActive={currentPage === page}
                        >
                          {page}
                        </PaginationLink>
                      </PaginationItem>
                    )
                  })
                })()}

                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(e) => {
                      e.preventDefault()
                      nextPage()
                    }}
                    className={!hasNextPage ? 'pointer-events-none opacity-50' : ''}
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

'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { IconDownload, IconFilter, IconSearch, IconLoader2, IconX } from '@tabler/icons-react'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ModalNovoLancamento } from '@/components/financeiro/modal-novo-lancamento'
import { getTransacoesRealizadas, getEmpresas, getCategoriasFinanceiras } from '@/lib/supabase-queries'
import { exportMovimentacoesToExcel } from '@/lib/export-utils'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { usePagination } from '@/hooks/use-pagination'
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious, PaginationEllipsis } from '@/components/ui/pagination'
import { Label } from '@/components/ui/label'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { toast } from 'sonner'
import { Skeleton } from '@/components/ui/skeleton'

export default function MovimentacoesPage() {
  const [loading, setLoading] = useState(true)
  const [movimentacoes, setMovimentacoes] = useState<any[]>([])
  const [empresas, setEmpresas] = useState<any[]>([])
  const [categorias, setCategorias] = useState<any[]>([])
  const [filtroTipo, setFiltroTipo] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('movimentacoes_filtro_tipo') || 'todos'
    }
    return 'todos'
  })
  const [filtroEmpresa, setFiltroEmpresa] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('movimentacoes_filtro_empresa') || 'todas'
    }
    return 'todas'
  })
  const [filtroCategoria, setFiltroCategoria] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('movimentacoes_filtro_categoria') || 'todas'
    }
    return 'todas'
  })
  const [valorMin, setValorMin] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('movimentacoes_valor_min') || ''
    }
    return ''
  })
  const [valorMax, setValorMax] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('movimentacoes_valor_max') || ''
    }
    return ''
  })
  const [busca, setBusca] = useState('')
  const [dataInicio, setDataInicio] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('movimentacoes_data_inicio') || format(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd')
    }
    return format(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd')
  })
  const [dataFim, setDataFim] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('movimentacoes_data_fim') || format(new Date(), 'yyyy-MM-dd')
    }
    return format(new Date(), 'yyyy-MM-dd')
  })

  useEffect(() => {
    async function loadOptions() {
      try {
        const [empresasData, categoriasData] = await Promise.all([
          getEmpresas(),
          getCategoriasFinanceiras(),
        ])
        setEmpresas(empresasData)
        setCategorias(categoriasData)
      } catch (error) {
        console.error('Erro ao carregar opções de filtro:', error)
      }
    }
    loadOptions()
  }, [])

  useEffect(() => {
    loadMovimentacoes()
  }, [filtroTipo, filtroEmpresa, filtroCategoria, valorMin, valorMax, dataInicio, dataFim])

  // Salvar preferências no localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('movimentacoes_filtro_tipo', filtroTipo)
      localStorage.setItem('movimentacoes_filtro_empresa', filtroEmpresa)
      localStorage.setItem('movimentacoes_filtro_categoria', filtroCategoria)
      localStorage.setItem('movimentacoes_valor_min', valorMin)
      localStorage.setItem('movimentacoes_valor_max', valorMax)
      localStorage.setItem('movimentacoes_data_inicio', dataInicio)
      localStorage.setItem('movimentacoes_data_fim', dataFim)
    }
  }, [filtroTipo, filtroEmpresa, filtroCategoria, valorMin, valorMax, dataInicio, dataFim])

  async function loadMovimentacoes() {
    try {
      setLoading(true)
      const filtros: any = {
        dataInicio,
        dataFim,
      }
      
      if (filtroTipo !== 'todos') {
        filtros.tipo = filtroTipo
      }
      
      if (filtroEmpresa !== 'todas') {
        filtros.empresaId = filtroEmpresa
      }

      const data = await getTransacoesRealizadas(filtros)
      setMovimentacoes(data || [])
    } catch (error: any) {
      toast.error('Erro ao carregar movimentações', {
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

  const formatDate = (dateString: string) => {
    return format(new Date(dateString), 'dd/MM/yyyy', { locale: ptBR })
  }

  const getTipoBadge = (tipo: string) => {
    const styles: Record<string, string> = {
      receita: 'bg-[hsl(var(--financeiro-receita))]/10 text-[hsl(var(--financeiro-receita))]',
      custo_fixo: 'bg-[hsl(var(--financeiro-custos))]/10 text-[hsl(var(--financeiro-custos))]',
      custo_variavel: 'bg-[hsl(var(--financeiro-custos))]/10 text-[hsl(var(--financeiro-custos))]',
      despesa_fixa: 'bg-[hsl(var(--financeiro-despesas))]/10 text-[hsl(var(--financeiro-despesas))]',
      despesa_variavel: 'bg-[hsl(var(--financeiro-despesas))]/10 text-[hsl(var(--financeiro-despesas))]',
      aporte: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
      retirada: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
    }
    return styles[tipo] || 'bg-gray-500/10 text-gray-600 dark:text-gray-400'
  }

  const movimentacoesFiltradas = movimentacoes.filter((mov) => {
    // Filtro por busca textual
    if (busca) {
      const searchLower = busca.toLowerCase()
      const matchesSearch =
        mov.descricao?.toLowerCase().includes(searchLower) ||
        mov.categoria?.nome?.toLowerCase().includes(searchLower) ||
        mov.empresa?.nome_razao_social?.toLowerCase().includes(searchLower)
      if (!matchesSearch) return false
    }

    // Filtro por categoria
    if (filtroCategoria !== 'todas' && mov.categoria_id !== filtroCategoria) {
      return false
    }

    // Filtro por valor mínimo
    if (valorMin) {
      const minValor = parseFloat(valorMin)
      const movValor = parseFloat(mov.valor?.toString() || '0')
      if (movValor < minValor) return false
    }

    // Filtro por valor máximo
    if (valorMax) {
      const maxValor = parseFloat(valorMax)
      const movValor = parseFloat(mov.valor?.toString() || '0')
      if (movValor > maxValor) return false
    }

    return true
  })

  const limparFiltros = () => {
    setFiltroTipo('todos')
    setFiltroEmpresa('todas')
    setFiltroCategoria('todas')
    setValorMin('')
    setValorMax('')
    setBusca('')
    setDataInicio(format(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd'))
    setDataFim(format(new Date(), 'yyyy-MM-dd'))
    if (typeof window !== 'undefined') {
      localStorage.removeItem('movimentacoes_filtro_tipo')
      localStorage.removeItem('movimentacoes_filtro_empresa')
      localStorage.removeItem('movimentacoes_filtro_categoria')
      localStorage.removeItem('movimentacoes_valor_min')
      localStorage.removeItem('movimentacoes_valor_max')
      localStorage.removeItem('movimentacoes_data_inicio')
      localStorage.removeItem('movimentacoes_data_fim')
    }
  }

  const temFiltrosAtivos = 
    filtroTipo !== 'todos' ||
    filtroEmpresa !== 'todas' ||
    filtroCategoria !== 'todas' ||
    valorMin !== '' ||
    valorMax !== '' ||
    busca !== '' ||
    dataInicio !== format(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), 'yyyy-MM-dd') ||
    dataFim !== format(new Date(), 'yyyy-MM-dd')

  const totalReceitas = movimentacoesFiltradas
    .filter((m) => m.tipo_transacao === 'receita')
    .reduce((acc, m) => acc + (parseFloat(m.valor?.toString() || '0')), 0)

  const totalCustos = movimentacoesFiltradas
    .filter((m) => m.tipo_transacao === 'custo_fixo' || m.tipo_transacao === 'custo_variavel')
    .reduce((acc, m) => acc + (parseFloat(m.valor?.toString() || '0')), 0)

  const totalDespesas = movimentacoesFiltradas
    .filter((m) => m.tipo_transacao === 'despesa_fixa' || m.tipo_transacao === 'despesa_variavel')
    .reduce((acc, m) => acc + (parseFloat(m.valor?.toString() || '0')), 0)

  const saldo = totalReceitas - totalCustos - totalDespesas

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
    data: movimentacoesFiltradas,
    itemsPerPage: 50,
  })

  const handleExportExcel = () => {
    if (movimentacoesFiltradas.length === 0) {
      toast.error('Não há dados para exportar')
      return
    }

    try {
      exportMovimentacoesToExcel(movimentacoesFiltradas)
      toast.success('Movimentações exportadas com sucesso!')
    } catch (error: any) {
      toast.error('Erro ao exportar movimentações', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-9 w-96" />
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Breadcrumbs */}
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Relatórios', href: '/dashboard/relatorios' },
          { label: 'Movimentações' },
        ]}
      />

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Movimentações Financeiras</h1>
          <p className="text-muted-foreground">
            Registro completo de todas as movimentações financeiras realizadas
          </p>
        </div>
        <ModalNovoLancamento />
      </div>

      {/* Cards de Resumo */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Receitas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[hsl(var(--financeiro-receita))]">
              {formatCurrency(totalReceitas)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Custos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[hsl(var(--financeiro-custos))]">
              {formatCurrency(totalCustos)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Despesas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[hsl(var(--financeiro-despesas))]">
              {formatCurrency(totalDespesas)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Saldo Período
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${saldo >= 0 ? 'text-[hsl(var(--financeiro-receita))]' : 'text-[hsl(var(--financeiro-despesas))]'}`}>
              {formatCurrency(saldo)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros e Busca */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Filtros Avançados</CardTitle>
            <CardDescription>Refine sua busca de movimentações com múltiplos critérios</CardDescription>
          </div>
          {temFiltrosAtivos && (
            <Button variant="ghost" size="sm" onClick={limparFiltros}>
              <IconX className="mr-2 h-4 w-4" />
              Limpar Filtros
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Primeira linha de filtros */}
          <div className="grid gap-4 md:grid-cols-4">
            <div className="relative">
              <IconSearch className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Buscar por descrição, categoria ou empresa..." 
                className="pl-9" 
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
            </div>
            <Select value={filtroTipo} onValueChange={setFiltroTipo}>
              <SelectTrigger>
                <SelectValue placeholder="Tipo de Transação" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os Tipos</SelectItem>
                <SelectItem value="receita">Receita</SelectItem>
                <SelectItem value="custo_fixo">Custo Fixo</SelectItem>
                <SelectItem value="custo_variavel">Custo Variável</SelectItem>
                <SelectItem value="despesa_fixa">Despesa Fixa</SelectItem>
                <SelectItem value="despesa_variavel">Despesa Variável</SelectItem>
                <SelectItem value="aporte">Aporte Financeiro</SelectItem>
                <SelectItem value="retirada">Retirada</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filtroEmpresa} onValueChange={setFiltroEmpresa}>
              <SelectTrigger>
                <SelectValue placeholder="Empresa" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas as Empresas</SelectItem>
                {empresas.map((empresa) => (
                  <SelectItem key={empresa.id} value={empresa.id}>
                    {empresa.nome_razao_social}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filtroCategoria} onValueChange={setFiltroCategoria}>
              <SelectTrigger>
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas as Categorias</SelectItem>
                {categorias.map((categoria) => (
                  <SelectItem key={categoria.id} value={categoria.id}>
                    {categoria.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Segunda linha de filtros */}
          <div className="grid gap-4 md:grid-cols-4">
            <div className="space-y-2">
              <Label htmlFor="valor-min" className="text-sm">Valor Mínimo</Label>
              <Input
                id="valor-min"
                type="number"
                step="0.01"
                placeholder="0,00"
                value={valorMin}
                onChange={(e) => setValorMin(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="valor-max" className="text-sm">Valor Máximo</Label>
              <Input
                id="valor-max"
                type="number"
                step="0.01"
                placeholder="Sem limite"
                value={valorMax}
                onChange={(e) => setValorMax(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="data-inicio" className="text-sm">Data Início</Label>
              <Input
                id="data-inicio"
                type="date"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="data-fim" className="text-sm">Data Fim</Label>
              <Input
                id="data-fim"
                type="date"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
              />
            </div>
          </div>

          {/* Indicador de filtros ativos */}
          {temFiltrosAtivos && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <IconFilter className="h-4 w-4" />
              <span>
                {movimentacoesFiltradas.length} de {movimentacoes.length} movimentações
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabela de Movimentações */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Todas as Movimentações</CardTitle>
            <CardDescription>
              {movimentacoesFiltradas.length} movimentações encontradas
              {totalPages > 1 && ` - Mostrando ${startIndex + 1} a ${endIndex} de ${totalItems}`}
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={handleExportExcel} disabled={movimentacoesFiltradas.length === 0}>
            <IconDownload className="mr-2 h-4 w-4" />
            Exportar Excel
          </Button>
        </CardHeader>
        <CardContent>
          {movimentacoesFiltradas.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground mb-4">Nenhuma movimentação encontrada.</p>
              <p className="text-sm text-muted-foreground">
                {temFiltrosAtivos
                  ? 'Tente ajustar os filtros ou limpar para ver todas as movimentações.'
                  : 'Crie sua primeira movimentação usando o botão acima.'}
              </p>
              {temFiltrosAtivos && (
                <Button variant="outline" onClick={limparFiltros} className="mt-4">
                  <IconX className="mr-2 h-4 w-4" />
                  Limpar Filtros
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Empresa</TableHead>
                <TableHead>Centro de Custo</TableHead>
                <TableHead className="text-right">Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
                  {paginatedData.map((mov) => (
                <TableRow key={mov.id}>
                  <TableCell className="font-medium">
                        {formatDate(mov.data_transacao)}
                  </TableCell>
                  <TableCell>
                        <Badge variant="outline" className={getTipoBadge(mov.tipo_transacao)}>
                          {mov.tipo_transacao.replace('_', ' ').charAt(0).toUpperCase() + mov.tipo_transacao.replace('_', ' ').slice(1)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                        {mov.categoria?.nome || '-'}
                  </TableCell>
                  <TableCell>{mov.descricao}</TableCell>
                  <TableCell className="text-muted-foreground">
                        {mov.empresa?.nome_razao_social || '-'}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                        {mov.centro_custo?.nome || '-'}
                  </TableCell>
                  <TableCell className="text-right font-semibold">
                    <span
                      className={
                            mov.tipo_transacao === 'receita' || mov.tipo_transacao === 'aporte'
                              ? 'text-[hsl(var(--financeiro-receita))]'
                              : 'text-[hsl(var(--financeiro-despesas))]'
                      }
                    >
                          {mov.tipo_transacao === 'receita' || mov.tipo_transacao === 'aporte' ? '+' : '-'}
                          {formatCurrency(parseFloat(mov.valor?.toString() || '0'))}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
            </div>
          )}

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
                  
                  {/* Mostrar páginas */}
                  {(() => {
                    const pages: (number | 'ellipsis')[] = []
                    const maxVisible = 5

                    if (totalPages <= maxVisible) {
                      // Mostrar todas as páginas
                      for (let i = 1; i <= totalPages; i++) {
                        pages.push(i)
                      }
                    } else {
                      // Lógica simplificada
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
    </div>
  )
}

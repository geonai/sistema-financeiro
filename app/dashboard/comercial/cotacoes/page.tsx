'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { IconPlus, IconUpload, IconFile, IconCheck, IconLoader2, IconX, IconPencil, IconTrash } from '@tabler/icons-react'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { useCotacoes } from '@/hooks/use-cotacoes'
import { useSolicitacoesCampo } from '@/hooks/use-solicitacoes'
import { useEmpresas } from '@/hooks/use-empresas'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { UploadCotacao } from '@/components/comercial/upload-cotacao'
import { Checkbox } from '@/components/ui/checkbox'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { toast } from 'sonner'
import { Skeleton } from '@/components/ui/skeleton'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import type { StatusCotacao } from '@/lib/supabase-types'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'

const cotacaoSchema = z.object({
  solicitacao_id: z.string().optional(),
  fornecedor_id: z.string().optional(),
  valor_total: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) >= 0, {
    message: 'Valor total deve ser um número válido',
  }),
  prazo_entrega: z.string().optional(),
  condicoes_pagamento: z.string().optional(),
  observacoes: z.string().optional(),
  status: z.enum(['pendente', 'aprovada', 'rejeitada']).default('pendente'),
})

type CotacaoFormData = z.infer<typeof cotacaoSchema>

interface ItemCotacao {
  id: string
  nome_produto: string
  quantidade: number
  valor_unitario: number
  valor_total: number
  descricao?: string
}

export default function CotacoesPage() {
  const [open, setOpen] = useState(false)
  const [filtroStatus, setFiltroStatus] = useState<string>('todos')
  const [cotacaoEditando, setCotacaoEditando] = useState<string | null>(null)
  const [itens, setItens] = useState<ItemCotacao[]>([])
  const [itemEditando, setItemEditando] = useState<string | null>(null)
  const { cotacoes, loading, error, refetch, create, update, remove } = useCotacoes(
    undefined,
    filtroStatus !== 'todos' ? filtroStatus as StatusCotacao : undefined
  )
  const { solicitacoes } = useSolicitacoesCampo()
  const { empresas } = useEmpresas('fornecedor')

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm<CotacaoFormData>({
    resolver: zodResolver(cotacaoSchema),
    defaultValues: {
      status: 'pendente',
      valor_total: '0',
    },
  })

  const calcularValorTotal = () => {
    const totalItens = itens.reduce((acc, item) => acc + item.valor_total, 0)
    if (totalItens > 0) {
      setValue('valor_total', totalItens.toFixed(2))
    }
    return totalItens > 0 ? totalItens : parseFloat(watch('valor_total') || '0')
  }

  const adicionarItem = () => {
    const novoItem: ItemCotacao = {
      id: `item-${Date.now()}`,
      nome_produto: '',
      quantidade: 1,
      valor_unitario: 0,
      valor_total: 0,
      descricao: '',
    }
    setItens([...itens, novoItem])
    setItemEditando(novoItem.id)
  }

  const atualizarItem = (id: string, campo: keyof ItemCotacao, valor: any) => {
    const itensAtualizados = itens.map(item => {
      if (item.id === id) {
        const itemAtualizado = { ...item, [campo]: valor }
        if (campo === 'quantidade' || campo === 'valor_unitario') {
          itemAtualizado.valor_total = itemAtualizado.quantidade * itemAtualizado.valor_unitario
        }
        return itemAtualizado
      }
      return item
    })
    setItens(itensAtualizados)
    calcularValorTotal()
  }

  const removerItem = (id: string) => {
    setItens(itens.filter(item => item.id !== id))
    calcularValorTotal()
  }

  const onSubmit = async (data: CotacaoFormData) => {
    try {
      const valorTotal = calcularValorTotal()
      const itensFormatados = itens.map(item => ({
        nome_produto: item.nome_produto,
        quantidade: item.quantidade,
        valor_unitario: item.valor_unitario,
        valor_total: item.valor_total,
        descricao: item.descricao || undefined,
      }))

      if (cotacaoEditando) {
        await update(cotacaoEditando, {
          solicitacao_id: data.solicitacao_id || undefined,
          fornecedor_id: data.fornecedor_id || undefined,
          valor_total: valorTotal,
          prazo_entrega: data.prazo_entrega || undefined,
          condicoes_pagamento: data.condicoes_pagamento || undefined,
          observacoes: data.observacoes || undefined,
          status: data.status,
          itens: itensFormatados,
        })
        toast.success('Cotação atualizada com sucesso!')
      } else {
        await create({
          solicitacao_id: data.solicitacao_id || undefined,
          fornecedor_id: data.fornecedor_id || undefined,
          valor_total: valorTotal,
          prazo_entrega: data.prazo_entrega || undefined,
          condicoes_pagamento: data.condicoes_pagamento || undefined,
          observacoes: data.observacoes || undefined,
          status: data.status,
          itens: itensFormatados,
        })
        toast.success('Cotação criada com sucesso!')
      }
      setOpen(false)
      reset()
      setCotacaoEditando(null)
      setItens([])
      refetch()
    } catch (error: any) {
      toast.error('Erro ao salvar cotação', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  const handleEdit = (cotacao: any) => {
    setCotacaoEditando(cotacao.id)
    setValue('solicitacao_id', cotacao.solicitacao_id || '')
    setValue('fornecedor_id', cotacao.fornecedor_id || '')
    setValue('valor_total', cotacao.valor_total?.toString() || '0')
    setValue('prazo_entrega', cotacao.prazo_entrega || '')
    setValue('condicoes_pagamento', cotacao.condicoes_pagamento || '')
    setValue('observacoes', cotacao.observacoes || '')
    setValue('status', cotacao.status)
    
    // Carregar itens da cotação
    if (Array.isArray(cotacao.itens) && cotacao.itens.length > 0) {
      const itensFormatados: ItemCotacao[] = cotacao.itens.map((item: any, index: number) => ({
        id: item.id || `item-${index}`,
        nome_produto: item.nome_produto || item.nome || '',
        quantidade: parseFloat(item.quantidade?.toString() || '1'),
        valor_unitario: parseFloat(item.valor_unitario?.toString() || item.valorUnitario?.toString() || '0'),
        valor_total: parseFloat(item.valor_total?.toString() || item.valorTotal?.toString() || '0'),
        descricao: item.descricao || '',
      }))
      setItens(itensFormatados)
    } else {
      setItens([])
    }
    
    setOpen(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await remove(id)
      refetch()
    } catch (error: any) {
      toast.error('Erro ao excluir cotação', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-64" />
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <IconX className="h-5 w-5" />
            Erro ao carregar cotações
          </CardTitle>
          <CardDescription>
            {error.message || 'Ocorreu um erro ao carregar os dados.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={refetch} variant="outline">
            Tentar Novamente
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumbs */}
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Comercial', href: '/dashboard/comercial' },
          { label: 'Cotações' },
        ]}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Cotações</h1>
          <p className="text-muted-foreground mt-2">
            Fase 2: Gerenciamento de cotações de fornecedores
          </p>
        </div>
        <Dialog open={open} onOpenChange={(open) => {
          setOpen(open)
          if (!open) {
            reset()
            setCotacaoEditando(null)
          }
        }}>
          <DialogTrigger asChild>
            <Button>
              <IconPlus className="mr-2 h-4 w-4" />
              Nova Cotação
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {cotacaoEditando ? 'Editar Cotação' : 'Adicionar Cotação de Fornecedor'}
              </DialogTitle>
              <DialogDescription>
                Insira os dados da cotação recebida
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="solicitacao_id">Solicitação (opcional)</Label>
                    <Select onValueChange={(value) => setValue('solicitacao_id', value)} value={watch('solicitacao_id')}>
                      <SelectTrigger id="solicitacao_id">
                        <SelectValue placeholder="Selecione a solicitação" />
                      </SelectTrigger>
                      <SelectContent>
                        {solicitacoes.map((solicitacao) => (
                          <SelectItem key={solicitacao.id} value={solicitacao.id}>
                            {solicitacao.empresa_nome} - {solicitacao.descricao?.substring(0, 30)}...
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="fornecedor_id">Fornecedor (opcional)</Label>
                    <Select onValueChange={(value) => setValue('fornecedor_id', value)} value={watch('fornecedor_id')}>
                      <SelectTrigger id="fornecedor_id">
                        <SelectValue placeholder="Selecione o fornecedor" />
                      </SelectTrigger>
                      <SelectContent>
                        {empresas.map((empresa) => (
                          <SelectItem key={empresa.id} value={empresa.id}>
                            {empresa.nome_razao_social}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label>Itens da Cotação</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={adicionarItem}
                    >
                      <IconPlus className="mr-2 h-4 w-4" />
                      Adicionar Item
                    </Button>
                  </div>
                  
                  {itens.length > 0 && (
                    <div className="border rounded-lg p-4 space-y-2 max-h-64 overflow-y-auto">
                      {itens.map((item) => (
                        <div key={item.id} className="flex gap-2 items-start p-2 border rounded">
                          <div className="flex-1 grid grid-cols-5 gap-2">
                            <Input
                              placeholder="Nome do produto"
                              value={item.nome_produto}
                              onChange={(e) => atualizarItem(item.id, 'nome_produto', e.target.value)}
                              className="col-span-2"
                            />
                            <Input
                              type="number"
                              placeholder="Qtd"
                              value={item.quantidade || ''}
                              onChange={(e) => atualizarItem(item.id, 'quantidade', parseFloat(e.target.value) || 0)}
                              step="1"
                              min="1"
                            />
                            <Input
                              type="number"
                              placeholder="Valor unit."
                              value={item.valor_unitario || ''}
                              onChange={(e) => atualizarItem(item.id, 'valor_unitario', parseFloat(e.target.value) || 0)}
                              step="0.01"
                              min="0"
                            />
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium">
                                {new Intl.NumberFormat('pt-BR', {
                                  style: 'currency',
                                  currency: 'BRL',
                                }).format(item.valor_total)}
                              </span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removerItem(item.id)}
                              >
                                <IconTrash className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                      <div className="flex justify-end pt-2 border-t">
                        <span className="text-sm font-semibold">
                          Total: {new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          }).format(calcularValorTotal())}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="valor_total">Valor Total *</Label>
                    <Input
                      id="valor_total"
                      type="number"
                      placeholder="0,00"
                      step="0.01"
                      {...register('valor_total')}
                      readOnly={itens.length > 0}
                      className={itens.length > 0 ? 'bg-muted' : ''}
                    />
                    {errors.valor_total && (
                      <p className="text-sm text-destructive">{errors.valor_total.message}</p>
                    )}
                    {itens.length > 0 && (
                      <p className="text-xs text-muted-foreground">
                        O valor total é calculado automaticamente com base nos itens
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">

                  <div className="space-y-2">
                    <Label htmlFor="prazo_entrega">Prazo de Entrega</Label>
                    <Input
                      id="prazo_entrega"
                      placeholder="Ex: 30 dias"
                      {...register('prazo_entrega')}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="condicoes_pagamento">Condições de Pagamento</Label>
                  <Input
                    id="condicoes_pagamento"
                    placeholder="Ex: 50% entrada, 50% entrega"
                    {...register('condicoes_pagamento')}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="observacoes">Observações</Label>
                  <Textarea
                    id="observacoes"
                    placeholder="Observações adicionais sobre a cotação..."
                    rows={4}
                    {...register('observacoes')}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={watch('status')}
                    onValueChange={(value) => setValue('status', value as StatusCotacao)}
                  >
                    <SelectTrigger id="status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pendente">Pendente</SelectItem>
                      <SelectItem value="aprovada">Aprovada</SelectItem>
                      <SelectItem value="rejeitada">Rejeitada</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)} type="button">
                  Cancelar
                </Button>
                <Button type="submit">
                  {cotacaoEditando ? 'Atualizar' : 'Criar'} Cotação
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <Select value={filtroStatus} onValueChange={setFiltroStatus}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Filtrar por status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="pendente">Pendente</SelectItem>
                <SelectItem value="aprovada">Aprovada</SelectItem>
                <SelectItem value="rejeitada">Rejeitada</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Tabela de Cotações */}
      <Card>
        <CardHeader>
          <CardTitle>Todas as Cotações</CardTitle>
          <CardDescription>
            {cotacoes.length} cotação(ões) encontrada(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {cotacoes.length === 0 ? (
            <div className="text-center py-12">
              <IconFile className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhuma cotação encontrada</h3>
              <p className="text-muted-foreground mb-4">
                {filtroStatus !== 'todos'
                  ? 'Tente ajustar o filtro de status.'
                  : 'Crie sua primeira cotação usando o botão acima.'}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Solicitação</TableHead>
                  <TableHead>Fornecedor</TableHead>
                  <TableHead className="text-right">Valor Total</TableHead>
                  <TableHead>Prazo</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cotacoes.map((cotacao: any) => (
                  <TableRow key={cotacao.id}>
                    <TableCell>
                      {cotacao.solicitacao?.empresa_nome || '-'}
                    </TableCell>
                    <TableCell>
                      {cotacao.fornecedor?.nome_razao_social || '-'}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(parseFloat(cotacao.valor_total?.toString() || '0'))}
                    </TableCell>
                    <TableCell>{cotacao.prazo_entrega || '-'}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          cotacao.status === 'aprovada'
                            ? 'default'
                            : cotacao.status === 'rejeitada'
                            ? 'destructive'
                            : 'secondary'
                        }
                      >
                        {cotacao.status === 'pendente'
                          ? 'Pendente'
                          : cotacao.status === 'aprovada'
                          ? 'Aprovada'
                          : 'Rejeitada'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {format(new Date(cotacao.data_criacao), 'dd/MM/yyyy', { locale: ptBR })}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(cotacao)}
                        >
                          <IconPencil className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <IconTrash className="h-4 w-4 text-destructive" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
                              <AlertDialogDescription>
                                Tem certeza que deseja excluir esta cotação? Esta ação não pode ser desfeita.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(cotacao.id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Excluir
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

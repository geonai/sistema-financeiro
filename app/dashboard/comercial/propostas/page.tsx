'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { IconSend, IconDownload, IconEye, IconCheck, IconX, IconPlus, IconLoader2, IconPencil, IconTrash } from '@tabler/icons-react'
import { Textarea } from '@/components/ui/textarea'
import { usePropostasComerciais } from '@/hooks/use-propostas'
import { usePrecificacoes } from '@/hooks/use-precificacoes'
import { useContatos } from '@/hooks/use-contatos'
import { exportPropostaToPDF } from '@/lib/export-utils'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { toast } from 'sonner'
import { Skeleton } from '@/components/ui/skeleton'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import type { StatusProposta } from '@/lib/supabase-types'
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

const statusConfig: Record<StatusProposta, { label: string; color: string }> = {
  rascunho: { label: 'Rascunho', color: 'bg-gray-500' },
  enviada_aprovacao: { label: 'Enviada Aprovação', color: 'bg-orange-500' },
  aprovada: { label: 'Aprovada', color: 'bg-green-500' },
  enviada_cliente: { label: 'Enviada Cliente', color: 'bg-blue-500' },
  aceita: { label: 'Aceita', color: 'bg-green-600' },
  rejeitada: { label: 'Rejeitada', color: 'bg-red-500' },
  cancelada: { label: 'Cancelada', color: 'bg-gray-600' },
}

const propostaSchema = z.object({
  precificacao_id: z.string().min(1, 'Selecione uma precificação'),
  contato_id: z.string().optional(),
  numero_proposta: z.string().min(1, 'Número da proposta é obrigatório'),
  titulo: z.string().min(3, 'Título deve ter no mínimo 3 caracteres'),
  descricao: z.string().optional(),
  valor_total: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0, {
    message: 'Valor total deve ser um número positivo',
  }),
  validade_parcelas: z.string().refine((val) => !isNaN(parseInt(val)) && parseInt(val) > 0, {
    message: 'Validade em parcelas deve ser um número positivo',
  }).optional(),
  condicoes_pagamento: z.string().optional(),
  observacoes: z.string().optional(),
  status: z.enum(['rascunho', 'enviada_aprovacao', 'aprovada', 'enviada_cliente', 'aceita', 'rejeitada', 'cancelada']).default('rascunho'),
})

type PropostaFormData = z.infer<typeof propostaSchema>

export default function PropostasPage() {
  const [openDialog, setOpenDialog] = useState(false)
  const [openEnvio, setOpenEnvio] = useState(false)
  const [propostaEditando, setPropostaEditando] = useState<string | null>(null)
  const [propostaEnviando, setPropostaEnviando] = useState<string | null>(null)
  const [filtroStatus, setFiltroStatus] = useState<string>('todos')
  const [tipoEnvio, setTipoEnvio] = useState<'aprovacao' | 'cliente'>('cliente')

  const { propostas, loading, error, refetch, create, update, remove } = usePropostasComerciais(
    filtroStatus !== 'todos' ? filtroStatus as StatusProposta : undefined
  )
  const { precificacoes } = usePrecificacoes()
  const { contatos } = useContatos()

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm<PropostaFormData>({
    resolver: zodResolver(propostaSchema),
    defaultValues: {
      status: 'rascunho',
      validade_parcelas: '1',
    },
  })

  // Gerar número de proposta quando precificação for selecionada
  useEffect(() => {
    if (watch('precificacao_id') && !propostaEditando) {
      const precificacao = precificacoes.find((p: any) => p.id === watch('precificacao_id'))
      if (precificacao) {
        const anoAtual = new Date().getFullYear()
        const numeroSequencial = propostas.length + 1
        const numeroProposta = `PROP-${anoAtual}-${numeroSequencial.toString().padStart(3, '0')}`
        
        setValue('numero_proposta', numeroProposta)
        setValue('valor_total', (precificacao.valor_venda_total || 0).toString())
        setValue('titulo', `Proposta ${numeroProposta} - ${precificacao.cotacao?.fornecedor?.nome_razao_social || 'Cliente'}`)
      }
    }
  }, [watch('precificacao_id'), precificacoes, propostas.length, propostaEditando, setValue])

  const onSubmit = async (data: PropostaFormData) => {
    try {
      const propostaData = {
        precificacao_id: data.precificacao_id,
        contato_id: data.contato_id || undefined,
        numero_proposta: data.numero_proposta,
        titulo: data.titulo,
        descricao: data.descricao || undefined,
        valor_total: parseFloat(data.valor_total),
        validade_parcelas: data.validade_parcelas ? parseInt(data.validade_parcelas) : undefined,
        condicoes_pagamento: data.condicoes_pagamento || undefined,
        observacoes: data.observacoes || undefined,
        status: data.status,
        itens: [] as any[],
      }

      const precificacao = precificacoes.find((p) => p.id === data.precificacao_id)
      if (precificacao && precificacao.itens) {
        propostaData.itens = precificacao.itens as any[]
      }

      if (propostaEditando) {
        await update(propostaEditando, propostaData)
        toast.success('Proposta atualizada com sucesso!')
      } else {
        await create(propostaData)
        toast.success('Proposta criada com sucesso!')
      }

      setOpenDialog(false)
      reset()
      setPropostaEditando(null)
      refetch()
    } catch (error: any) {
      toast.error('Erro ao salvar proposta', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  const handleEdit = (proposta: any) => {
    setPropostaEditando(proposta.id)
    setValue('precificacao_id', proposta.precificacao_id || '')
    setValue('contato_id', proposta.contato_id || '')
    setValue('numero_proposta', proposta.numero_proposta)
    setValue('titulo', proposta.titulo)
    setValue('descricao', proposta.descricao || '')
    setValue('valor_total', proposta.valor_total?.toString() || '0')
    setValue('validade_parcelas', proposta.validade_parcelas?.toString() || proposta.validade_dias ? Math.ceil((proposta.validade_dias || 15) / 30).toString() : '1')
    setValue('condicoes_pagamento', proposta.condicoes_pagamento || '')
    setValue('observacoes', proposta.observacoes || '')
    setValue('status', proposta.status)
    setOpenDialog(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await remove(id)
      refetch()
    } catch (error: any) {
      toast.error('Erro ao excluir proposta', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  const handleEnviar = async (proposta: any, tipo: 'aprovacao' | 'cliente') => {
    try {
      setPropostaEnviando(proposta.id)
      
      const novoStatus = tipo === 'aprovacao' 
        ? 'enviada_aprovacao' 
        : 'enviada_cliente'

      await update(proposta.id, {
        status: novoStatus,
        data_envio: new Date().toISOString(),
      })

      if (tipo === 'cliente') {
        const contato = contatos.find((c) => c.id === proposta.contato_id)
        const whatsapp = contato?.whatsapp || ''
        
        if (whatsapp) {
          // Criar link do WhatsApp
          const mensagem = encodeURIComponent(
            `Olá! Enviando a proposta ${proposta.numero_proposta} no valor de ${new Intl.NumberFormat('pt-BR', {
              style: 'currency',
              currency: 'BRL',
            }).format(parseFloat(proposta.valor_total?.toString() || '0'))}.`
          )
          const whatsappUrl = `https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${mensagem}`
          
          // Abrir WhatsApp em nova aba
          window.open(whatsappUrl, '_blank')
        }
      }

      toast.success(`Proposta ${tipo === 'aprovacao' ? 'enviada para aprovação' : 'enviada para o cliente'}!`)
      setOpenEnvio(false)
      refetch()
    } catch (error: any) {
      toast.error('Erro ao enviar proposta', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setPropostaEnviando(null)
    }
  }

  const handleAceitar = async (proposta: any) => {
    try {
      await update(proposta.id, {
        status: 'aceita',
        data_resposta: new Date().toISOString(),
      })
      toast.success('Proposta marcada como aceita!', {
        description: 'Um lançamento de conta a receber foi criado automaticamente.',
      })
      refetch()
    } catch (error: any) {
      toast.error('Erro ao aceitar proposta', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  const handleExportPDF = (proposta: any) => {
    try {
      exportPropostaToPDF(proposta)
      toast.success('Proposta exportada com sucesso!')
    } catch (error: any) {
      toast.error('Erro ao exportar proposta', {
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
            Erro ao carregar propostas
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
          { label: 'Propostas' },
        ]}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Propostas Comerciais</h1>
          <p className="text-muted-foreground mt-2">
            Fase 4: Geração e envio de propostas
          </p>
        </div>
        <Dialog open={openDialog} onOpenChange={(open) => {
          setOpenDialog(open)
          if (!open) {
            reset()
            setPropostaEditando(null)
          }
        }}>
          <DialogTrigger asChild>
            <Button>
              <IconPlus className="mr-2 h-4 w-4" />
              Nova Proposta
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {propostaEditando ? 'Editar Proposta' : 'Nova Proposta Comercial'}
              </DialogTitle>
              <DialogDescription>
                Crie uma proposta comercial a partir de uma precificação
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="precificacao_id">Precificação *</Label>
                    <Select 
                      onValueChange={(value) => setValue('precificacao_id', value)} 
                      value={watch('precificacao_id')}
                      disabled={!!propostaEditando}
                    >
                      <SelectTrigger id="precificacao_id">
                        <SelectValue placeholder="Selecione uma precificação" />
                      </SelectTrigger>
                      <SelectContent>
                        {precificacoes.map((precificacao: any) => (
                          <SelectItem key={precificacao.id} value={precificacao.id}>
                            {precificacao.cotacao?.fornecedor?.nome_razao_social || 'Cliente'} -{' '}
                            {new Intl.NumberFormat('pt-BR', {
                              style: 'currency',
                              currency: 'BRL',
                            }).format(parseFloat(precificacao.valor_venda_total?.toString() || '0'))}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.precificacao_id && (
                      <p className="text-sm text-destructive">{errors.precificacao_id.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="numero_proposta">Número da Proposta *</Label>
                    <Input
                      id="numero_proposta"
                      placeholder="PROP-2025-001"
                      {...register('numero_proposta')}
                    />
                    {errors.numero_proposta && (
                      <p className="text-sm text-destructive">{errors.numero_proposta.message}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="titulo">Título *</Label>
                  <Input
                    id="titulo"
                    placeholder="Título da proposta"
                    {...register('titulo')}
                  />
                  {errors.titulo && (
                    <p className="text-sm text-destructive">{errors.titulo.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contato_id">Contato/Cliente (opcional)</Label>
                  <Select onValueChange={(value) => setValue('contato_id', value)} value={watch('contato_id')}>
                    <SelectTrigger id="contato_id">
                      <SelectValue placeholder="Selecione um contato" />
                    </SelectTrigger>
                    <SelectContent>
                      {contatos.map((contato) => (
                        <SelectItem key={contato.id} value={contato.id}>
                          {contato.nome} {contato.empresa && `- ${contato.empresa}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="valor_total">Valor Total *</Label>
                    <Input
                      id="valor_total"
                      type="number"
                      step="0.01"
                      placeholder="0,00"
                      {...register('valor_total')}
                    />
                    {errors.valor_total && (
                      <p className="text-sm text-destructive">{errors.valor_total.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="validade_parcelas">Validade (parcelas) *</Label>
                    <Input
                      id="validade_parcelas"
                      type="number"
                      placeholder="1"
                      {...register('validade_parcelas')}
                    />
                    {errors.validade_parcelas && (
                      <p className="text-sm text-destructive">{errors.validade_parcelas.message}</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Número de parcelas que a proposta será válida
                    </p>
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
                  <Label htmlFor="descricao">Descrição</Label>
                  <Textarea
                    id="descricao"
                    placeholder="Descrição detalhada da proposta..."
                    rows={4}
                    {...register('descricao')}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="observacoes">Observações</Label>
                  <Textarea
                    id="observacoes"
                    placeholder="Observações adicionais..."
                    rows={3}
                    {...register('observacoes')}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={watch('status')}
                    onValueChange={(value) => setValue('status', value as StatusProposta)}
                  >
                    <SelectTrigger id="status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="rascunho">Rascunho</SelectItem>
                      <SelectItem value="enviada_aprovacao">Enviada Aprovação</SelectItem>
                      <SelectItem value="aprovada">Aprovada</SelectItem>
                      <SelectItem value="enviada_cliente">Enviada Cliente</SelectItem>
                      <SelectItem value="aceita">Aceita</SelectItem>
                      <SelectItem value="rejeitada">Rejeitada</SelectItem>
                      <SelectItem value="cancelada">Cancelada</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpenDialog(false)} type="button">
                  Cancelar
                </Button>
                <Button type="submit">
                  {propostaEditando ? 'Atualizar' : 'Criar'} Proposta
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
                <SelectItem value="rascunho">Rascunho</SelectItem>
                <SelectItem value="enviada_aprovacao">Enviada Aprovação</SelectItem>
                <SelectItem value="aprovada">Aprovada</SelectItem>
                <SelectItem value="enviada_cliente">Enviada Cliente</SelectItem>
                <SelectItem value="aceita">Aceita</SelectItem>
                <SelectItem value="rejeitada">Rejeitada</SelectItem>
                <SelectItem value="cancelada">Cancelada</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Tabela de Propostas */}
      <Card>
        <CardHeader>
          <CardTitle>Todas as Propostas</CardTitle>
          <CardDescription>
            {propostas.length} proposta(s) encontrada(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {propostas.length === 0 ? (
            <div className="text-center py-12">
              <IconSend className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhuma proposta encontrada</h3>
              <p className="text-muted-foreground mb-4">
                {filtroStatus !== 'todos'
                  ? 'Tente ajustar o filtro de status.'
                  : 'Crie sua primeira proposta usando o botão acima.'}
              </p>
            </div>
          ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Número</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Valor Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Data Envio</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
                {propostas.map((proposta: any) => (
                <TableRow key={proposta.id}>
                    <TableCell className="font-medium">{proposta.numero_proposta}</TableCell>
                    <TableCell>{proposta.contato?.nome || proposta.contato?.empresa || '-'}</TableCell>
                    <TableCell className="font-mono">
                    {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL'
                      }).format(parseFloat(proposta.valor_total?.toString() || '0'))}
                  </TableCell>
                  <TableCell>
                      <Badge className={statusConfig[proposta.status as keyof typeof statusConfig]?.color || 'bg-gray-500'}>
                        {statusConfig[proposta.status as keyof typeof statusConfig]?.label || proposta.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                      {proposta.data_envio
                        ? format(new Date(proposta.data_envio), 'dd/MM/yyyy', { locale: ptBR })
                        : '-'}
                  </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleExportPDF(proposta)}
                          title="Exportar PDF"
                        >
                      <IconDownload className="h-4 w-4" />
                    </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(proposta)}
                        >
                          <IconPencil className="h-4 w-4" />
                        </Button>
                        <Dialog open={openEnvio && propostaEnviando === proposta.id} onOpenChange={(open) => {
                          if (!open) {
                            setOpenEnvio(false)
                            setPropostaEnviando(null)
                          } else {
                            setPropostaEnviando(proposta.id)
                            setOpenEnvio(true)
                          }
                        }}>
                      <DialogTrigger asChild>
                            <Button variant="default" size="sm" disabled={proposta.status === 'aceita' || proposta.status === 'cancelada'}>
                          <IconSend className="mr-2 h-4 w-4" />
                          Enviar
                        </Button>
                      </DialogTrigger>
                          <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Enviar Proposta</DialogTitle>
                          <DialogDescription>
                            Escolha como deseja enviar a proposta comercial
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          <div className="space-y-2">
                            <Label>Tipo de Envio</Label>
                            <div className="grid grid-cols-2 gap-2">
                              <Button
                                type="button"
                                    variant={tipoEnvio === 'aprovacao' ? 'default' : 'outline'}
                                    onClick={() => setTipoEnvio('aprovacao')}
                              >
                                Aprovação Interna
                              </Button>
                              <Button
                                type="button"
                                    variant={tipoEnvio === 'cliente' ? 'default' : 'outline'}
                                    onClick={() => setTipoEnvio('cliente')}
                              >
                                Cliente Final
                              </Button>
                            </div>
                          </div>

                              {tipoEnvio === 'cliente' && (
                              <div className="rounded-lg bg-blue-50 dark:bg-blue-950 p-4">
                                <p className="text-sm text-blue-800 dark:text-blue-200">
                                    {proposta.contato?.whatsapp
                                      ? `A proposta será enviada via WhatsApp para ${proposta.contato.whatsapp}`
                                      : 'Adicione um contato com WhatsApp para enviar a proposta.'}
                                </p>
                              </div>
                          )}
                        </div>
                        <DialogFooter>
                              <Button variant="outline" onClick={() => {
                                setOpenEnvio(false)
                                setPropostaEnviando(null)
                              }} type="button">
                            Cancelar
                          </Button>
                              <Button
                                onClick={() => handleEnviar(proposta, tipoEnvio)}
                                disabled={propostaEnviando === proposta.id || (tipoEnvio === 'cliente' && !proposta.contato?.whatsapp)}
                              >
                                {propostaEnviando === proposta.id ? (
                                  <>
                                    <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Enviando...
                                  </>
                                ) : (
                                  <>
                            <IconSend className="mr-2 h-4 w-4" />
                                    {tipoEnvio === 'aprovacao' ? 'Solicitar Aprovação' : 'Enviar para Cliente'}
                                  </>
                                )}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                        {(proposta.status === 'enviada_cliente' || proposta.status === 'aprovada') && proposta.status !== 'aceita' && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="outline" size="sm" className="text-green-600 hover:text-green-700">
                                <IconCheck className="h-4 w-4 mr-1" />
                                Aceitar
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Marcar Proposta como Aceita</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Ao aceitar esta proposta, um lançamento de conta a receber será criado automaticamente no valor de{' '}
                                  {new Intl.NumberFormat('pt-BR', {
                                    style: 'currency',
                                    currency: 'BRL',
                                  }).format(parseFloat(proposta.valor_total?.toString() || '0'))}
                                  . Deseja continuar?
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleAceitar(proposta)}
                                  className="bg-green-600 text-white hover:bg-green-700"
                                >
                                  Aceitar e Criar Lançamento
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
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
                                Tem certeza que deseja excluir esta proposta? Esta ação não pode ser desfeita.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(proposta.id)}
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

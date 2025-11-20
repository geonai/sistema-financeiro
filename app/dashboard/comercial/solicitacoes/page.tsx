'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { IconPlus, IconMicrophone, IconFile, IconClock, IconCheck, IconX, IconLoader2, IconPencil, IconTrash } from '@tabler/icons-react'
import { useSolicitacoesCampo } from '@/hooks/use-solicitacoes'
import { useContatos } from '@/hooks/use-contatos'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { toast } from 'sonner'
import { Skeleton } from '@/components/ui/skeleton'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import type { StatusSolicitacao } from '@/lib/supabase-types'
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

const statusConfig: Record<StatusSolicitacao, { label: string; color: string }> = {
  pendente: { label: 'Pendente', color: 'bg-yellow-500' },
  em_cotacao: { label: 'Em Cotação', color: 'bg-blue-500' },
  cotado: { label: 'Cotado', color: 'bg-green-500' },
  cancelado: { label: 'Cancelado', color: 'bg-red-500' },
}

const solicitacaoSchema = z.object({
  empresa_nome: z.string().min(3, 'Nome da empresa deve ter no mínimo 3 caracteres'),
  descricao: z.string().min(10, 'Descrição deve ter no mínimo 10 caracteres'),
  contato_id: z.string().optional(),
  transcricao: z.string().optional(),
  status: z.enum(['pendente', 'em_cotacao', 'cotado', 'cancelado']).default('pendente'),
})

type SolicitacaoFormData = z.infer<typeof solicitacaoSchema>

export default function SolicitacoesPage() {
  const [open, setOpen] = useState(false)
  const [filtroStatus, setFiltroStatus] = useState<string>('todos')
  const [solicitacaoEditando, setSolicitacaoEditando] = useState<string | null>(null)
  
  const { solicitacoes, loading, error, refetch, create, update, remove } = useSolicitacoesCampo(
    filtroStatus !== 'todos' ? filtroStatus as StatusSolicitacao : undefined
  )
  const { contatos } = useContatos()

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm<SolicitacaoFormData>({
    resolver: zodResolver(solicitacaoSchema),
    defaultValues: {
      status: 'pendente',
    },
  })

  const onSubmit = async (data: SolicitacaoFormData) => {
    try {
      if (solicitacaoEditando) {
        await update(solicitacaoEditando, data)
        toast.success('Solicitação atualizada com sucesso!')
      } else {
        await create({
          empresa_nome: data.empresa_nome,
          descricao: data.descricao,
          contato_id: data.contato_id || undefined,
          transcricao: data.transcricao || undefined,
          status: data.status,
        })
        toast.success('Solicitação criada com sucesso!')
      }
      setOpen(false)
      reset()
      setSolicitacaoEditando(null)
      refetch()
    } catch (error: any) {
      toast.error('Erro ao salvar solicitação', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  const handleEdit = (solicitacao: any) => {
    setSolicitacaoEditando(solicitacao.id)
    setValue('empresa_nome', solicitacao.empresa_nome)
    setValue('descricao', solicitacao.descricao || solicitacao.transcricao || '')
    setValue('contato_id', solicitacao.contato_id || '')
    setValue('status', solicitacao.status)
    setOpen(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await remove(id)
      refetch()
    } catch (error: any) {
      toast.error('Erro ao excluir solicitação', {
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
            Erro ao carregar solicitações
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
          { label: 'Solicitações de Campo' },
        ]}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Solicitações de Campo</h1>
          <p className="text-muted-foreground mt-2">
            Fase 1: Levantamento de necessidades pelos analistas
          </p>
        </div>
        <Dialog open={open} onOpenChange={(open) => {
          setOpen(open)
          if (!open) {
            reset()
            setSolicitacaoEditando(null)
          }
        }}>
          <DialogTrigger asChild>
            <Button>
              <IconPlus className="mr-2 h-4 w-4" />
              Nova Solicitação
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {solicitacaoEditando ? 'Editar Solicitação' : 'Nova Solicitação de Campo'}
              </DialogTitle>
              <DialogDescription>
                Registre o levantamento feito pelo analista de campo
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="empresa_nome">Nome da Empresa/Cliente *</Label>
                  <Input
                    id="empresa_nome"
                    placeholder="Nome da empresa ou cliente"
                    {...register('empresa_nome')}
                  />
                  {errors.empresa_nome && (
                    <p className="text-sm text-destructive">{errors.empresa_nome.message}</p>
                  )}
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="contato_id">Contato (opcional)</Label>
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

                <div className="space-y-2">
                  <Label htmlFor="descricao">Descrição/Levantamento *</Label>
                  <Textarea
                    id="descricao"
                    placeholder="Descreva as peças necessárias, serviços ou o levantamento feito pelo analista..."
                    rows={6}
                    {...register('descricao')}
                  />
                  {errors.descricao && (
                    <p className="text-sm text-destructive">{errors.descricao.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={watch('status')}
                    onValueChange={(value) => setValue('status', value as StatusSolicitacao)}
                  >
                    <SelectTrigger id="status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pendente">Pendente</SelectItem>
                      <SelectItem value="em_cotacao">Em Cotação</SelectItem>
                      <SelectItem value="cotado">Cotado</SelectItem>
                      <SelectItem value="cancelado">Cancelado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)} type="button">
                  Cancelar
                </Button>
                <Button type="submit">
                  {solicitacaoEditando ? 'Atualizar' : 'Criar'} Solicitação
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
                <SelectItem value="em_cotacao">Em Cotação</SelectItem>
                <SelectItem value="cotado">Cotado</SelectItem>
                <SelectItem value="cancelado">Cancelado</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Tabela de Solicitações */}
      <Card>
        <CardHeader>
          <CardTitle>Todas as Solicitações</CardTitle>
          <CardDescription>
            {solicitacoes.length} solicitação(ões) encontrada(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {solicitacoes.length === 0 ? (
            <div className="text-center py-12">
              <IconFile className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhuma solicitação encontrada</h3>
              <p className="text-muted-foreground mb-4">
                {filtroStatus !== 'todos'
                  ? 'Tente ajustar o filtro de status.'
                  : 'Crie sua primeira solicitação usando o botão acima.'}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Empresa/Cliente</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Contato</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {solicitacoes.map((solicitacao: any) => (
                  <TableRow key={solicitacao.id}>
                    <TableCell className="font-medium">{solicitacao.empresa_nome}</TableCell>
                    <TableCell className="max-w-md truncate">
                      {solicitacao.descricao || solicitacao.transcricao || '-'}
                    </TableCell>
                    <TableCell>
                      {solicitacao.contato?.nome || '-'}
                    </TableCell>
                    <TableCell>
                      <Badge className={statusConfig[solicitacao.status as keyof typeof statusConfig]?.color || 'bg-gray-500'}>
                        {statusConfig[solicitacao.status as keyof typeof statusConfig]?.label || solicitacao.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {format(new Date(solicitacao.data_criacao), 'dd/MM/yyyy', { locale: ptBR })}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(solicitacao)}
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
                                Tem certeza que deseja excluir esta solicitação? Esta ação não pode ser desfeita.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(solicitacao.id)}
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

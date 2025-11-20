'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { IconPlus, IconPhone, IconMail, IconEdit, IconTrash, IconLoader2, IconX } from '@tabler/icons-react'
import { Textarea } from '@/components/ui/textarea'
import { useContatos } from '@/hooks/use-contatos'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { toast } from 'sonner'
import { Skeleton } from '@/components/ui/skeleton'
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

const contatoSchema = z.object({
  nome: z.string().min(3, 'Nome deve ter no mínimo 3 caracteres'),
  empresa: z.string().optional(),
  cargo: z.string().optional(),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  telefone: z.string().optional(),
  whatsapp: z.string().optional(),
  observacoes: z.string().optional(),
  tags: z.array(z.string()).optional(),
})

type ContatoFormData = z.infer<typeof contatoSchema>

export default function ContatosPage() {
  const [open, setOpen] = useState(false)
  const [contatoEditando, setContatoEditando] = useState<string | null>(null)
  const { contatos, loading, error, refetch, create, update, remove } = useContatos()

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm<ContatoFormData>({
    resolver: zodResolver(contatoSchema),
  })

  const onSubmit = async (data: ContatoFormData) => {
    try {
      if (contatoEditando) {
        await update(contatoEditando, {
          nome: data.nome,
          empresa: data.empresa || undefined,
          cargo: data.cargo || undefined,
          email: data.email || undefined,
          telefone: data.telefone || undefined,
          whatsapp: data.whatsapp || undefined,
          observacoes: data.observacoes || undefined,
          tags: data.tags,
          ativo: true,
        })
        toast.success('Contato atualizado com sucesso!')
      } else {
        await create({
          nome: data.nome,
          empresa: data.empresa || undefined,
          cargo: data.cargo || undefined,
          email: data.email || undefined,
          telefone: data.telefone || undefined,
          whatsapp: data.whatsapp || undefined,
          observacoes: data.observacoes || undefined,
          tags: data.tags,
          ativo: true,
        })
        toast.success('Contato criado com sucesso!')
      }
      setOpen(false)
      reset()
      setContatoEditando(null)
      refetch()
    } catch (error: any) {
      toast.error('Erro ao salvar contato', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  const handleEdit = (contato: any) => {
    setContatoEditando(contato.id)
    setValue('nome', contato.nome)
    setValue('empresa', contato.empresa || '')
    setValue('cargo', contato.cargo || '')
    setValue('email', contato.email || '')
    setValue('telefone', contato.telefone || '')
    setValue('whatsapp', contato.whatsapp || '')
    setValue('observacoes', contato.observacoes || '')
    setOpen(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await remove(id)
      refetch()
    } catch (error: any) {
      toast.error('Erro ao excluir contato', {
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
            Erro ao carregar contatos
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Contatos de Clientes</h1>
          <p className="text-muted-foreground mt-2">
            Gerencie os contatos para envio de propostas
          </p>
        </div>
        <Dialog open={open} onOpenChange={(open) => {
          setOpen(open)
          if (!open) {
            reset()
            setContatoEditando(null)
          }
        }}>
          <DialogTrigger asChild>
            <Button>
              <IconPlus className="mr-2 h-4 w-4" />
              Novo Contato
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {contatoEditando ? 'Editar Contato' : 'Novo Contato'}
              </DialogTitle>
              <DialogDescription>
                Adicione as informações de contato do cliente
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="nome">Nome Completo *</Label>
                  <Input
                    id="nome"
                    placeholder="Nome do contato"
                    {...register('nome')}
                  />
                  {errors.nome && (
                    <p className="text-sm text-destructive">{errors.nome.message}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="empresa">Empresa</Label>
                    <Input
                      id="empresa"
                      placeholder="Nome da empresa"
                      {...register('empresa')}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cargo">Cargo</Label>
                    <Input
                      id="cargo"
                      placeholder="Cargo/Função"
                      {...register('cargo')}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="whatsapp">WhatsApp</Label>
                    <Input
                      id="whatsapp"
                      placeholder="(00) 00000-0000"
                      type="tel"
                      {...register('whatsapp')}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="telefone">Telefone</Label>
                    <Input
                      id="telefone"
                      placeholder="(00) 0000-0000"
                      type="tel"
                      {...register('telefone')}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">E-mail</Label>
                  <Input
                    id="email"
                    placeholder="email@exemplo.com"
                    type="email"
                    {...register('email')}
                  />
                  {errors.email && (
                    <p className="text-sm text-destructive">{errors.email.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="observacoes">Observações</Label>
                  <Textarea
                    id="observacoes"
                    placeholder="Informações adicionais..."
                    rows={3}
                    {...register('observacoes')}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)} type="button">
                  Cancelar
                </Button>
                <Button type="submit">
                  {contatoEditando ? 'Atualizar' : 'Salvar'} Contato
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Tabela de Contatos */}
      <Card>
        <CardHeader>
          <CardTitle>Todos os Contatos</CardTitle>
          <CardDescription>
            {contatos.length} contato(s) cadastrado(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {contatos.length === 0 ? (
            <div className="text-center py-12">
              <IconPhone className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhum contato cadastrado</h3>
              <p className="text-muted-foreground mb-4">
                Crie seu primeiro contato usando o botão acima.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Empresa</TableHead>
                  <TableHead>Cargo</TableHead>
                  <TableHead>WhatsApp</TableHead>
                  <TableHead>E-mail</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {contatos.map((contato) => (
                  <TableRow key={contato.id}>
                    <TableCell className="font-medium">{contato.nome}</TableCell>
                    <TableCell>{contato.empresa || '-'}</TableCell>
                    <TableCell>{contato.cargo || '-'}</TableCell>
                    <TableCell>
                      {contato.whatsapp ? (
                        <div className="flex items-center gap-2">
                          <IconPhone className="h-4 w-4 text-muted-foreground" />
                          {contato.whatsapp}
                        </div>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell>
                      {contato.email ? (
                        <div className="flex items-center gap-2">
                          <IconMail className="h-4 w-4 text-muted-foreground" />
                          {contato.email}
                        </div>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(contato)}
                        >
                          <IconEdit className="h-4 w-4" />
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
                                Tem certeza que deseja excluir este contato? Esta ação não pode ser desfeita.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(contato.id)}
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

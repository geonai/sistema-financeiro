"use client"

import { useState } from "react"
import { IconBuilding, IconPlus, IconPencil, IconTrash, IconSearch, IconLoader2, IconX } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { InputMasked } from "@/components/ui/input-masked"
import { TipoEntidade } from "@/lib/supabase-types"
import { useEmpresas } from "@/hooks/use-empresas"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { toast } from "sonner"
import { Skeleton } from "@/components/ui/skeleton"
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
} from "@/components/ui/alert-dialog"

const tipoEntidadeLabels: Record<TipoEntidade, string> = {
  cliente: 'Cliente',
  fornecedor: 'Fornecedor',
  funcionario: 'Funcionário',
  empresa_propria: 'Empresa Própria'
}

const tipoEntidadeCores: Record<TipoEntidade, string> = {
  cliente: 'bg-green-500/10 text-green-700 dark:text-green-400',
  fornecedor: 'bg-blue-500/10 text-blue-700 dark:text-blue-400',
  funcionario: 'bg-purple-500/10 text-purple-700 dark:text-purple-400',
  empresa_propria: 'bg-orange-500/10 text-orange-700 dark:text-orange-400'
}

const empresaSchema = z.object({
  nome_razao_social: z.string().min(3, 'Razão social deve ter no mínimo 3 caracteres'),
  nome_fantasia: z.string().optional(),
  cnpj: z.string().optional(),
  tipo_entidade: z.enum(['cliente', 'fornecedor', 'funcionario', 'empresa_propria']),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  telefone: z.string().optional(),
  observacoes: z.string().optional(),
})

type EmpresaFormData = z.infer<typeof empresaSchema>

export function EmpresasList() {
  const [filtroTipo, setFiltroTipo] = useState<string>("todos")
  const [busca, setBusca] = useState("")
  const [modalOpen, setModalOpen] = useState(false)
  const [empresaEditando, setEmpresaEditando] = useState<string | null>(null)
  
  const { empresas, loading, error, refetch, create, update, remove } = useEmpresas(
    filtroTipo !== "todos" ? filtroTipo as TipoEntidade : undefined
  )

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm<EmpresaFormData>({
    resolver: zodResolver(empresaSchema),
    defaultValues: {
      tipo_entidade: 'cliente',
    },
  })

  const empresasFiltradas = empresas.filter((empresa) => {
    const matchBusca = empresa.nome_razao_social.toLowerCase().includes(busca.toLowerCase()) ||
      empresa.cnpj?.includes(busca) ||
      empresa.email?.toLowerCase().includes(busca.toLowerCase())
    return matchBusca
  })

  const onSubmit = async (data: EmpresaFormData) => {
    try {
      if (empresaEditando) {
        await update(empresaEditando, data)
        toast.success('Empresa atualizada com sucesso!')
      } else {
        await create({
          ...data,
          email: data.email || undefined,
          telefone: data.telefone || undefined,
          observacoes: data.observacoes || undefined,
          ativo: true,
        })
        toast.success('Empresa criada com sucesso!')
      }
      setModalOpen(false)
      reset()
      setEmpresaEditando(null)
      refetch()
    } catch (error: any) {
      toast.error('Erro ao salvar empresa', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  const handleEdit = (empresa: any) => {
    setEmpresaEditando(empresa.id)
    setValue('nome_razao_social', empresa.nome_razao_social)
    setValue('nome_fantasia', empresa.nome_fantasia || '')
    setValue('cnpj', empresa.cnpj || '')
    setValue('tipo_entidade', empresa.tipo_entidade)
    setValue('email', empresa.email || '')
    setValue('telefone', empresa.telefone || '')
    setValue('observacoes', empresa.observacoes || '')
    setModalOpen(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await remove(id)
      toast.success('Empresa excluída com sucesso!')
      refetch()
    } catch (error: any) {
      toast.error('Erro ao excluir empresa', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  const handleCloseModal = () => {
    setModalOpen(false)
    reset()
    setEmpresaEditando(null)
  }

  if (loading && empresas.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <IconBuilding className="size-5" />
            Empresas
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <Skeleton className="h-10 flex-1" />
            <Skeleton className="h-10 w-48" />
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
            Erro ao carregar empresas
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
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <IconBuilding className="size-5" />
                Empresas
              </CardTitle>
              <CardDescription>
                Gerencie clientes, fornecedores e funcionários
              </CardDescription>
            </div>
            <Button onClick={() => {
              reset()
              setEmpresaEditando(null)
              setModalOpen(true)
            }}>
              <IconPlus className="size-4 mr-2" />
              Nova Empresa
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <IconSearch className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome, CNPJ ou email..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={filtroTipo} onValueChange={setFiltroTipo}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Filtrar por tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os tipos</SelectItem>
                <SelectItem value="cliente">Clientes</SelectItem>
                <SelectItem value="fornecedor">Fornecedores</SelectItem>
                <SelectItem value="funcionario">Funcionários</SelectItem>
                <SelectItem value="empresa_propria">Empresa Própria</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Razão Social</TableHead>
                  <TableHead>Nome Fantasia</TableHead>
                  <TableHead>CNPJ</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Contato</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {empresasFiltradas.length > 0 ? (
                  empresasFiltradas.map((empresa) => (
                    <TableRow key={empresa.id}>
                      <TableCell className="font-medium">
                        {empresa.nome_razao_social}
                      </TableCell>
                      <TableCell>{empresa.nome_fantasia || "-"}</TableCell>
                      <TableCell className="font-mono text-sm">
                        {empresa.cnpj || "-"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={tipoEntidadeCores[empresa.tipo_entidade]}
                        >
                          {tipoEntidadeLabels[empresa.tipo_entidade]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1 text-sm">
                          <span>{empresa.email || "-"}</span>
                          <span className="text-muted-foreground">
                            {empresa.telefone || "-"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => handleEdit(empresa)}
                          >
                            <IconPencil className="size-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <IconTrash className="size-4 text-destructive" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Tem certeza que deseja excluir a empresa "{empresa.nome_razao_social}"?
                                  Esta ação não pode ser desfeita.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(empresa.id)}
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
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <p className="text-muted-foreground">
                          {busca || filtroTipo !== "todos" 
                            ? "Nenhuma empresa encontrada com os filtros aplicados."
                            : "Nenhuma empresa cadastrada."
                          }
                        </p>
                        {!busca && filtroTipo === "todos" && (
                          <Button onClick={() => setModalOpen(true)} variant="outline">
                            <IconPlus className="size-4 mr-2" />
                            Criar primeira empresa
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>
              Mostrando {empresasFiltradas.length} de {empresas.length} empresas
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Modal de Criação/Edição */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {empresaEditando ? 'Editar Empresa' : 'Nova Empresa'}
            </DialogTitle>
            <DialogDescription>
              {empresaEditando 
                ? 'Atualize os dados da empresa' 
                : 'Preencha os dados para criar uma nova empresa'
              }
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="tipo_entidade">Tipo de Entidade *</Label>
                <Select
                  onValueChange={(value) => setValue('tipo_entidade', value as TipoEntidade)}
                  defaultValue="cliente"
                >
                  <SelectTrigger id="tipo_entidade">
                    <SelectValue placeholder="Selecione o tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cliente">Cliente</SelectItem>
                    <SelectItem value="fornecedor">Fornecedor</SelectItem>
                    <SelectItem value="funcionario">Funcionário</SelectItem>
                    <SelectItem value="empresa_propria">Empresa Própria</SelectItem>
                  </SelectContent>
                </Select>
                {errors.tipo_entidade && (
                  <p className="text-sm text-destructive">{errors.tipo_entidade.message}</p>
                )}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="nome_razao_social">Razão Social *</Label>
                <Input
                  id="nome_razao_social"
                  placeholder="Nome completo da empresa"
                  {...register('nome_razao_social')}
                />
                {errors.nome_razao_social && (
                  <p className="text-sm text-destructive">{errors.nome_razao_social.message}</p>
                )}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="nome_fantasia">Nome Fantasia</Label>
                <Input
                  id="nome_fantasia"
                  placeholder="Nome comercial (opcional)"
                  {...register('nome_fantasia')}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="cnpj">CNPJ</Label>
                  <InputMasked
                    id="cnpj"
                    mask="cnpj"
                    placeholder="00.000.000/0000-00"
                    value={watch('cnpj') || ''}
                    onChange={(value: string) => setValue('cnpj', value)}
                    unmaskOnChange={true}
                  />
                  {errors.cnpj && (
                    <p className="text-sm text-destructive">{errors.cnpj.message}</p>
                  )}
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="telefone">Telefone</Label>
                  <InputMasked
                    id="telefone"
                    mask="phone"
                    placeholder="(00) 00000-0000"
                    value={watch('telefone') || ''}
                    onChange={(value: string) => setValue('telefone', value)}
                    unmaskOnChange={true}
                  />
                  {errors.telefone && (
                    <p className="text-sm text-destructive">{errors.telefone.message}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="contato@empresa.com"
                  {...register('email')}
                />
                {errors.email && (
                  <p className="text-sm text-destructive">{errors.email.message}</p>
                )}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="observacoes">Observações</Label>
                <Textarea
                  id="observacoes"
                  placeholder="Observações adicionais..."
                  className="min-h-[80px]"
                  {...register('observacoes')}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseModal}>
                Cancelar
              </Button>
              <Button type="submit">
                {empresaEditando ? 'Atualizar' : 'Criar'} Empresa
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}

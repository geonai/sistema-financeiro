"use client"

import { useState, useEffect } from "react"
import { IconTargetArrow, IconPlus, IconPencil, IconTrash, IconSearch, IconLoader2, IconX } from "@tabler/icons-react"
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
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { CentroCusto, TipoCentroCusto } from "@/lib/supabase-types"
import { getCentrosCusto, createCentroCusto, updateCentroCusto, deleteCentroCusto, getEmpresas } from "@/lib/supabase-queries"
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

const tipoCentroCustoLabels: Record<TipoCentroCusto, string> = {
  cliente: 'Cliente',
  fornecedor: 'Fornecedor',
  funcionario: 'Funcionário',
  empresa: 'Empresa',
  projeto: 'Projeto',
  obra: 'Obra'
}

const tipoCentroCustoCores: Record<TipoCentroCusto, string> = {
  cliente: 'bg-green-500/10 text-green-700 dark:text-green-400',
  fornecedor: 'bg-blue-500/10 text-blue-700 dark:text-blue-400',
  funcionario: 'bg-purple-500/10 text-purple-700 dark:text-purple-400',
  empresa: 'bg-orange-500/10 text-orange-700 dark:text-orange-400',
  projeto: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-400',
  obra: 'bg-pink-500/10 text-pink-700 dark:text-pink-400'
}

const centroCustoSchema = z.object({
  nome: z.string().min(3, 'Nome deve ter no mínimo 3 caracteres'),
  codigo: z.string().optional(),
  tipo: z.enum(['cliente', 'fornecedor', 'funcionario', 'empresa', 'projeto', 'obra']),
  empresa_id: z.string().optional(),
  descricao: z.string().optional(),
})

type CentroCustoFormData = z.infer<typeof centroCustoSchema>

export function CentrosCustoList() {
  const [filtroTipo, setFiltroTipo] = useState<string>("todos")
  const [busca, setBusca] = useState("")
  const [centrosCusto, setCentrosCusto] = useState<CentroCusto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [centroEditando, setCentroEditando] = useState<string | null>(null)
  const [empresas, setEmpresas] = useState<any[]>([])

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
  } = useForm<CentroCustoFormData>({
    resolver: zodResolver(centroCustoSchema),
    defaultValues: {
      tipo: 'projeto',
    },
  })

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true)
        setError(null)
        const [centros, empresasData] = await Promise.all([
          getCentrosCusto(),
          getEmpresas(),
        ])
        setCentrosCusto(centros)
        setEmpresas(empresasData)
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Erro ao carregar centros de custo')
        setError(error)
        toast.error('Erro ao carregar centros de custo', {
          description: error.message,
        })
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  const refresh = async () => {
    try {
      setLoading(true)
      const data = await getCentrosCusto()
      setCentrosCusto(data)
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao atualizar centros de custo')
      setError(error)
    } finally {
      setLoading(false)
    }
  }

  const onSubmit = async (data: CentroCustoFormData) => {
    try {
      if (centroEditando) {
        await updateCentroCusto(centroEditando, data)
        toast.success('Centro de custo atualizado com sucesso!')
      } else {
        await createCentroCusto({
          ...data,
          empresa_id: data.empresa_id || undefined,
          descricao: data.descricao || undefined,
          ativo: true,
        })
        toast.success('Centro de custo criado com sucesso!')
      }
      setModalOpen(false)
      reset()
      setCentroEditando(null)
      refresh()
    } catch (error: any) {
      toast.error('Erro ao salvar centro de custo', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  const handleEdit = (centro: CentroCusto) => {
    setCentroEditando(centro.id)
    setValue('nome', centro.nome)
    setValue('codigo', centro.codigo || '')
    setValue('tipo', centro.tipo)
    setValue('empresa_id', centro.empresa_id || '')
    setValue('descricao', centro.descricao || '')
    setModalOpen(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteCentroCusto(id)
      toast.success('Centro de custo excluído com sucesso!')
      refresh()
    } catch (error: any) {
      toast.error('Erro ao excluir centro de custo', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  const handleCloseModal = () => {
    setModalOpen(false)
    reset()
    setCentroEditando(null)
  }

  const centrosFiltrados = centrosCusto.filter((centro) => {
    const matchTipo = filtroTipo === "todos" || centro.tipo === filtroTipo
    const matchBusca = centro.nome.toLowerCase().includes(busca.toLowerCase()) ||
      centro.codigo?.toLowerCase().includes(busca.toLowerCase())
    return matchTipo && matchBusca
  })

  if (loading && centrosCusto.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <IconTargetArrow className="size-5" />
            Centros de Custo
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <Skeleton className="h-10 flex-1" />
            <Skeleton className="h-10 w-48" />
          </div>
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error && centrosCusto.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <IconX className="size-5" />
            Erro ao carregar centros de custo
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
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <IconTargetArrow className="size-5" />
                Centros de Custo
              </CardTitle>
              <CardDescription>
                Organize custos por projetos, clientes e departamentos
              </CardDescription>
            </div>
            <Button onClick={() => {
              reset()
              setCentroEditando(null)
              setModalOpen(true)
            }}>
              <IconPlus className="size-4 mr-2" />
              Novo Centro
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <IconSearch className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome ou código..."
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
                <SelectItem value="cliente">Cliente</SelectItem>
                <SelectItem value="fornecedor">Fornecedor</SelectItem>
                <SelectItem value="funcionario">Funcionário</SelectItem>
                <SelectItem value="empresa">Empresa</SelectItem>
                <SelectItem value="projeto">Projeto</SelectItem>
                <SelectItem value="obra">Obra</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Código</TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {centrosFiltrados.length > 0 ? (
                  centrosFiltrados.map((centro) => (
                    <TableRow key={centro.id}>
                      <TableCell className="font-mono text-sm font-medium">
                        {centro.codigo || "-"}
                      </TableCell>
                      <TableCell className="font-medium">{centro.nome}</TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={tipoCentroCustoCores[centro.tipo]}
                        >
                          {tipoCentroCustoLabels[centro.tipo]}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-xs truncate text-sm text-muted-foreground">
                        {centro.descricao || "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => handleEdit(centro)}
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
                                  Tem certeza que deseja excluir o centro de custo "{centro.nome}"?
                                  Esta ação não pode ser desfeita.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(centro.id)}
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
                    <TableCell colSpan={5} className="h-24 text-center">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <p className="text-muted-foreground">
                          {busca || filtroTipo !== "todos" 
                            ? "Nenhum centro de custo encontrado com os filtros aplicados."
                            : "Nenhum centro de custo cadastrado."
                          }
                        </p>
                        {!busca && filtroTipo === "todos" && (
                          <Button onClick={() => setModalOpen(true)} variant="outline">
                            <IconPlus className="size-4 mr-2" />
                            Criar primeiro centro de custo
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
              Mostrando {centrosFiltrados.length} de {centrosCusto.length} centros de custo
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Modal de Criação/Edição */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {centroEditando ? 'Editar Centro de Custo' : 'Novo Centro de Custo'}
            </DialogTitle>
            <DialogDescription>
              {centroEditando 
                ? 'Atualize os dados do centro de custo' 
                : 'Preencha os dados para criar um novo centro de custo'
              }
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="tipo">Tipo *</Label>
                <Select
                  onValueChange={(value) => setValue('tipo', value as TipoCentroCusto)}
                  defaultValue="projeto"
                >
                  <SelectTrigger id="tipo">
                    <SelectValue placeholder="Selecione o tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cliente">Cliente</SelectItem>
                    <SelectItem value="fornecedor">Fornecedor</SelectItem>
                    <SelectItem value="funcionario">Funcionário</SelectItem>
                    <SelectItem value="empresa">Empresa</SelectItem>
                    <SelectItem value="projeto">Projeto</SelectItem>
                    <SelectItem value="obra">Obra</SelectItem>
                  </SelectContent>
                </Select>
                {errors.tipo && (
                  <p className="text-sm text-destructive">{errors.tipo.message}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="nome">Nome *</Label>
                  <Input
                    id="nome"
                    placeholder="Nome do centro de custo"
                    {...register('nome')}
                  />
                  {errors.nome && (
                    <p className="text-sm text-destructive">{errors.nome.message}</p>
                  )}
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="codigo">Código</Label>
                  <Input
                    id="codigo"
                    placeholder="CC-001"
                    {...register('codigo')}
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="empresa_id">Empresa (Opcional)</Label>
                <Select onValueChange={(value) => setValue('empresa_id', value)}>
                  <SelectTrigger id="empresa_id">
                    <SelectValue placeholder="Selecione a empresa" />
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

              <div className="grid gap-2">
                <Label htmlFor="descricao">Descrição</Label>
                <Textarea
                  id="descricao"
                  placeholder="Descrição do centro de custo..."
                  className="min-h-[80px]"
                  {...register('descricao')}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleCloseModal}>
                Cancelar
              </Button>
              <Button type="submit">
                {centroEditando ? 'Atualizar' : 'Criar'} Centro de Custo
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}

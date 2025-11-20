"use client"

import { useState, useEffect } from "react"
import { IconTag, IconPlus, IconPencil, IconTrash, IconSearch, IconLoader2, IconX } from "@tabler/icons-react"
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
import { CategoriaFinanceira, TipoFinanceiro, GrupoDespesa } from "@/lib/supabase-types"
import { getCategoriasFinanceiras, createCategoriaFinanceira, updateCategoriaFinanceira, deleteCategoriaFinanceira } from "@/lib/supabase-queries"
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

const tipoFinanceiroLabels: Record<TipoFinanceiro, string> = {
  custo_fixo: 'Custo Fixo',
  custo_variavel: 'Custo Variável',
  despesa_fixa: 'Despesa Fixa',
  despesa_variavel: 'Despesa Variável',
  faturamento: 'Faturamento',
  aporte_financeiro: 'Aporte Financeiro',
  retirada_socios: 'Retirada Sócios'
}

const categoriaSchema = z.object({
  nome: z.string().min(3, 'Nome deve ter no mínimo 3 caracteres'),
  icone: z.string().default('📌'),
  cor: z.string().default('#2563eb'),
  tipo_financeiro: z.enum([
    'custo_fixo',
    'custo_variavel',
    'despesa_fixa',
    'despesa_variavel',
    'faturamento',
    'aporte_financeiro',
    'retirada_socios'
  ]),
  grupo_despesa: z.enum(['G1', 'Diagonal', 'outros']).optional(),
  descricao: z.string().optional(),
})

type CategoriaFormData = z.infer<typeof categoriaSchema>

// Exportar para usar na página principal
export function CategoriasFinanceirasList() {
  return <CategoriasList />
}

function CategoriasList() {
  const [filtroTipo, setFiltroTipo] = useState<string>("todos")
  const [busca, setBusca] = useState("")
  const [categorias, setCategorias] = useState<CategoriaFinanceira[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [categoriaEditando, setCategoriaEditando] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm<CategoriaFormData>({
    resolver: zodResolver(categoriaSchema),
    defaultValues: {
      icone: '📌',
      cor: '#2563eb',
      tipo_financeiro: 'despesa_fixa',
    },
  })

  const tipoFinanceiro = watch('tipo_financeiro')

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true)
        setError(null)
        const data = await getCategoriasFinanceiras()
        setCategorias(data)
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Erro ao carregar categorias')
        setError(error)
        toast.error('Erro ao carregar categorias', {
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
      const data = await getCategoriasFinanceiras()
      setCategorias(data)
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao atualizar categorias')
      setError(error)
    } finally {
      setLoading(false)
    }
  }

  const onSubmit = async (data: CategoriaFormData) => {
    try {
      if (categoriaEditando) {
        await updateCategoriaFinanceira(categoriaEditando, {
          ...data,
          grupo_despesa: data.grupo_despesa || undefined,
          descricao: data.descricao || undefined,
        })
        toast.success('Categoria atualizada com sucesso!')
      } else {
        await createCategoriaFinanceira({
          ...data,
          grupo_despesa: data.grupo_despesa || undefined,
          descricao: data.descricao || undefined,
          ativo: true,
          padrao: false,
        })
        toast.success('Categoria criada com sucesso!')
      }
      setModalOpen(false)
      reset()
      setCategoriaEditando(null)
      refresh()
      
      // Disparar evento para atualizar outros componentes
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('categoria-criada'))
        window.dispatchEvent(new Event('categoria-atualizada'))
      }
    } catch (error: any) {
      toast.error('Erro ao salvar categoria', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  const handleEdit = (categoria: CategoriaFinanceira) => {
    setCategoriaEditando(categoria.id)
    setValue('nome', categoria.nome)
    setValue('icone', categoria.icone || '📌')
    setValue('cor', categoria.cor || '#2563eb')
    setValue('tipo_financeiro', categoria.tipo_financeiro)
    setValue('grupo_despesa', categoria.grupo_despesa || undefined)
    setValue('descricao', categoria.descricao || '')
    setModalOpen(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteCategoriaFinanceira(id)
      toast.success('Categoria excluída com sucesso!')
      refresh()
    } catch (error: any) {
      toast.error('Erro ao excluir categoria', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  const handleCloseModal = () => {
    setModalOpen(false)
    reset()
    setCategoriaEditando(null)
  }

  const categoriasFiltradas = categorias.filter((categoria) => {
    const matchTipo = filtroTipo === "todos" || categoria.tipo_financeiro === filtroTipo
    const matchBusca = categoria.nome.toLowerCase().includes(busca.toLowerCase())
    return matchTipo && matchBusca
  })

  if (loading && categorias.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <IconTag className="size-5" />
            Categorias Financeiras
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <Skeleton className="h-10 flex-1" />
            <Skeleton className="h-10 w-56" />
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

  if (error && categorias.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <IconX className="size-5" />
            Erro ao carregar categorias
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
                <IconTag className="size-5" />
                Categorias Financeiras
              </CardTitle>
              <CardDescription>
                Organize transações por categorias e tipos financeiros
              </CardDescription>
            </div>
            <Button onClick={() => {
              reset()
              setCategoriaEditando(null)
              setModalOpen(true)
            }}>
              <IconPlus className="size-4 mr-2" />
              Nova Categoria
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <IconSearch className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar categoria..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={filtroTipo} onValueChange={setFiltroTipo}>
              <SelectTrigger className="w-full sm:w-56">
                <SelectValue placeholder="Filtrar por tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os tipos</SelectItem>
                <SelectItem value="custo_fixo">Custo Fixo</SelectItem>
                <SelectItem value="custo_variavel">Custo Variável</SelectItem>
                <SelectItem value="despesa_fixa">Despesa Fixa</SelectItem>
                <SelectItem value="despesa_variavel">Despesa Variável</SelectItem>
                <SelectItem value="faturamento">Faturamento</SelectItem>
                <SelectItem value="aporte_financeiro">Aporte Financeiro</SelectItem>
                <SelectItem value="retirada_socios">Retirada Sócios</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Tipo Financeiro</TableHead>
                  <TableHead>Grupo</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categoriasFiltradas.length > 0 ? (
                  categoriasFiltradas.map((categoria) => (
                    <TableRow key={categoria.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-3">
                          <div
                            className="flex size-8 items-center justify-center rounded-lg text-lg"
                            style={{ backgroundColor: `${categoria.cor}20` }}
                          >
                            {categoria.icone}
                          </div>
                          <span>{categoria.nome}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {tipoFinanceiroLabels[categoria.tipo_financeiro]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {categoria.grupo_despesa ? (
                          <Badge variant="secondary">
                            {categoria.grupo_despesa}
                          </Badge>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                      <TableCell className="max-w-xs truncate text-sm text-muted-foreground">
                        {categoria.descricao || "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => handleEdit(categoria)}
                          >
                            <IconPencil className="size-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                disabled={categoria.padrao}
                              >
                                <IconTrash className="size-4 text-destructive" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Tem certeza que deseja excluir a categoria "{categoria.nome}"?
                                  Esta ação não pode ser desfeita.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(categoria.id)}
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
                            ? "Nenhuma categoria encontrada com os filtros aplicados."
                            : "Nenhuma categoria cadastrada."
                          }
                        </p>
                        {!busca && filtroTipo === "todos" && (
                          <Button onClick={() => setModalOpen(true)} variant="outline">
                            <IconPlus className="size-4 mr-2" />
                            Criar primeira categoria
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
              Mostrando {categoriasFiltradas.length} de {categorias.length} categorias
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Modal de Criação/Edição */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {categoriaEditando ? 'Editar Categoria' : 'Nova Categoria'}
            </DialogTitle>
            <DialogDescription>
              {categoriaEditando 
                ? 'Atualize os dados da categoria' 
                : 'Preencha os dados para criar uma nova categoria financeira'
              }
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="tipo_financeiro">Tipo Financeiro *</Label>
                <Select
                  onValueChange={(value) => setValue('tipo_financeiro', value as TipoFinanceiro)}
                  defaultValue="despesa_fixa"
                >
                  <SelectTrigger id="tipo_financeiro">
                    <SelectValue placeholder="Selecione o tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="custo_fixo">Custo Fixo</SelectItem>
                    <SelectItem value="custo_variavel">Custo Variável</SelectItem>
                    <SelectItem value="despesa_fixa">Despesa Fixa</SelectItem>
                    <SelectItem value="despesa_variavel">Despesa Variável</SelectItem>
                    <SelectItem value="faturamento">Faturamento</SelectItem>
                    <SelectItem value="aporte_financeiro">Aporte Financeiro</SelectItem>
                    <SelectItem value="retirada_socios">Retirada Sócios</SelectItem>
                  </SelectContent>
                </Select>
                {errors.tipo_financeiro && (
                  <p className="text-sm text-destructive">{errors.tipo_financeiro.message}</p>
                )}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="nome">Nome *</Label>
                <Input
                  id="nome"
                  placeholder="Nome da categoria"
                  {...register('nome')}
                />
                {errors.nome && (
                  <p className="text-sm text-destructive">{errors.nome.message}</p>
                )}
              </div>

              {tipoFinanceiro === 'faturamento' && (
                <div className="grid gap-2">
                  <Label htmlFor="grupo_despesa">Grupo de Despesa</Label>
                  <Select onValueChange={(value) => setValue('grupo_despesa', value as GrupoDespesa)}>
                    <SelectTrigger id="grupo_despesa">
                      <SelectValue placeholder="Selecione o grupo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="G1">G1</SelectItem>
                      <SelectItem value="Diagonal">Diagonal</SelectItem>
                      <SelectItem value="outros">Outros</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="icone">Ícone</Label>
                  <Input
                    id="icone"
                    placeholder="📌"
                    {...register('icone')}
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="cor">Cor (Hex)</Label>
                  <Input
                    id="cor"
                    type="color"
                    {...register('cor')}
                    className="h-10"
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="descricao">Descrição</Label>
                <Textarea
                  id="descricao"
                  placeholder="Descrição da categoria..."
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
                {categoriaEditando ? 'Atualizar' : 'Criar'} Categoria
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}

'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Plus, Target, TrendingUp, TrendingDown, Calendar, Loader2, Edit, Trash2 } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { getMetasFinanceiras, createMetaFinanceira, updateMetaFinanceira, deleteMetaFinanceira, calcularRealizacaoMeta } from '@/lib/supabase-queries'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { toast } from 'sonner'
import { Skeleton } from '@/components/ui/skeleton'
import { format } from 'date-fns'
import type { MetaFinanceira } from '@/lib/supabase-types'

const metaSchema = z.object({
  tipo_meta: z.enum(['diaria', 'mensal', 'quinzenal', 'anual']),
  periodo_referencia: z.string().min(4, 'Período inválido'),
  valor_meta: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0, {
    message: 'Valor da meta deve ser um número positivo',
  }),
  descricao: z.string().optional(),
  quinzena: z.string().optional(),
})

type MetaFormData = z.infer<typeof metaSchema>

export default function MetasPage() {
  const [modalAberto, setModalAberto] = useState(false)
  const [editingMeta, setEditingMeta] = useState<MetaFinanceira | null>(null)
  const [loading, setLoading] = useState(true)
  const [metas, setMetas] = useState<MetaFinanceira[]>([])
  const [filtroPeriodo, setFiltroPeriodo] = useState<string>(format(new Date(), 'yyyy-MM'))
  const [realizacoes, setRealizacoes] = useState<Record<string, number>>({})

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm<MetaFormData>({
    resolver: zodResolver(metaSchema),
    defaultValues: {
      tipo_meta: 'mensal',
      periodo_referencia: format(new Date(), 'yyyy-MM'),
      valor_meta: '0',
    },
  })

  useEffect(() => {
    loadMetas()
  }, [filtroPeriodo])

  async function loadMetas() {
    try {
      setLoading(true)
      const data = await getMetasFinanceiras(filtroPeriodo)
      setMetas(data)

      // Calcular realização para cada meta
      const realizacoesMap: Record<string, number> = {}
      for (const meta of data) {
        try {
          const valorRealizado = await calcularRealizacaoMeta(meta)
          realizacoesMap[meta.id] = valorRealizado
        } catch (error) {
          console.error(`Erro ao calcular realização da meta ${meta.id}:`, error)
          realizacoesMap[meta.id] = 0
        }
      }
      setRealizacoes(realizacoesMap)
    } catch (error: any) {
      toast.error('Erro ao carregar metas', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  const onSubmit = async (data: MetaFormData) => {
    try {
      const metaData: any = {
        tipo_meta: data.tipo_meta,
        periodo_referencia: data.periodo_referencia,
        valor_meta: parseFloat(data.valor_meta),
        descricao: data.descricao || undefined,
        ativo: true,
      }
      
      // Adicionar quinzena se tipo for quinzenal
      if (data.tipo_meta === 'quinzenal' && data.quinzena) {
        metaData.quinzena = parseInt(data.quinzena)
      }
      
      if (editingMeta) {
        await updateMetaFinanceira(editingMeta.id, metaData)
        toast.success('Meta atualizada com sucesso!')
        window.dispatchEvent(new CustomEvent('metas-atualizadas'))
      } else {
        await createMetaFinanceira(metaData)
        toast.success('Meta criada com sucesso!')
        window.dispatchEvent(new CustomEvent('metas-atualizadas'))
      }
      
      setModalAberto(false)
      setEditingMeta(null)
      reset()
      loadMetas()
    } catch (error: any) {
      toast.error(editingMeta ? 'Erro ao atualizar meta' : 'Erro ao criar meta', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  const handleEdit = (meta: MetaFinanceira) => {
    setEditingMeta(meta)
    setValue('tipo_meta', meta.tipo_meta)
    setValue('periodo_referencia', meta.periodo_referencia)
    setValue('valor_meta', meta.valor_meta.toString())
    setValue('descricao', meta.descricao || '')
    if (meta.quinzena) {
      setValue('quinzena', meta.quinzena.toString())
    }
    setModalAberto(true)
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteMetaFinanceira(id)
      toast.success('Meta excluída com sucesso!')
      loadMetas()
    } catch (error: any) {
      toast.error('Erro ao excluir meta', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  const handleCloseModal = () => {
    setModalAberto(false)
    setEditingMeta(null)
    reset()
  }

  if (loading) {
    return (
      <div className="flex flex-1 flex-col gap-6 p-6">
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48 w-full" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      {/* Breadcrumbs */}
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Metas' },
        ]}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Metas Financeiras</h1>
          <p className="text-muted-foreground">Acompanhe o progresso das suas metas</p>
        </div>
        <Dialog open={modalAberto} onOpenChange={handleCloseModal}>
          <DialogTrigger asChild>
            <Button onClick={() => { setEditingMeta(null); reset(); }}>
              <Plus className="mr-2 h-4 w-4" />
              Nova Meta
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingMeta ? 'Editar Meta' : 'Criar Nova Meta'}</DialogTitle>
              <DialogDescription>{editingMeta ? 'Atualize os dados da meta' : 'Defina uma meta financeira para acompanhamento'}</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Tipo de Meta *</Label>
                  <Select
                    value={watch('tipo_meta')}
                    onValueChange={(value) => setValue('tipo_meta', value as any)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="diaria">Diária</SelectItem>
                      <SelectItem value="quinzenal">Quinzenal</SelectItem>
                      <SelectItem value="mensal">Mensal</SelectItem>
                      <SelectItem value="anual">Anual</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.tipo_meta && (
                    <p className="text-sm text-destructive">{errors.tipo_meta.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Período Referência *</Label>
                  <Input
                    type="text"
                    placeholder="2025-01 ou 2025-01-01"
                    {...register('periodo_referencia')}
                  />
                  {errors.periodo_referencia && (
                    <p className="text-sm text-destructive">
                      {errors.periodo_referencia.message}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Formato: YYYY-MM para mensal/anual ou YYYY-MM-DD para diária/quinzenal
                  </p>
                </div>
                {watch('tipo_meta') === 'quinzenal' && (
                  <div className="space-y-2">
                    <Label>Quinzena *</Label>
                    <Select
                      value={watch('quinzena') || ''}
                      onValueChange={(value) => setValue('quinzena', value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a quinzena" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1ª Quinzena (1-15)</SelectItem>
                        <SelectItem value="2">2ª Quinzena (16-31)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div className="space-y-2">
                  <Label>Valor da Meta *</Label>
                  <Input
                    type="number"
                    placeholder="0,00"
                    step="0.01"
                    {...register('valor_meta')}
                  />
                  {errors.valor_meta && (
                    <p className="text-sm text-destructive">{errors.valor_meta.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Descrição</Label>
                  <Input
                    placeholder="Descrição da meta (opcional)"
                    {...register('descricao')}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={handleCloseModal} type="button">
                  Cancelar
                </Button>
                <Button type="submit">{editingMeta ? 'Salvar Alterações' : 'Criar Meta'}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Label>Filtrar por período:</Label>
          <Input
            type="text"
            value={filtroPeriodo}
            onChange={(e) => setFiltroPeriodo(e.target.value)}
            placeholder="2025-01"
            className="w-32"
          />
        </div>

        {metas.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <Target className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nenhuma meta encontrada</h3>
                <p className="text-muted-foreground mb-4">
                  Crie sua primeira meta financeira para acompanhar o progresso
                </p>
                <Button onClick={() => setModalAberto(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Nova Meta
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {metas.map((meta) => {
              // Buscar valor realizado calculado
              const valorRealizado = realizacoes[meta.id] || 0
              const percentual = meta.valor_meta > 0 
                ? (valorRealizado / meta.valor_meta) * 100 
                : 0

              return (
                <Card key={meta.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{meta.descricao || 'Meta sem descrição'}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{meta.tipo_meta}</Badge>
                        {meta.quinzena && (
                          <Badge variant="secondary">{meta.quinzena}ª Q</Badge>
                        )}
                      </div>
                    </div>
                    <CardDescription>Período: {meta.periodo_referencia}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-muted-foreground">Meta</span>
                        <span className="text-sm font-medium">
                          {new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          }).format(meta.valor_meta)}
                        </span>
                      </div>
                      <Progress value={Math.min(percentual, 100)} className="h-2" />
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t">
                      <span className="text-sm text-muted-foreground">Realizado</span>
                      <span className="text-lg font-bold">
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        }).format(valorRealizado)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(meta)}
                        className="flex-1"
                      >
                        <Edit className="mr-2 h-4 w-4" />
                        Editar
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="outline" size="sm" className="flex-1 text-destructive">
                            <Trash2 className="mr-2 h-4 w-4" />
                            Excluir
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
                            <AlertDialogDescription>
                              Tem certeza que deseja excluir esta meta? Esta ação não pode ser desfeita.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDelete(meta.id)} className="bg-destructive text-destructive-foreground">
                              Excluir
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

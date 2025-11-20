'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { toast } from 'sonner'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Calculator, Trash2, Save, TrendingUp, TrendingDown, DollarSign, Package, Percent } from 'lucide-react'
import { calcularGastosFixosMensais, createPontoEquilibrio, getPontoEquilibrio, deletePontoEquilibrio } from '@/lib/supabase-queries'
import { Skeleton } from '@/components/ui/skeleton'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import type { PontoEquilibrio } from '@/lib/supabase-types'

const pontoEquilibrioSchema = z.object({
  preco_venda_unitario: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0, {
    message: 'Preço de venda deve ser um número positivo',
  }),
  custo_variavel_unitario: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) >= 0, {
    message: 'Custo variável deve ser um número positivo ou zero',
  }),
  gastos_fixos_mensais: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) >= 0, {
    message: 'Gastos fixos devem ser um número positivo ou zero',
  }),
  descricao: z.string().optional(),
})

type PontoEquilibrioFormData = z.infer<typeof pontoEquilibrioSchema>

export default function PontoEquilibrioPage() {
  const [calculos, setCalculos] = useState<PontoEquilibrio[]>([])
  const [loading, setLoading] = useState(true)
  const [calculando, setCalculando] = useState(false)
  const [gastosFixosAutomatico, setGastosFixosAutomatico] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
    setValue,
  } = useForm<PontoEquilibrioFormData>({
    resolver: zodResolver(pontoEquilibrioSchema),
    defaultValues: {
      preco_venda_unitario: '0',
      custo_variavel_unitario: '0',
      gastos_fixos_mensais: '0',
    },
  })

  const precoVenda = watch('preco_venda_unitario')
  const custoVariavel = watch('custo_variavel_unitario')
  const gastosFixos = watch('gastos_fixos_mensais')

  useEffect(() => {
    loadCalculos()
  }, [])

  useEffect(() => {
    if (gastosFixosAutomatico) {
      loadGastosFixos()
    }
  }, [gastosFixosAutomatico])

  async function loadCalculos() {
    try {
      setLoading(true)
      const data = await getPontoEquilibrio()
      setCalculos(data || [])
    } catch (error: any) {
      toast.error('Erro ao carregar cálculos', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  async function loadGastosFixos() {
    try {
      const periodo = format(new Date(), 'yyyy-MM')
      const gastos = await calcularGastosFixosMensais(periodo)
      setValue('gastos_fixos_mensais', gastos.toString())
      toast.success('Gastos fixos calculados automaticamente', {
        description: `Total: ${new Intl.NumberFormat('pt-BR', {
          style: 'currency',
          currency: 'BRL',
        }).format(gastos)}`,
      })
    } catch (error: any) {
      toast.error('Erro ao calcular gastos fixos', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  const calcular = () => {
    const preco = parseFloat(precoVenda || '0')
    const custo = parseFloat(custoVariavel || '0')
    const fixos = parseFloat(gastosFixos || '0')

    if (preco <= 0) {
      toast.error('Preço de venda deve ser maior que zero')
      return
    }

    if (custo >= preco) {
      toast.error('Custo variável deve ser menor que o preço de venda')
      return
    }

    const margemContribuicao = preco - custo
    const percentualMargem = (margemContribuicao / preco) * 100
    const peReceita = percentualMargem > 0 ? fixos / (percentualMargem / 100) : 0
    const peUnidades = margemContribuicao > 0 ? fixos / margemContribuicao : 0

    return {
      margemContribuicao,
      percentualMargem,
      peReceita,
      peUnidades,
    }
  }

  const resultado = calcular()

  const onSubmit = async (data: PontoEquilibrioFormData) => {
    try {
      setCalculando(true)
      await createPontoEquilibrio({
        preco_venda_unitario: parseFloat(data.preco_venda_unitario),
        custo_variavel_unitario: parseFloat(data.custo_variavel_unitario),
        gastos_fixos_mensais: parseFloat(data.gastos_fixos_mensais),
        descricao: data.descricao || undefined,
      })
      toast.success('Cálculo salvo com sucesso!')
      reset()
      setGastosFixosAutomatico(false)
      loadCalculos()
    } catch (error: any) {
      toast.error('Erro ao salvar cálculo', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setCalculando(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deletePontoEquilibrio(id)
      toast.success('Cálculo excluído com sucesso!')
      loadCalculos()
    } catch (error: any) {
      toast.error('Erro ao excluir cálculo', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Breadcrumbs */}
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Ponto de Equilíbrio' },
        ]}
      />

      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Ponto de Equilíbrio</h1>
        <p className="text-muted-foreground">
          Calcule o faturamento mínimo necessário para cobrir todos os custos
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Formulário de Cálculo */}
        <Card>
          <CardHeader>
            <CardTitle>Calcular Ponto de Equilíbrio</CardTitle>
            <CardDescription>
              Preencha os dados para calcular o ponto de equilíbrio
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="preco_venda">Preço de Venda Unitário *</Label>
                <Input
                  id="preco_venda"
                  type="number"
                  step="0.01"
                  placeholder="50.00"
                  {...register('preco_venda_unitario')}
                />
                {errors.preco_venda_unitario && (
                  <p className="text-sm text-destructive">{errors.preco_venda_unitario.message}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Preço pelo qual você vende uma unidade do produto/serviço
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="custo_variavel">Custo Variável Unitário *</Label>
                <Input
                  id="custo_variavel"
                  type="number"
                  step="0.01"
                  placeholder="27.75"
                  {...register('custo_variavel_unitario')}
                />
                {errors.custo_variavel_unitario && (
                  <p className="text-sm text-destructive">{errors.custo_variavel_unitario.message}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Custo variável por unidade (materiais, comissões, etc.)
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="gastos_fixos">Gastos Fixos Mensais *</Label>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setGastosFixosAutomatico(true)
                        loadGastosFixos()
                      }}
                    >
                      <Calculator className="mr-2 h-4 w-4" />
                      Calcular Automaticamente
                    </Button>
                  </div>
                </div>
                <Input
                  id="gastos_fixos"
                  type="number"
                  step="0.01"
                  placeholder="10000.00"
                  {...register('gastos_fixos_mensais')}
                />
                {errors.gastos_fixos_mensais && (
                  <p className="text-sm text-destructive">{errors.gastos_fixos_mensais.message}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  {gastosFixosAutomatico ? (
                    <span className="block mt-1 text-green-600 font-medium">
                      ✓ Calculado automaticamente com base nos dados financeiros do período atual (custos fixos + despesas fixas)
                    </span>
                  ) : (
                    <>
                      Total de custos e despesas fixas do mês (aluguel, salários, etc.)
                      <br />
                      <span className="text-blue-600">
                        💡 Dica: Use o botão "Calcular Automaticamente" para buscar os dados reais da empresa
                      </span>
                    </>
                  )}
                </p>
              </div>

              {gastosFixosAutomatico && (
                <div className="p-3 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900 rounded-lg">
                  <p className="text-sm text-green-700 dark:text-green-300">
                    ✓ Os gastos fixos estão sendo calculados automaticamente com base nos dados financeiros reais da empresa.
                    Você pode editar manualmente se necessário.
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="descricao">Descrição (opcional)</Label>
                <Textarea
                  id="descricao"
                  placeholder="Ex: Cálculo para produto XYZ"
                  {...register('descricao')}
                />
              </div>

              <Button type="submit" className="w-full" disabled={calculando}>
                {calculando ? (
                  <>
                    <Calculator className="mr-2 h-4 w-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Salvar Cálculo
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Resultado do Cálculo */}
        <Card>
          <CardHeader>
            <CardTitle>Resultado do Cálculo</CardTitle>
            <CardDescription>
              Valores calculados automaticamente
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {resultado && (
              <>
                {/* Passo 1: Margem de Contribuição */}
                <div className="space-y-3 p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-900">
                  <h3 className="font-semibold flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    Passo 1: Margem de Contribuição
                  </h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Margem de Contribuição Unitária:</span>
                      <span className="font-medium">
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        }).format(resultado.margemContribuicao)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">% Margem de Contribuição:</span>
                      <span className="font-medium">
                        {resultado.percentualMargem.toFixed(2)}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Passo 2: Gastos Fixos */}
                <div className="space-y-3 p-4 bg-purple-50 dark:bg-purple-950/20 rounded-lg border border-purple-200 dark:border-purple-900">
                  <h3 className="font-semibold flex items-center gap-2">
                    <DollarSign className="h-4 w-4" />
                    Passo 2: Gastos Fixos Mensais
                  </h3>
                  <div className="text-2xl font-bold">
                    {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    }).format(parseFloat(gastosFixos || '0'))}
                  </div>
                </div>

                {/* Passo 3: Ponto de Equilíbrio */}
                <div className="space-y-3 p-4 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-900">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Calculator className="h-4 w-4" />
                    Passo 3: Ponto de Equilíbrio
                  </h3>
                  <div className="space-y-3">
                    <div className="p-3 bg-white dark:bg-gray-900 rounded border">
                      <div className="text-xs text-muted-foreground mb-1">Ponto de Equilíbrio em R$</div>
                      <div className="text-xl font-bold text-green-600">
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                          minimumFractionDigits: 0
                        }).format(resultado.peReceita)}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Faturamento mínimo necessário para cobrir todos os custos
                      </p>
                    </div>
                    <div className="p-3 bg-white dark:bg-gray-900 rounded border">
                      <div className="text-xs text-muted-foreground mb-1">Ponto de Equilíbrio em Unidades</div>
                      <div className="text-xl font-bold text-blue-600">
                        {resultado.peUnidades.toFixed(2)} unidades
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Quantidade mínima de unidades a vender
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}

            {(!resultado || resultado.peReceita === 0) && (
              <div className="p-8 text-center text-muted-foreground">
                <Calculator className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Preencha os dados ao lado para ver o cálculo</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Histórico de Cálculos */}
      {calculos.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Histórico de Cálculos</CardTitle>
            <CardDescription>
              Últimos cálculos de ponto de equilíbrio salvos
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Descrição</TableHead>
                    <TableHead>Preço Unitário</TableHead>
                    <TableHead>Custo Variável</TableHead>
                    <TableHead>Gastos Fixos</TableHead>
                    <TableHead>% Margem</TableHead>
                    <TableHead>PE em R$</TableHead>
                    <TableHead>PE em Unidades</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {calculos.map((calc) => (
                    <TableRow key={calc.id}>
                      <TableCell className="text-sm">
                        {format(new Date(calc.data_criacao), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                      </TableCell>
                      <TableCell>{calc.descricao || '-'}</TableCell>
                      <TableCell>
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        }).format(calc.preco_venda_unitario)}
                      </TableCell>
                      <TableCell>
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        }).format(calc.custo_variavel_unitario)}
                      </TableCell>
                      <TableCell>
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        }).format(calc.gastos_fixos_mensais)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {calc.percentual_margem_contribuicao.toFixed(1)}%
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium text-green-600">
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                          minimumFractionDigits: 0
                        }).format(calc.ponto_equilibrio_receita)}
                      </TableCell>
                      <TableCell className="font-medium">
                        {calc.ponto_equilibrio_unidades.toFixed(2)} unid.
                      </TableCell>
                      <TableCell>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
                              <AlertDialogDescription>
                                Tem certeza que deseja excluir este cálculo? Esta ação não pode ser desfeita.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDelete(calc.id)} className="bg-destructive text-destructive-foreground">
                                Excluir
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}


'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { IconCalculator, IconCheck, IconEdit, IconLoader2, IconX, IconPlus } from '@tabler/icons-react'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { useCotacoes } from '@/hooks/use-cotacoes'
import { usePrecificacoes } from '@/hooks/use-precificacoes'
import { usePropostasComerciais } from '@/hooks/use-propostas'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { toast } from 'sonner'
import { Skeleton } from '@/components/ui/skeleton'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'

interface ItemPrecificacao {
  id: string
  nome: string
  quantidade: number
  valorUnitario: number
  valorTotal: number
  taxaVendedor: number
  imposto: number
  lucro: number
  precoFinal: number
}

const precificacaoSchema = z.object({
  taxa_vendedor: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) >= 0, {
    message: 'Taxa vendedor deve ser um número válido',
  }),
  taxa_imposto: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) >= 0, {
    message: 'Taxa imposto deve ser um número válido',
  }),
  margem_lucro: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) >= 0, {
    message: 'Margem de lucro deve ser um número válido',
  }),
})

type PrecificacaoFormData = z.infer<typeof precificacaoSchema>

export default function PrecificacaoPage() {
  const [cotacaoSelecionada, setCotacaoSelecionada] = useState<string>('')
  const [precificacaoSelecionada, setPrecificacaoSelecionada] = useState<string | null>(null)
  const [itens, setItens] = useState<ItemPrecificacao[]>([])
  const [openDialog, setOpenDialog] = useState(false)

  const { cotacoes, loading: loadingCotacoes } = useCotacoes(undefined, 'aprovada')
  const { precificacoes, loading: loadingPrecificacoes, create, update, refetch: refetchPrecificacoes } = usePrecificacoes()
  const { create: createProposta, refetch: refetchPropostas } = usePropostasComerciais()

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm<PrecificacaoFormData>({
    resolver: zodResolver(precificacaoSchema),
    defaultValues: {
      taxa_vendedor: '5.00',
      taxa_imposto: '15.00',
      margem_lucro: '30.00',
    },
  })

  // Carregar itens quando uma cotação for selecionada
  useEffect(() => {
    if (cotacaoSelecionada) {
      const cotacao = cotacoes.find((c: any) => c.id === cotacaoSelecionada)
      if (cotacao) {
        // Converter itens da cotação para o formato de precificação
        const itensCotacao = Array.isArray(cotacao.itens) && cotacao.itens.length > 0
          ? cotacao.itens
          : []

        if (itensCotacao.length > 0) {
          const itensFormatados: ItemPrecificacao[] = itensCotacao.map((item: any, index: number) => ({
            id: item.id || `item-${index}`,
            nome: item.nome || item.nome_produto || `Item ${index + 1}`,
            quantidade: parseFloat(item.quantidade?.toString() || '1'),
            valorUnitario: parseFloat(item.valor_unitario?.toString() || item.valorUnitario?.toString() || '0'),
            valorTotal: parseFloat(item.valor_total?.toString() || item.valorTotal?.toString() || '0'),
            taxaVendedor: parseFloat(watch('taxa_vendedor')) || 5,
            imposto: parseFloat(watch('taxa_imposto')) || 15,
            lucro: parseFloat(watch('margem_lucro')) || 30,
            precoFinal: 0,
          }))
          setItens(itensFormatados)
          calcularTodosPrecos(itensFormatados)
        } else {
          // Se não houver itens estruturados, criar um item genérico
          setItens([{
            id: 'item-1',
            nome: 'Total da Cotação',
            quantidade: 1,
            valorUnitario: parseFloat(cotacao.valor_total?.toString() || '0'),
            valorTotal: parseFloat(cotacao.valor_total?.toString() || '0'),
            taxaVendedor: parseFloat(watch('taxa_vendedor')) || 5,
            imposto: parseFloat(watch('taxa_imposto')) || 15,
            lucro: parseFloat(watch('margem_lucro')) || 30,
            precoFinal: 0,
          }])
          calcularTodosPrecos([{
            id: 'item-1',
            nome: 'Total da Cotação',
            quantidade: 1,
            valorUnitario: parseFloat(cotacao.valor_total?.toString() || '0'),
            valorTotal: parseFloat(cotacao.valor_total?.toString() || '0'),
            taxaVendedor: parseFloat(watch('taxa_vendedor')) || 5,
            imposto: parseFloat(watch('taxa_imposto')) || 15,
            lucro: parseFloat(watch('margem_lucro')) || 30,
    precoFinal: 0,
          }])
        }
      }
    }
  }, [cotacaoSelecionada, cotacoes, watch('taxa_vendedor'), watch('taxa_imposto'), watch('margem_lucro')])

  const calcularPrecoFinal = (valorTotal: number, taxaVendedor: number, imposto: number, lucro: number) => {
    // Fórmula: Preço de Venda = Custo Produto * Quantidade / (1 - (%Vendedor + %Impostos + %Lucro))
    const custoTotal = valorTotal
    const percentualTotal = (taxaVendedor + imposto + lucro) / 100
    
    // Validar que o percentual total não seja >= 100%
    if (percentualTotal >= 1) {
      console.warn('Percentual total de margem >= 100%, ajustando para 99%')
      return custoTotal / (1 - 0.99)
    }
    
    // Preço de Venda = Custo / (1 - %Total)
    return custoTotal / (1 - percentualTotal)
  }

  const calcularTodosPrecos = (itensParaCalcular?: ItemPrecificacao[]) => {
    const itensAtuais = itensParaCalcular || itens
    const taxaVendedor = parseFloat(watch('taxa_vendedor')) || 5
    const imposto = parseFloat(watch('taxa_imposto')) || 15
    const lucro = parseFloat(watch('margem_lucro')) || 30

    const itensCalculados = itensAtuais.map(item => ({
      ...item,
      taxaVendedor,
      imposto,
      lucro,
      precoFinal: calcularPrecoFinal(item.valorTotal, taxaVendedor, imposto, lucro),
    }))
    setItens(itensCalculados)
  }

  const atualizarItem = (id: string, campo: 'taxaVendedor' | 'imposto' | 'lucro', valor: number) => {
    const itensAtualizados = itens.map(item => {
      if (item.id === id) {
        const novoItem = { ...item, [campo]: valor }
        novoItem.precoFinal = calcularPrecoFinal(
          novoItem.valorTotal,
          novoItem.taxaVendedor,
          novoItem.imposto,
          novoItem.lucro
        )
        return novoItem
      }
      return item
    })
    setItens(itensAtualizados)
  }

  const onSubmitPrecificacao = async (data: PrecificacaoFormData) => {
    try {
      if (!cotacaoSelecionada) {
        toast.error('Selecione uma cotação primeiro')
        return
      }

      if (itens.length === 0) {
        toast.error('Não há itens para precificar')
        return
      }

      const valorCustoTotal = itens.reduce((acc, item) => acc + item.valorTotal, 0)
      const valorVendaTotal = itens.reduce((acc, item) => acc + item.precoFinal, 0)
      const margemContribuicao = valorVendaTotal - valorCustoTotal

      const precificacaoData = {
        cotacao_id: cotacaoSelecionada,
        itens: itens.map(item => ({
          nome: item.nome,
          quantidade: item.quantidade,
          valor_unitario: item.valorUnitario,
          valor_total: item.valorTotal,
          taxa_vendedor: item.taxaVendedor,
          imposto: item.imposto,
          lucro: item.lucro,
          preco_final: item.precoFinal,
        })),
        taxa_vendedor: parseFloat(data.taxa_vendedor),
        taxa_imposto: parseFloat(data.taxa_imposto),
        margem_lucro: parseFloat(data.margem_lucro),
        valor_custo_total: valorCustoTotal,
        valor_venda_total: valorVendaTotal,
        margem_contribuicao: margemContribuicao,
      }

      if (precificacaoSelecionada) {
        await update(precificacaoSelecionada, precificacaoData)
        toast.success('Precificação atualizada com sucesso!')
      } else {
        await create(precificacaoData)
        toast.success('Precificação criada com sucesso!')
        refetchPrecificacoes()
      }

      setOpenDialog(false)
    } catch (error: any) {
      toast.error('Erro ao salvar precificação', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  const handleGerarProposta = async () => {
    try {
      const precificacaoAtual = precificacoes.find((p: any) => p.cotacao_id === cotacaoSelecionada)
      if (!precificacaoAtual) {
        toast.error('Precifique a cotação antes de gerar a proposta')
        return
      }

      // Buscar contato da solicitação/cotação
      const cotacao = cotacoes.find((c: any) => c.id === cotacaoSelecionada)
      const solicitacao = cotacao?.solicitacao
      const contatoId = solicitacao?.contato_id

      // Gerar número de proposta sequencial
      const anoAtual = new Date().getFullYear()
      const propostasMes = precificacoes.length + 1
      const numeroProposta = `PROP-${anoAtual}-${propostasMes.toString().padStart(3, '0')}`

      const propostaData = {
        precificacao_id: precificacaoAtual.id,
        contato_id: contatoId || undefined,
        numero_proposta: numeroProposta,
        titulo: `Proposta ${numeroProposta} - ${cotacao?.fornecedor?.nome_razao_social || 'Cliente'}`,
        descricao: `Proposta comercial baseada na precificação da cotação ${cotacao?.id?.substring(0, 8)}`,
        itens: precificacaoAtual.itens || [],
        valor_total: precificacaoAtual.valor_venda_total || 0,
        validade_dias: 15,
        status: 'rascunho' as const,
      }

      await createProposta(propostaData)
      toast.success('Proposta criada com sucesso!')
      refetchPropostas()
    } catch (error: any) {
      toast.error('Erro ao gerar proposta', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  const valorTotalCusto = itens.reduce((acc, item) => acc + item.valorTotal, 0)
  const valorTotalVenda = itens.reduce((acc, item) => acc + item.precoFinal, 0)
  const margemTotal = valorTotalCusto > 0 ? ((valorTotalVenda - valorTotalCusto) / valorTotalCusto * 100) : 0

  const cotacao = cotacoes.find((c: any) => c.id === cotacaoSelecionada)
  const precificacaoExistente = precificacoes.find((p: any) => p.cotacao_id === cotacaoSelecionada)

  if (loadingCotacoes || loadingPrecificacoes) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-64" />
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumbs */}
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Comercial', href: '/dashboard/comercial' },
          { label: 'Precificação' },
        ]}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Precificação</h1>
          <p className="text-muted-foreground mt-2">
            Fase 3: Aplicação de margens e cálculo de preços finais
          </p>
        </div>
        <div className="flex gap-2">
          <Dialog open={openDialog} onOpenChange={setOpenDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" disabled={!cotacaoSelecionada || itens.length === 0}>
                <IconEdit className="mr-2 h-4 w-4" />
                {precificacaoExistente ? 'Atualizar' : 'Salvar'} Precificação
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Configurações de Precificação</DialogTitle>
                <DialogDescription>
                  Defina as taxas padrão que serão aplicadas aos itens
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit(onSubmitPrecificacao)}>
                <div className="space-y-4 py-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="taxa_vendedor">Taxa Vendedor (%)</Label>
                      <Input
                        id="taxa_vendedor"
                        type="number"
                        step="0.01"
                        {...register('taxa_vendedor')}
                        onChange={(e) => {
                          setValue('taxa_vendedor', e.target.value)
                          calcularTodosPrecos()
                        }}
                      />
                      {errors.taxa_vendedor && (
                        <p className="text-sm text-destructive">{errors.taxa_vendedor.message}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="taxa_imposto">Taxa Imposto (%)</Label>
                      <Input
                        id="taxa_imposto"
                        type="number"
                        step="0.01"
                        {...register('taxa_imposto')}
                        onChange={(e) => {
                          setValue('taxa_imposto', e.target.value)
                          calcularTodosPrecos()
                        }}
                      />
                      {errors.taxa_imposto && (
                        <p className="text-sm text-destructive">{errors.taxa_imposto.message}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="margem_lucro">Margem Lucro (%)</Label>
                      <Input
                        id="margem_lucro"
                        type="number"
                        step="0.01"
                        {...register('margem_lucro')}
                        onChange={(e) => {
                          setValue('margem_lucro', e.target.value)
                          calcularTodosPrecos()
                        }}
                      />
                      {errors.margem_lucro && (
                        <p className="text-sm text-destructive">{errors.margem_lucro.message}</p>
                      )}
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setOpenDialog(false)} type="button">
                    Cancelar
                  </Button>
                  <Button type="submit">
                    {precificacaoExistente ? 'Atualizar' : 'Salvar'} Precificação
          </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
          <Button
            onClick={handleGerarProposta}
            disabled={!precificacaoExistente || !cotacaoSelecionada}
          >
            <IconCheck className="mr-2 h-4 w-4" />
            Gerar Proposta
          </Button>
        </div>
      </div>

      {/* Seleção de Cotação */}
      <Card>
        <CardHeader>
          <CardTitle>Selecionar Cotação</CardTitle>
          <CardDescription>
            Escolha uma cotação aprovada para precificar
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <Select value={cotacaoSelecionada} onValueChange={setCotacaoSelecionada}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Selecione uma cotação" />
              </SelectTrigger>
              <SelectContent>
                {cotacoes.length === 0 ? (
                  <div className="px-2 py-1.5 text-sm text-muted-foreground">
                    Nenhuma cotação aprovada disponível
                  </div>
                ) : (
                  cotacoes.map((cotacao: any) => (
                    <SelectItem key={cotacao.id} value={cotacao.id}>
                      {cotacao.fornecedor?.nome_razao_social || 'Fornecedor'} -{' '}
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(parseFloat(cotacao.valor_total?.toString() || '0'))}
                      {' '}
                      {cotacao.solicitacao?.empresa_nome && `- ${cotacao.solicitacao.empresa_nome}`}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            {precificacaoExistente && (
              <Badge variant="default" className="flex items-center gap-2">
                Precificação existente
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {cotacaoSelecionada && itens.length > 0 && (
        <>
      {/* Resumo Financeiro */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Custo Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL'
              }).format(valorTotalCusto)}
            </div>
            <p className="text-xs text-muted-foreground">
              Valor da cotação do fornecedor
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Preço de Venda</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL'
              }).format(valorTotalVenda)}
            </div>
            <p className="text-xs text-muted-foreground">
              Com margens aplicadas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Margem Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {margemTotal.toFixed(2)}%
            </div>
            <p className="text-xs text-muted-foreground">
              Lucro sobre o custo
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabela de Precificação */}
      <Card>
        <CardHeader>
          <CardTitle>Itens da Cotação</CardTitle>
          <CardDescription>
            Ajuste os percentuais de taxa, imposto e lucro para cada item
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produto</TableHead>
                  <TableHead className="text-center">Qtd</TableHead>
                  <TableHead className="text-right">Custo Unit.</TableHead>
                  <TableHead className="text-right">Custo Total</TableHead>
                  <TableHead className="text-center">Taxa (%)</TableHead>
                  <TableHead className="text-center">Imposto (%)</TableHead>
                  <TableHead className="text-center">Lucro (%)</TableHead>
                  <TableHead className="text-right">Preço Final</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {itens.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.nome}</TableCell>
                    <TableCell className="text-center">{item.quantidade}</TableCell>
                    <TableCell className="text-right">
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL'
                      }).format(item.valorUnitario)}
                    </TableCell>
                    <TableCell className="text-right">
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL'
                      }).format(item.valorTotal)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Input
                        type="number"
                        value={item.taxaVendedor}
                            onChange={(e) => atualizarItem(item.id, 'taxaVendedor', parseFloat(e.target.value) || 0)}
                        className="w-20 text-center"
                        step="0.1"
                      />
                    </TableCell>
                    <TableCell className="text-center">
                      <Input
                        type="number"
                        value={item.imposto}
                            onChange={(e) => atualizarItem(item.id, 'imposto', parseFloat(e.target.value) || 0)}
                        className="w-20 text-center"
                        step="0.1"
                      />
                    </TableCell>
                    <TableCell className="text-center">
                      <Input
                        type="number"
                        value={item.lucro}
                            onChange={(e) => atualizarItem(item.id, 'lucro', parseFloat(e.target.value) || 0)}
                        className="w-20 text-center"
                        step="0.1"
                      />
                    </TableCell>
                    <TableCell className="text-right font-bold text-green-600">
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL'
                      }).format(item.precoFinal)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="mt-4 p-4 bg-muted rounded-lg">
            <div className="text-sm text-muted-foreground mb-2">
              <strong>Fórmula de Cálculo:</strong>
            </div>
            <code className="text-xs">
                  Preço de Venda = (Custo Produto × Quantidade) / (1 - ((%Vendedor + %Impostos + %Lucro) / 100))
            </code>
                <p className="text-xs text-muted-foreground mt-2">
                  Exemplo: Custo = R$ 100, %Total = 50% → Preço = 100 / (1 - 0,50) = R$ 200
                </p>
            </div>

              {/* Botão de Salvar Fixo */}
              <div className="mt-4 flex justify-end gap-2 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => setOpenDialog(true)}
                  disabled={!cotacaoSelecionada || itens.length === 0}
                >
                  <IconEdit className="mr-2 h-4 w-4" />
                  Configurar Taxas
                </Button>
              <Button
                variant="outline"
                onClick={() => {
                  // Apenas simular sem salvar
                  toast.info('Simulação realizada. Use o botão "Salvar" para persistir os dados.')
                }}
                disabled={!cotacaoSelecionada || itens.length === 0}
              >
                <IconCalculator className="mr-2 h-4 w-4" />
                Simular (Não Salvar)
              </Button>
                <Button
                  onClick={handleSubmit(onSubmitPrecificacao)}
                  disabled={!cotacaoSelecionada || itens.length === 0}
                >
                  <IconCheck className="mr-2 h-4 w-4" />
                  {precificacaoExistente ? 'Atualizar' : 'Salvar'} Precificação
                </Button>
          </div>
        </CardContent>
      </Card>
        </>
      )}

      {cotacaoSelecionada && itens.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">
              Carregando itens da cotação...
            </p>
          </CardContent>
        </Card>
      )}

      {!cotacaoSelecionada && (
        <Card>
          <CardContent className="py-12 text-center">
            <IconCalculator className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Selecione uma cotação</h3>
            <p className="text-muted-foreground">
              Escolha uma cotação aprovada para começar a precificação
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

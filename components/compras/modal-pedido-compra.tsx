"use client"

import * as React from "react"
import { useState, useEffect } from "react"
import { IconLoader2, IconCalendar, IconPlus, IconTrash, IconX } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { useEmpresas } from "@/hooks/use-empresas"
import { useCentrosCusto } from "@/hooks/use-centros-custo"
import { createPedidoCompra, updatePedidoCompra, getPedidoCompraById } from "@/lib/supabase-queries"
import { BuscaProdutos } from "@/components/compras/busca-produtos"
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "sonner"
import type { PedidoCompra, PedidoCompraItem, PeriodicidadeParcela, StatusPedidoCompra } from "@/lib/supabase-types"
import { Card, CardContent } from "@/components/ui/card"

interface ModalPedidoCompraProps {
  pedido?: PedidoCompra | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

interface ItemPedido {
  produto_id?: string
  nome_produto: string
  quantidade: number
  valor_unitario: number
  valor_total: number
  descricao?: string
}

const pedidoSchema = z.object({
  numero_pedido: z.string().min(1, 'Número do pedido é obrigatório'),
  fornecedor_id: z.string().optional().or(z.literal('')),
  centro_custo_id: z.string().optional().or(z.literal('')),
  tipo_pedido: z.enum(['produto', 'servico']).default('produto'),
  descricao: z.string().min(1, 'Descrição é obrigatória'),
  data_pedido: z.date({
    required_error: 'Data do pedido é obrigatória',
  }),
  data_vencimento: z.date().optional().nullable(),
  prazo_entrega: z.string().optional(),
  status: z.enum(['pendente', 'aprovado', 'recebido', 'cancelado', 'parcial']).default('pendente'),
  observacoes: z.string().optional(),
  parcelado: z.boolean().default(false),
  numero_parcelas: z.string().refine((val) => !isNaN(parseInt(val)) && parseInt(val) > 0, {
    message: 'Número de parcelas deve ser maior que zero',
  }).optional(),
  periodicidade: z.enum(['diaria', 'semanal', 'quinzenal', 'mensal', 'bimestral', 'trimestral', 'semestral', 'anual']).optional(),
  dia_vencimento: z.string().refine((val) => !isNaN(parseInt(val)) && parseInt(val) >= 1 && parseInt(val) <= 31, {
    message: 'Dia de vencimento deve ser entre 1 e 31',
  }).optional(),
}).refine((data) => {
  if (data.parcelado) {
    return data.numero_parcelas && data.periodicidade
  }
  return true
}, {
  message: 'Número de parcelas e periodicidade são obrigatórios quando o pedido é parcelado',
  path: ['numero_parcelas'],
})

type PedidoFormData = z.infer<typeof pedidoSchema>

export function ModalPedidoCompra({ pedido, open, onOpenChange, onSuccess }: ModalPedidoCompraProps) {
  const [loading, setLoading] = useState(false)
  const [itens, setItens] = useState<ItemPedido[]>([])
  const [produtoSelecionado, setProdutoSelecionado] = useState<any>(null)
  const [quantidade, setQuantidade] = useState('')
  const [valorUnitario, setValorUnitario] = useState('')
  
  const { empresas } = useEmpresas()
  const { centrosCusto } = useCentrosCusto()

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<PedidoFormData>({
    resolver: zodResolver(pedidoSchema),
    defaultValues: {
      tipo_pedido: 'produto',
      status: 'pendente',
      parcelado: false,
    },
  })

  const dataPedido = watch('data_pedido')
  const dataVencimento = watch('data_vencimento')
  const parcelado = watch('parcelado')
  const numeroParcelas = watch('numero_parcelas')
  const valorTotal = itens.reduce((sum, item) => sum + item.valor_total, 0)

  useEffect(() => {
    if (open) {
      if (pedido) {
        loadPedidoData()
      } else {
        reset()
        setItens([])
        // Gerar número de pedido automático
        const anoAtual = new Date().getFullYear()
        const numeroSequencial = Math.floor(Math.random() * 1000) + 1
        setValue('numero_pedido', `PED-${anoAtual}-${numeroSequencial.toString().padStart(3, '0')}`)
        setValue('data_pedido', new Date())
      }
    }
  }, [open, pedido, setValue, reset])

  async function loadPedidoData() {
    if (!pedido) return
    
    try {
      const pedidoCompleto = await getPedidoCompraById(pedido.id)
      
      setValue('numero_pedido', pedidoCompleto.numero_pedido)
      setValue('fornecedor_id', pedidoCompleto.fornecedor_id || '')
      setValue('centro_custo_id', pedidoCompleto.centro_custo_id || '')
      setValue('tipo_pedido', pedidoCompleto.tipo_pedido)
      setValue('descricao', pedidoCompleto.descricao)
      setValue('data_pedido', new Date(pedidoCompleto.data_pedido))
      setValue('data_vencimento', pedidoCompleto.data_vencimento ? new Date(pedidoCompleto.data_vencimento) : null)
      setValue('prazo_entrega', pedidoCompleto.prazo_entrega || '')
      setValue('status', pedidoCompleto.status)
      setValue('observacoes', pedidoCompleto.observacoes || '')
      setValue('parcelado', pedidoCompleto.parcelado || false)
      setValue('numero_parcelas', pedidoCompleto.numero_parcelas?.toString() || '1')
      setValue('periodicidade', pedidoCompleto.periodicidade || 'mensal')
      setValue('dia_vencimento', pedidoCompleto.dia_vencimento?.toString() || '10')
      
      if (pedidoCompleto.itens) {
        setItens(pedidoCompleto.itens.map((item: any) => ({
          produto_id: item.produto_id,
          nome_produto: item.nome_produto,
          quantidade: parseFloat(item.quantidade.toString()),
          valor_unitario: parseFloat(item.valor_unitario.toString()),
          valor_total: parseFloat(item.valor_total.toString()),
          descricao: item.descricao,
        })))
      }
    } catch (error: any) {
      toast.error('Erro ao carregar pedido', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  function handleAdicionarItem() {
    if (!produtoSelecionado && !quantidade && !valorUnitario) {
      toast.error('Preencha os dados do item')
      return
    }

    const qtd = parseFloat(quantidade) || 0
    const valor = parseFloat(valorUnitario) || 0

    if (qtd <= 0 || valor < 0) {
      toast.error('Quantidade e valor devem ser positivos')
      return
    }

    const novoItem: ItemPedido = {
      produto_id: produtoSelecionado?.id,
      nome_produto: produtoSelecionado?.nome || quantidade,
      quantidade: qtd,
      valor_unitario: valor,
      valor_total: qtd * valor,
    }

    setItens([...itens, novoItem])
    setProdutoSelecionado(null)
    setQuantidade('')
    setValorUnitario('')
  }

  function handleRemoverItem(index: number) {
    setItens(itens.filter((_, i) => i !== index))
  }

  const onSubmit = async (data: PedidoFormData) => {
    if (itens.length === 0) {
      toast.error('Adicione pelo menos um item ao pedido')
      return
    }

    setLoading(true)
    try {
      const pedidoData: any = {
        numero_pedido: data.numero_pedido,
        fornecedor_id: data.fornecedor_id || undefined,
        centro_custo_id: data.centro_custo_id || undefined,
        tipo_pedido: data.tipo_pedido,
        descricao: data.descricao,
        valor_total: valorTotal,
        data_pedido: format(data.data_pedido, 'yyyy-MM-dd'),
        data_vencimento: data.data_vencimento ? format(data.data_vencimento, 'yyyy-MM-dd') : undefined,
        prazo_entrega: data.prazo_entrega || undefined,
        status: data.status,
        observacoes: data.observacoes || undefined,
        parcelado: data.parcelado || false,
        numero_parcelas: data.parcelado && data.numero_parcelas ? parseInt(data.numero_parcelas) : undefined,
        periodicidade: data.parcelado && data.periodicidade ? data.periodicidade : undefined,
        dia_vencimento: data.parcelado && data.dia_vencimento ? parseInt(data.dia_vencimento) : undefined,
      }

      const itensData = itens.map((item) => ({
        produto_id: item.produto_id,
        nome_produto: item.nome_produto,
        quantidade: item.quantidade,
        valor_unitario: item.valor_unitario,
        valor_total: item.valor_total,
        descricao: item.descricao,
      }))

      if (pedido) {
        await updatePedidoCompra(pedido.id, pedidoData)
        toast.success('Pedido atualizado com sucesso!')
      } else {
        await createPedidoCompra(pedidoData, itensData)
        toast.success('Pedido criado com sucesso!')
        if (data.parcelado) {
          toast.info(`${data.numero_parcelas} parcela(s) gerada(s) automaticamente!`)
        }
      }

      reset()
      setItens([])
      onOpenChange(false)
      
      if (onSuccess) {
        onSuccess()
      }
    } catch (error: any) {
      toast.error(pedido ? 'Erro ao atualizar pedido' : 'Erro ao criar pedido', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  const titulo = pedido ? 'Editar Pedido de Compra' : 'Novo Pedido de Compra'
  const descricao = pedido ? 'Atualize os dados do pedido' : 'Preencha os dados para criar um novo pedido de compra'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{descricao}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-4 py-4">
            {/* Informações Básicas */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold">Informações Básicas</h3>
              
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Número do Pedido *</Label>
                  <Input
                    placeholder="PED-2025-001"
                    {...register('numero_pedido')}
                  />
                  {errors.numero_pedido && (
                    <p className="text-sm text-destructive">{errors.numero_pedido.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Status *</Label>
                  <Select
                    value={watch('status')}
                    onValueChange={(value) => setValue('status', value as StatusPedidoCompra)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pendente">Pendente</SelectItem>
                      <SelectItem value="aprovado">Aprovado</SelectItem>
                      <SelectItem value="recebido">Recebido</SelectItem>
                      <SelectItem value="parcial">Parcial</SelectItem>
                      <SelectItem value="cancelado">Cancelado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Fornecedor</Label>
                  <Select
                    value={watch('fornecedor_id') || undefined}
                    onValueChange={(value) => setValue('fornecedor_id', value || undefined)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o fornecedor" />
                    </SelectTrigger>
                    <SelectContent>
                      {empresas
                        .filter((e) => e.tipo_entidade === 'fornecedor')
                        .map((empresa) => (
                          <SelectItem key={empresa.id} value={empresa.id}>
                            {empresa.nome_razao_social}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Centro de Custo</Label>
                  <Select
                    value={watch('centro_custo_id') || undefined}
                    onValueChange={(value) => setValue('centro_custo_id', value || undefined)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione (opcional)" />
                    </SelectTrigger>
                    <SelectContent>
                      {centrosCusto.map((cc: any) => (
                        <SelectItem key={cc.id} value={cc.id}>
                          {cc.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Descrição *</Label>
                <Textarea
                  placeholder="Descrição do pedido de compra..."
                  className="min-h-[80px]"
                  {...register('descricao')}
                />
                {errors.descricao && (
                  <p className="text-sm text-destructive">{errors.descricao.message}</p>
                )}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Data do Pedido *</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                        type="button"
                      >
                        <IconCalendar className="mr-2 h-4 w-4" />
                        {dataPedido ? format(dataPedido, "dd/MM/yyyy", { locale: ptBR }) : "Selecione"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={dataPedido}
                        onSelect={(date) => {
                          if (date) {
                            setValue('data_pedido', date, { shouldValidate: true })
                          }
                        }}
                        initialFocus
                        locale={ptBR}
                      />
                    </PopoverContent>
                  </Popover>
                  {errors.data_pedido && (
                    <p className="text-sm text-destructive">{errors.data_pedido.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Prazo de Entrega</Label>
                  <Input
                    placeholder="Ex: 30 dias"
                    {...register('prazo_entrega')}
                  />
                </div>
              </div>
            </div>

            {/* Itens do Pedido */}
            <div className="space-y-4 pt-4 border-t">
              <h3 className="text-sm font-semibold">Itens do Pedido</h3>
              
              <div className="grid gap-4 md:grid-cols-4">
                <div className="space-y-2">
                  <Label>Produto</Label>
                  <BuscaProdutos
                    value={produtoSelecionado?.id}
                    onSelect={(produto) => {
                      setProdutoSelecionado(produto)
                      if (produto) {
                        setValorUnitario(produto.preco_compra.toString())
                      }
                    }}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Quantidade</Label>
                  <Input
                    type="number"
                    step="0.001"
                    placeholder="1.000"
                    value={quantidade}
                    onChange={(e) => setQuantidade(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Valor Unitário</Label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={valorUnitario}
                    onChange={(e) => setValorUnitario(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>&nbsp;</Label>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAdicionarItem}
                    className="w-full"
                  >
                    <IconPlus className="mr-2 h-4 w-4" />
                    Adicionar
                  </Button>
                </div>
              </div>

              {itens.length > 0 && (
                <Card>
                  <CardContent className="pt-4">
                    <div className="space-y-2">
                      {itens.map((item, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-2 border rounded-lg"
                        >
                          <div className="flex-1">
                            <p className="font-medium">{item.nome_produto}</p>
                            <p className="text-sm text-muted-foreground">
                              {item.quantidade} x {new Intl.NumberFormat('pt-BR', {
                                style: 'currency',
                                currency: 'BRL',
                              }).format(item.valor_unitario)} = {new Intl.NumberFormat('pt-BR', {
                                style: 'currency',
                                currency: 'BRL',
                              }).format(item.valor_total)}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoverItem(index)}
                          >
                            <IconTrash className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 pt-4 border-t">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold">Total:</span>
                        <span className="text-lg font-bold">
                          {new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          }).format(valorTotal)}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Parcelamento */}
            <div className="space-y-4 pt-4 border-t">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="parcelado"
                  checked={parcelado}
                  onCheckedChange={(checked) => {
                    setValue('parcelado', checked as boolean)
                    if (!checked) {
                      setValue('numero_parcelas', undefined)
                      setValue('periodicidade', undefined)
                      setValue('dia_vencimento', undefined)
                    } else {
                      setValue('numero_parcelas', '1')
                      setValue('periodicidade', 'mensal')
                      setValue('dia_vencimento', '10')
                    }
                  }}
                />
                <Label htmlFor="parcelado" className="cursor-pointer font-semibold">
                  Pedido Parcelado
                </Label>
              </div>

              {parcelado && (
                <div className="grid gap-4 md:grid-cols-3 p-4 border rounded-lg bg-muted/50">
                  <div className="space-y-2">
                    <Label htmlFor="numero_parcelas">Número de Parcelas *</Label>
                    <Input
                      id="numero_parcelas"
                      type="number"
                      min="1"
                      max="120"
                      placeholder="12"
                      {...register('numero_parcelas')}
                    />
                    {errors.numero_parcelas && (
                      <p className="text-sm text-destructive">{errors.numero_parcelas.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="periodicidade">Periodicidade *</Label>
                    <Select
                      value={watch('periodicidade') || 'mensal'}
                      onValueChange={(value) => setValue('periodicidade', value as PeriodicidadeParcela)}
                    >
                      <SelectTrigger id="periodicidade">
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="diaria">Diária</SelectItem>
                        <SelectItem value="semanal">Semanal</SelectItem>
                        <SelectItem value="quinzenal">Quinzenal</SelectItem>
                        <SelectItem value="mensal">Mensal</SelectItem>
                        <SelectItem value="bimestral">Bimestral</SelectItem>
                        <SelectItem value="trimestral">Trimestral</SelectItem>
                        <SelectItem value="semestral">Semestral</SelectItem>
                        <SelectItem value="anual">Anual</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="dia_vencimento">Dia de Vencimento</Label>
                    <Input
                      id="dia_vencimento"
                      type="number"
                      min="1"
                      max="31"
                      placeholder="10"
                      {...register('dia_vencimento')}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Observações */}
            <div className="space-y-2">
              <Label>Observações</Label>
              <Textarea
                placeholder="Observações adicionais..."
                className="min-h-[60px]"
                {...register('observacoes')}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)} type="button" disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  {pedido ? 'Atualizar' : 'Criar'} Pedido
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}


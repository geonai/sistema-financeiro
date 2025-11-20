"use client"

import * as React from "react"
import { useState, useEffect } from "react"
import { IconLoader2 } from "@tabler/icons-react"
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
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { useEmpresas } from "@/hooks/use-empresas"
import { createProduto, updateProduto } from "@/lib/supabase-queries"
import { toast } from "sonner"
import type { Produto, UnidadeMedida } from "@/lib/supabase-types"

interface ModalProdutoProps {
  produto?: Produto | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

const produtoSchema = z.object({
  codigo: z.string().optional(),
  nome: z.string().min(1, 'Nome é obrigatório'),
  descricao: z.string().optional(),
  unidade_medida: z.enum(['UN', 'KG', 'LT', 'MT', 'M2', 'M3', 'CX', 'PC']).default('UN'),
  categoria_produto: z.string().optional(),
  fornecedor_id: z.string().optional().or(z.literal('')),
  preco_compra: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) >= 0, {
    message: 'Preço de compra deve ser um número positivo ou zero',
  }).default('0'),
  preco_venda: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) >= 0, {
    message: 'Preço de venda deve ser um número positivo ou zero',
  }).default('0'),
  estoque_atual: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) >= 0, {
    message: 'Estoque deve ser um número positivo ou zero',
  }).default('0'),
  estoque_minimo: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) >= 0, {
    message: 'Estoque mínimo deve ser um número positivo ou zero',
  }).default('0'),
  observacoes: z.string().optional(),
})

type ProdutoFormData = z.infer<typeof produtoSchema>

export function ModalProduto({ produto, open, onOpenChange, onSuccess }: ModalProdutoProps) {
  const [loading, setLoading] = useState(false)
  const { empresas } = useEmpresas()

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<ProdutoFormData>({
    resolver: zodResolver(produtoSchema),
    defaultValues: {
      unidade_medida: 'UN',
      preco_compra: '0',
      preco_venda: '0',
      estoque_atual: '0',
      estoque_minimo: '0',
    },
  })

  useEffect(() => {
    if (open) {
      if (produto) {
        setValue('codigo', produto.codigo || '')
        setValue('nome', produto.nome)
        setValue('descricao', produto.descricao || '')
        setValue('unidade_medida', produto.unidade_medida)
        setValue('categoria_produto', produto.categoria_produto || '')
        setValue('fornecedor_id', produto.fornecedor_id || '')
        setValue('preco_compra', produto.preco_compra.toString())
        setValue('preco_venda', produto.preco_venda.toString())
        setValue('estoque_atual', produto.estoque_atual.toString())
        setValue('estoque_minimo', produto.estoque_minimo.toString())
        setValue('observacoes', produto.observacoes || '')
      } else {
        reset()
      }
    }
  }, [open, produto, setValue, reset])

  const onSubmit = async (data: ProdutoFormData) => {
    setLoading(true)
    try {
      const produtoData: any = {
        codigo: data.codigo || undefined,
        nome: data.nome,
        descricao: data.descricao || undefined,
        unidade_medida: data.unidade_medida,
        categoria_produto: data.categoria_produto || undefined,
        fornecedor_id: data.fornecedor_id || undefined,
        preco_compra: parseFloat(data.preco_compra),
        preco_venda: parseFloat(data.preco_venda),
        estoque_atual: parseFloat(data.estoque_atual),
        estoque_minimo: parseFloat(data.estoque_minimo),
        observacoes: data.observacoes || undefined,
        ativo: true,
      }

      if (produto) {
        await updateProduto(produto.id, produtoData)
        toast.success('Produto atualizado com sucesso!')
      } else {
        await createProduto(produtoData)
        toast.success('Produto criado com sucesso!')
      }

      reset()
      onOpenChange(false)
      
      if (onSuccess) {
        onSuccess()
      }
    } catch (error: any) {
      toast.error(produto ? 'Erro ao atualizar produto' : 'Erro ao criar produto', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  const titulo = produto ? 'Editar Produto' : 'Novo Produto'
  const descricao = produto ? 'Atualize os dados do produto' : 'Preencha os dados para criar um novo produto'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{descricao}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-4 py-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Código</Label>
                <Input
                  placeholder="Código do produto (opcional)"
                  {...register('codigo')}
                />
                {errors.codigo && (
                  <p className="text-sm text-destructive">{errors.codigo.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Unidade de Medida *</Label>
                <Select
                  value={watch('unidade_medida')}
                  onValueChange={(value) => setValue('unidade_medida', value as UnidadeMedida)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UN">UN - Unidade</SelectItem>
                    <SelectItem value="KG">KG - Quilograma</SelectItem>
                    <SelectItem value="LT">LT - Litro</SelectItem>
                    <SelectItem value="MT">MT - Metro</SelectItem>
                    <SelectItem value="M2">M² - Metro Quadrado</SelectItem>
                    <SelectItem value="M3">M³ - Metro Cúbico</SelectItem>
                    <SelectItem value="CX">CX - Caixa</SelectItem>
                    <SelectItem value="PC">PC - Peça</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Nome *</Label>
              <Input
                placeholder="Nome do produto"
                {...register('nome')}
              />
              {errors.nome && (
                <p className="text-sm text-destructive">{errors.nome.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Descrição</Label>
              <Textarea
                placeholder="Descrição do produto..."
                className="min-h-[80px]"
                {...register('descricao')}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Categoria</Label>
                <Input
                  placeholder="Categoria do produto"
                  {...register('categoria_produto')}
                />
              </div>

              <div className="space-y-2">
                <Label>Fornecedor</Label>
                <Select
                  value={watch('fornecedor_id') || undefined}
                  onValueChange={(value) => setValue('fornecedor_id', value || undefined)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione (opcional)" />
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
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Preço de Compra</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  {...register('preco_compra')}
                />
                {errors.preco_compra && (
                  <p className="text-sm text-destructive">{errors.preco_compra.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Preço de Venda</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  {...register('preco_venda')}
                />
                {errors.preco_venda && (
                  <p className="text-sm text-destructive">{errors.preco_venda.message}</p>
                )}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Estoque Atual</Label>
                <Input
                  type="number"
                  step="0.001"
                  placeholder="0.000"
                  {...register('estoque_atual')}
                />
                {errors.estoque_atual && (
                  <p className="text-sm text-destructive">{errors.estoque_atual.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Estoque Mínimo</Label>
                <Input
                  type="number"
                  step="0.001"
                  placeholder="0.000"
                  {...register('estoque_minimo')}
                />
                {errors.estoque_minimo && (
                  <p className="text-sm text-destructive">{errors.estoque_minimo.message}</p>
                )}
              </div>
            </div>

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
                  {produto ? 'Atualizar' : 'Criar'} Produto
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}


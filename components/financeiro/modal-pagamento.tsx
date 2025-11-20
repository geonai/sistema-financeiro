"use client"

import * as React from "react"
import { useState, useEffect } from "react"
import { IconCheck, IconLoader2, IconCalendar, IconCreditCard, IconFileText } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { useContasBancarias } from "@/hooks/use-contas-bancarias"
import { convertLancamentoToTransacao } from "@/lib/supabase-queries"
import { FileUpload } from "@/components/ui/file-upload"
import { toast } from "sonner"
import type { LancamentoPrevio } from "@/lib/supabase-types"

interface ModalPagamentoProps {
  lancamento: LancamentoPrevio | any
  trigger?: React.ReactNode
  onSuccess?: () => void
}

const pagamentoSchema = z.object({
  data_pagamento: z.date({
    required_error: 'Data de pagamento é obrigatória',
  }),
  conta_bancaria_id: z.string().optional(),
  forma_pagamento: z.enum(['dinheiro', 'transferencia', 'pix', 'cartao_credito', 'cartao_debito', 'boleto', 'cheque', 'outros']).default('outros'),
  comprovante_url: z.string().optional(),
  observacoes: z.string().optional(),
})

type PagamentoFormData = z.infer<typeof pagamentoSchema>

export function ModalPagamento({ lancamento, trigger, onSuccess }: ModalPagamentoProps) {
  const [open, setOpen] = React.useState(false)
  const [loading, setLoading] = useState(false)
  const [comprovanteUrl, setComprovanteUrl] = useState<string | null>(null)
  
  const { contas, loading: contasLoading } = useContasBancarias()

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<PagamentoFormData>({
    resolver: zodResolver(pagamentoSchema),
    defaultValues: {
      data_pagamento: new Date(),
      forma_pagamento: 'outros',
    },
  })

  const dataPagamento = watch('data_pagamento')

  useEffect(() => {
    if (open && lancamento) {
      // Preencher valores padrão
      if (lancamento.conta_bancaria_id) {
        setValue('conta_bancaria_id', lancamento.conta_bancaria_id)
      }
      if (lancamento.data_pagamento) {
        setValue('data_pagamento', new Date(lancamento.data_pagamento))
      }
      if (comprovanteUrl) {
        setValue('comprovante_url', comprovanteUrl)
      }
    }
  }, [open, lancamento, setValue])

  const onSubmit = async (data: PagamentoFormData) => {
    if (!lancamento?.id) {
      toast.error('Lançamento inválido')
      return
    }

    setLoading(true)
    try {
      await convertLancamentoToTransacao(lancamento.id, {
        data_transacao: format(data.data_pagamento, 'yyyy-MM-dd'),
        conta_bancaria_id: data.conta_bancaria_id || undefined,
        forma_pagamento: data.forma_pagamento,
      })

      toast.success('Pagamento registrado com sucesso!', {
        description: 'O lançamento foi convertido em transação realizada.',
      })

      reset()
      setComprovanteUrl(null)
      setOpen(false)
      
      if (onSuccess) {
        onSuccess()
      }
    } catch (error: any) {
      toast.error('Erro ao registrar pagamento', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  const titulo = lancamento?.tipo_lancamento === 'conta_pagar' 
    ? 'Registrar Pagamento' 
    : 'Registrar Recebimento'

  const descricao = lancamento?.tipo_lancamento === 'conta_pagar'
    ? 'Registre o pagamento desta conta a pagar'
    : 'Registre o recebimento desta conta a receber'

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm">
            <IconCheck className="mr-2 h-4 w-4" />
            {titulo}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>
            {descricao}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-4 py-4">
            {/* Informações do Lançamento */}
            <div className="p-4 bg-muted rounded-lg space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Descrição:</span>
                <span className="text-sm font-medium">{lancamento?.descricao}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Valor:</span>
                <span className="text-sm font-medium">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(parseFloat(lancamento?.valor?.toString() || '0'))}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Vencimento:</span>
                <span className="text-sm font-medium">
                  {lancamento?.data_vencimento && format(new Date(lancamento.data_vencimento), "dd/MM/yyyy", { locale: ptBR })}
                </span>
              </div>
            </div>

            {/* Data de Pagamento */}
            <div className="space-y-2">
              <Label>Data de Pagamento *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal"
                    type="button"
                  >
                    <IconCalendar className="mr-2 h-4 w-4" />
                    {dataPagamento ? format(dataPagamento, "dd/MM/yyyy", { locale: ptBR }) : "Selecione"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={dataPagamento}
                    onSelect={(date) => {
                      if (date) {
                        setValue('data_pagamento', date, { shouldValidate: true })
                      }
                    }}
                    initialFocus
                    locale={ptBR}
                  />
                </PopoverContent>
              </Popover>
              {errors.data_pagamento && (
                <p className="text-sm text-destructive">{errors.data_pagamento.message}</p>
              )}
            </div>

            {/* Conta Bancária */}
            <div className="space-y-2">
              <Label>Conta Bancária</Label>
              <Select onValueChange={(value) => setValue('conta_bancaria_id', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a conta (opcional)" />
                </SelectTrigger>
                <SelectContent>
                  {contasLoading ? (
                    <div className="px-2 py-1.5 text-sm text-muted-foreground">Carregando...</div>
                  ) : contas.length === 0 ? (
                    <div className="px-2 py-1.5 text-sm text-muted-foreground">Nenhuma conta cadastrada</div>
                  ) : (
                    contas.map((conta) => (
                      <SelectItem key={conta.id} value={conta.id}>
                        {conta.nome} {conta.banco && `- ${conta.banco}`}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Forma de Pagamento */}
            <div className="space-y-2">
              <Label>Forma de Pagamento *</Label>
              <Select
                value={watch('forma_pagamento')}
                onValueChange={(value) => setValue('forma_pagamento', value as any)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a forma de pagamento" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dinheiro">Dinheiro</SelectItem>
                  <SelectItem value="transferencia">Transferência</SelectItem>
                  <SelectItem value="pix">PIX</SelectItem>
                  <SelectItem value="cartao_credito">Cartão de Crédito</SelectItem>
                  <SelectItem value="cartao_debito">Cartão de Débito</SelectItem>
                  <SelectItem value="boleto">Boleto</SelectItem>
                  <SelectItem value="cheque">Cheque</SelectItem>
                  <SelectItem value="outros">Outros</SelectItem>
                </SelectContent>
              </Select>
              {errors.forma_pagamento && (
                <p className="text-sm text-destructive">{errors.forma_pagamento.message}</p>
              )}
            </div>

            {/* Upload de Comprovante */}
            <div className="space-y-2">
              <FileUpload
                value={comprovanteUrl || undefined}
                onChange={(url) => {
                  setComprovanteUrl(url || null)
                  setValue('comprovante_url', url || undefined)
                }}
                folder="comprovantes"
                label="Comprovante (opcional)"
                description="Faça upload do comprovante de pagamento"
                accept={['application/pdf', 'image/*']}
                maxSize={5 * 1024 * 1024} // 5 MB
              />
            </div>

            {/* Observações */}
            <div className="space-y-2">
              <Label>Observações</Label>
              <Textarea
                placeholder="Observações adicionais sobre o pagamento..."
                className="min-h-[80px]"
                {...register('observacoes')}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} type="button" disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                  Registrando...
                </>
              ) : (
                <>
                  <IconCheck className="mr-2 h-4 w-4" />
                  Registrar Pagamento
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}


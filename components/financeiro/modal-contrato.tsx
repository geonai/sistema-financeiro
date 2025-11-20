"use client"

import * as React from "react"
import { useState, useEffect } from "react"
import { IconLoader2, IconCalendar, IconFileText, IconUpload } from "@tabler/icons-react"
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
import { useEmpresas } from "@/hooks/use-empresas"
import { useCentrosCusto } from "@/hooks/use-centros-custo"
import { createContrato, updateContrato, gerarParcelasContrato } from "@/lib/supabase-queries"
import { FileUpload } from "@/components/ui/file-upload"
import { toast } from "sonner"
import type { Contrato, TipoContrato, StatusContrato, PeriodicidadeParcela, Empresa } from "@/lib/supabase-types"
import { Checkbox } from "@/components/ui/checkbox"
import { ModalEmpresaRapido } from "@/components/entidades/modal-empresa-rapido"
import { IconPlus } from "@tabler/icons-react"

interface ModalContratoProps {
  contrato?: Contrato | null
  trigger?: React.ReactNode
  onSuccess?: () => void
}

const contratoSchema = z.object({
  numero_contrato: z.string().min(1, 'Número do contrato é obrigatório'),
  empresa_id: z.string().min(1, 'Empresa é obrigatória'),
  centro_custo_id: z.string().optional().or(z.literal('')),
  tipo_contrato: z.enum(['servico', 'venda', 'locacao', 'outros']),
  descricao: z.string().min(1, 'Descrição é obrigatória'),
  valor_total: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0, {
    message: 'Valor total deve ser um número positivo',
  }),
  data_inicio: z.date({
    required_error: 'Data de início é obrigatória',
  }),
  data_fim: z.date().optional().nullable(),
  status: z.enum(['ativo', 'pausado', 'encerrado', 'cancelado']).default('ativo'),
  observacoes: z.string().optional(),
  tipo_documento: z.enum(['nota_fiscal', 'recibo_pagamento', 'nenhum']).default('nenhum'),
  dias_aviso_vencimento: z.string().refine((val) => !isNaN(parseInt(val)) && parseInt(val) >= 0, {
    message: 'Dias de aviso deve ser um número positivo ou zero',
  }).default('10'),
  parcelado: z.boolean().default(false),
  numero_parcelas: z.string().refine((val) => !isNaN(parseInt(val)) && parseInt(val) > 0, {
    message: 'Número de parcelas deve ser maior que zero',
  }).optional(),
  periodicidade: z.enum(['diaria', 'semanal', 'quinzenal', 'mensal', 'bimestral', 'trimestral', 'semestral', 'anual']).optional(),
  dia_vencimento: z.string().refine((val) => !isNaN(parseInt(val)) && parseInt(val) >= 1 && parseInt(val) <= 31, {
    message: 'Dia de vencimento deve ser entre 1 e 31',
  }).optional(),
  metodo_pagamento: z.enum(['boleto', 'pix', 'cartao_credito', 'link_pagamento', 'transferencia']).optional(),
}).refine((data) => {
  // Se parcelado for true, número de parcelas e periodicidade são obrigatórios
  if (data.parcelado) {
    return data.numero_parcelas && data.periodicidade
  }
  return true
}, {
  message: 'Número de parcelas e periodicidade são obrigatórios quando o contrato é parcelado',
  path: ['numero_parcelas'],
})

type ContratoFormData = z.infer<typeof contratoSchema>

export function ModalContrato({ contrato, trigger, onSuccess }: ModalContratoProps) {
  const [open, setOpen] = React.useState(false)
  const [loading, setLoading] = useState(false)
  const [documentoUrl, setDocumentoUrl] = useState<string | null>(null)
  const [modalEmpresaAberto, setModalEmpresaAberto] = useState(false)
  
  const { empresas, refetch: refetchEmpresas } = useEmpresas()
  const { centrosCusto } = useCentrosCusto()

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<ContratoFormData>({
    resolver: zodResolver(contratoSchema),
    defaultValues: {
      tipo_contrato: 'servico',
      status: 'ativo',
      tipo_documento: 'nenhum',
      dias_aviso_vencimento: '10',
    },
  })

  const dataInicio = watch('data_inicio')
  const dataFim = watch('data_fim')
  const tipoDocumento = watch('tipo_documento')
  const parcelado = watch('parcelado')
  const numeroParcelas = watch('numero_parcelas')
  const valorTotal = watch('valor_total')

  useEffect(() => {
    if (open) {
      if (contrato) {
        // Edição - preencher formulário
        setValue('numero_contrato', contrato.numero_contrato)
        setValue('empresa_id', contrato.empresa_id)
        setValue('centro_custo_id', contrato.centro_custo_id || '')
        setValue('tipo_contrato', contrato.tipo_contrato)
        setValue('descricao', contrato.descricao)
        setValue('valor_total', contrato.valor_total.toString())
        setValue('data_inicio', new Date(contrato.data_inicio))
        setValue('data_fim', contrato.data_fim ? new Date(contrato.data_fim) : null)
        setValue('status', contrato.status)
        setValue('observacoes', contrato.observacoes || '')
        setValue('tipo_documento', contrato.tipo_documento || 'nenhum')
        setValue('dias_aviso_vencimento', contrato.dias_aviso_vencimento?.toString() || '10')
        setValue('parcelado', contrato.parcelado || false)
        setValue('numero_parcelas', contrato.numero_parcelas?.toString() || '1')
        setValue('periodicidade', contrato.periodicidade || 'mensal')
        setValue('dia_vencimento', contrato.dia_vencimento?.toString() || '10')
        setValue('metodo_pagamento', contrato.metodo_pagamento || undefined)
        setDocumentoUrl(contrato.documento_url || null)
      } else {
        // Novo contrato - resetar
        reset()
        setDocumentoUrl(null)
        // Gerar número de contrato automático
        const anoAtual = new Date().getFullYear()
        const numeroSequencial = Math.floor(Math.random() * 1000) + 1
        setValue('numero_contrato', `CONT-${anoAtual}-${numeroSequencial.toString().padStart(3, '0')}`)
        setValue('data_inicio', new Date())
      }
    }
  }, [open, contrato, setValue, reset])

  const onSubmit = async (data: ContratoFormData) => {
    setLoading(true)
    try {
      const contratoData: any = {
        numero_contrato: data.numero_contrato,
        empresa_id: data.empresa_id,
        centro_custo_id: data.centro_custo_id || undefined,
        tipo_contrato: data.tipo_contrato,
        descricao: data.descricao,
        valor_total: parseFloat(data.valor_total),
        data_inicio: format(data.data_inicio, 'yyyy-MM-dd'),
        data_fim: data.data_fim ? format(data.data_fim, 'yyyy-MM-dd') : undefined,
        status: data.status,
        observacoes: data.observacoes || undefined,
        tipo_documento: data.tipo_documento,
        documento_url: documentoUrl || undefined,
        dias_aviso_vencimento: parseInt(data.dias_aviso_vencimento) || 10,
      parcelado: data.parcelado || false,
      numero_parcelas: data.parcelado && data.numero_parcelas ? parseInt(data.numero_parcelas) : undefined,
      periodicidade: data.parcelado && data.periodicidade ? data.periodicidade : undefined,
      dia_vencimento: data.parcelado && data.dia_vencimento ? parseInt(data.dia_vencimento) : undefined,
      metodo_pagamento: data.metodo_pagamento || undefined,
      }

      let contratoCriado: Contrato
      if (contrato) {
        contratoCriado = await updateContrato(contrato.id, contratoData)
        toast.success('Contrato atualizado com sucesso!')
      } else {
        contratoCriado = await createContrato(contratoData)
        toast.success('Contrato criado com sucesso!')
        
        // Se o contrato for parcelado, gerar as parcelas automaticamente
        if (data.parcelado && data.numero_parcelas && data.periodicidade) {
          try {
            await gerarParcelasContrato(contratoCriado.id, contratoData)
            toast.success(`${data.numero_parcelas} parcela(s) gerada(s) automaticamente!`)
          } catch (error: any) {
            console.error('Erro ao gerar parcelas:', error)
            toast.warning('Contrato criado, mas houve erro ao gerar parcelas', {
              description: error.message || 'Tente gerar as parcelas manualmente.',
            })
          }
        }
      }

      reset()
      setDocumentoUrl(null)
      setOpen(false)
      
      if (onSuccess) {
        onSuccess()
      }
    } catch (error: any) {
      toast.error(contrato ? 'Erro ao atualizar contrato' : 'Erro ao criar contrato', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  const titulo = contrato ? 'Editar Contrato' : 'Novo Contrato'
  const descricao = contrato ? 'Atualize os dados do contrato' : 'Preencha os dados para criar um novo contrato'

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button>
            Novo Contrato
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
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
                  <Label>Número do Contrato *</Label>
                  <Input
                    placeholder="CONT-2025-001"
                    {...register('numero_contrato')}
                  />
                  {errors.numero_contrato && (
                    <p className="text-sm text-destructive">{errors.numero_contrato.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Status *</Label>
                  <Select
                    value={watch('status')}
                    onValueChange={(value) => setValue('status', value as StatusContrato)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ativo">Ativo</SelectItem>
                      <SelectItem value="pausado">Pausado</SelectItem>
                      <SelectItem value="encerrado">Encerrado</SelectItem>
                      <SelectItem value="cancelado">Cancelado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Empresa *</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setModalEmpresaAberto(true)}
                  >
                    <IconPlus className="mr-2 h-4 w-4" />
                    Criar Novo Cliente
                  </Button>
                </div>
                <Select
                  value={watch('empresa_id')}
                  onValueChange={(value) => setValue('empresa_id', value)}
                >
                  <SelectTrigger>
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
                {errors.empresa_id && (
                  <p className="text-sm text-destructive">{errors.empresa_id.message}</p>
                )}
              </div>
              
              <ModalEmpresaRapido
                open={modalEmpresaAberto}
                onOpenChange={setModalEmpresaAberto}
                onSuccess={async (empresa: Empresa) => {
                  // Atualizar lista de empresas
                  await refetchEmpresas()
                  // Selecionar a empresa recém-criada
                  setValue('empresa_id', empresa.id)
                  toast.success('Cliente criado e selecionado!')
                }}
                tipoEntidade="cliente"
              />

              <div className="grid gap-4 md:grid-cols-2">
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

                <div className="space-y-2">
                  <Label>Tipo de Contrato *</Label>
                  <Select
                    value={watch('tipo_contrato')}
                    onValueChange={(value) => setValue('tipo_contrato', value as TipoContrato)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="servico">Serviço</SelectItem>
                      <SelectItem value="venda">Venda</SelectItem>
                      <SelectItem value="locacao">Locação</SelectItem>
                      <SelectItem value="outros">Outros</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Descrição *</Label>
                <Textarea
                  placeholder="Descrição detalhada do contrato..."
                  className="min-h-[100px]"
                  {...register('descricao')}
                />
                {errors.descricao && (
                  <p className="text-sm text-destructive">{errors.descricao.message}</p>
                )}
              </div>
            </div>

            {/* Valores e Datas */}
            <div className="space-y-4 pt-4 border-t">
              <h3 className="text-sm font-semibold">Valores e Datas</h3>
              
              <div className="space-y-2">
                <Label>Valor Total *</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="10000.00"
                  {...register('valor_total')}
                />
                {errors.valor_total && (
                  <p className="text-sm text-destructive">{errors.valor_total.message}</p>
                )}
                {parcelado && numeroParcelas && valorTotal && (
                  <p className="text-xs text-muted-foreground">
                    Valor por parcela: {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    }).format(parseFloat(valorTotal) / parseInt(numeroParcelas))}
                  </p>
                )}
              </div>

              {/* Parcelamento */}
              <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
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
                    Contrato Parcelado
                  </Label>
                </div>

                {parcelado && (
                  <div className="grid gap-4 md:grid-cols-3 pt-2">
                    <div className="space-y-2">
                      <Label htmlFor="numero_parcelas">Número de Parcelas *</Label>
                      <Input
                        id="numero_parcelas"
                        type="number"
                        min="1"
                        max="120"
                        placeholder="12"
                        {...register('numero_parcelas')}
                        onChange={(e) => {
                          setValue('numero_parcelas', e.target.value)
                        }}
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
                      {errors.periodicidade && (
                        <p className="text-sm text-destructive">{errors.periodicidade.message}</p>
                      )}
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
                      {errors.dia_vencimento && (
                        <p className="text-sm text-destructive">{errors.dia_vencimento.message}</p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Dia do mês para vencimento das parcelas
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Data de Início *</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                        type="button"
                      >
                        <IconCalendar className="mr-2 h-4 w-4" />
                        {dataInicio ? format(dataInicio, "dd/MM/yyyy", { locale: ptBR }) : "Selecione"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={dataInicio}
                        onSelect={(date) => {
                          if (date) {
                            setValue('data_inicio', date, { shouldValidate: true })
                          }
                        }}
                        initialFocus
                        locale={ptBR}
                      />
                    </PopoverContent>
                  </Popover>
                  {errors.data_inicio && (
                    <p className="text-sm text-destructive">{errors.data_inicio.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Data de Término</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                        type="button"
                      >
                        <IconCalendar className="mr-2 h-4 w-4" />
                        {dataFim ? format(dataFim, "dd/MM/yyyy", { locale: ptBR }) : "Selecione (opcional)"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={dataFim || undefined}
                        onSelect={(date) => {
                          setValue('data_fim', date || null, { shouldValidate: true })
                        }}
                        initialFocus
                        locale={ptBR}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </div>

            {/* Documentos e Notificações */}
            <div className="space-y-4 pt-4 border-t">
              <h3 className="text-sm font-semibold">Documentos e Notificações</h3>
              
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Tipo de Documento *</Label>
                  <Select
                    value={watch('tipo_documento')}
                    onValueChange={(value) => setValue('tipo_documento', value as any)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="nenhum">Nenhum</SelectItem>
                      <SelectItem value="nota_fiscal">Nota Fiscal</SelectItem>
                      <SelectItem value="recibo_pagamento">Recibo de Pagamento</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Tipo de documento que deve ser enviado ao cliente antes do vencimento
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Dias de Aviso Antes do Vencimento *</Label>
                  <Input
                    type="number"
                    min="0"
                    placeholder="10"
                    {...register('dias_aviso_vencimento')}
                  />
                  {errors.dias_aviso_vencimento && (
                    <p className="text-sm text-destructive">{errors.dias_aviso_vencimento.message}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Quantos dias antes do vencimento enviar o documento
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="metodo_pagamento">Método de Pagamento (Asaas)</Label>
                  <Select
                    value={watch('metodo_pagamento') || ''}
                    onValueChange={(value) => setValue('metodo_pagamento', value as any)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o método" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="boleto">Boleto</SelectItem>
                      <SelectItem value="pix">Pix</SelectItem>
                      <SelectItem value="cartao_credito">Cartão de Crédito</SelectItem>
                      <SelectItem value="link_pagamento">Link de Pagamento</SelectItem>
                      <SelectItem value="transferencia">Transferência</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Método de pagamento que será usado para gerar cobranças no Asaas
                  </p>
                </div>
              </div>

              {tipoDocumento !== 'nenhum' && (
                <div className="space-y-2">
                  <FileUpload
                    value={documentoUrl || undefined}
                    onChange={(url) => {
                      setDocumentoUrl(url || null)
                    }}
                    folder="documentos_contratos"
                    label="Documento (opcional)"
                    description={`Faça upload do ${tipoDocumento === 'nota_fiscal' ? 'arquivo da nota fiscal' : 'recibo de pagamento'}`}
                    accept={['application/pdf', 'image/*']}
                    maxSize={10 * 1024 * 1024} // 10 MB
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label>Observações</Label>
                <Textarea
                  placeholder="Observações adicionais sobre o contrato..."
                  className="min-h-[80px]"
                  {...register('observacoes')}
                />
              </div>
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
                  Salvando...
                </>
              ) : (
                <>
                  {contrato ? 'Atualizar' : 'Criar'} Contrato
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}


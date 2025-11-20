"use client"

import * as React from "react"
import { IconPlus, IconLoader2 } from "@tabler/icons-react"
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
import { IconCalendar } from "@tabler/icons-react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { useEmpresas } from "@/hooks/use-empresas"
import { useContasBancarias } from "@/hooks/use-contas-bancarias"
import { getCategoriasFinanceiras, getCentrosCusto, createLancamentoPrevio } from "@/lib/supabase-queries"
import { FileUpload } from "@/components/ui/file-upload"
import { toast } from "sonner"
import { useEffect, useState } from "react"
import type { CategoriaFinanceira, CentroCusto } from "@/lib/supabase-types"

interface ModalNovoLancamentoProps {
  tipo?: "conta_pagar" | "conta_receber"
  trigger?: React.ReactNode
}

const lancamentoSchema = z.object({
  tipo_lancamento: z.enum(['conta_pagar', 'conta_receber']),
  descricao: z.string().min(3, 'Descrição deve ter no mínimo 3 caracteres'),
  valor: z.string().refine((val) => !isNaN(parseFloat(val)) && parseFloat(val) > 0, {
    message: 'Valor deve ser um número positivo',
  }),
  data_vencimento: z.date({
    required_error: 'Data de vencimento é obrigatória',
  }),
  empresa_id: z.string().optional(),
  categoria_id: z.string().optional(),
  centro_custo_id: z.string().optional(),
  conta_bancaria_id: z.string().optional(),
  pagamento_empresa_propria: z.boolean().default(true),
  empresa_pagadora_id: z.string().optional().or(z.literal('')),
  observacoes: z.string().optional(),
  realizado: z.boolean().default(false),
  recorrente: z.boolean().default(false),
  data_termino_recorrencia: z.date().optional().nullable(),
}).refine((data) => {
  // Se pagamento_empresa_propria for false, empresa_pagadora_id deve estar preenchido
  if (!data.pagamento_empresa_propria && !data.empresa_pagadora_id) {
    return false
  }
  return true
}, {
  message: 'Empresa pagadora é obrigatória quando o pagamento não é da empresa própria',
  path: ['empresa_pagadora_id'],
})

type LancamentoFormData = z.infer<typeof lancamentoSchema>

export function ModalNovoLancamento({ tipo, trigger }: ModalNovoLancamentoProps) {
  const [open, setOpen] = React.useState(false)
  const [loading, setLoading] = useState(false)
  const [categorias, setCategorias] = useState<CategoriaFinanceira[]>([])
  const [centrosCusto, setCentrosCusto] = useState<CentroCusto[]>([])
  const [anexoUrl, setAnexoUrl] = useState<string | null>(null)
  
  const { empresas, loading: empresasLoading } = useEmpresas()
  const { contas, loading: contasLoading } = useContasBancarias()
  
  const [pagamentoEmpresaPropria, setPagamentoEmpresaPropria] = useState(true)
  const [recorrente, setRecorrente] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<LancamentoFormData>({
    resolver: zodResolver(lancamentoSchema),
    defaultValues: {
      tipo_lancamento: tipo || 'conta_pagar',
      pagamento_empresa_propria: true,
      realizado: false,
      recorrente: false,
    },
  })

  const tipoLancamento = watch('tipo_lancamento')
  const dataTerminoRecorrencia = watch('data_termino_recorrencia')

  useEffect(() => {
    async function loadOptions() {
      try {
        const [cats, centCust] = await Promise.all([
          getCategoriasFinanceiras(),
          getCentrosCusto(),
        ])
        setCategorias(cats)
        setCentrosCusto(centCust)
      } catch (error) {
        console.error('Erro ao carregar opções:', error)
      }
    }
    loadOptions()
    
    // Listener para atualizar categorias quando uma nova for criada
    const handleStorageChange = () => {
      loadOptions()
    }
    
    // Escutar eventos de storage (quando categoria é criada em outra aba/componente)
    window.addEventListener('storage', handleStorageChange)
    
    // Escutar eventos customizados de atualização de categorias
    window.addEventListener('categoria-criada', handleStorageChange)
    window.addEventListener('categoria-atualizada', handleStorageChange)
    
    return () => {
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('categoria-criada', handleStorageChange)
      window.removeEventListener('categoria-atualizada', handleStorageChange)
    }
  }, [])

  const onSubmit = async (data: LancamentoFormData) => {
    setLoading(true)
    try {
      await createLancamentoPrevio({
        tipo_lancamento: data.tipo_lancamento,
        descricao: data.descricao,
        valor: parseFloat(data.valor),
        data_vencimento: format(data.data_vencimento, 'yyyy-MM-dd'),
        empresa_id: data.empresa_id || undefined,
        categoria_id: data.categoria_id || undefined,
        centro_custo_id: data.centro_custo_id || undefined,
        pagamento_empresa_propria: data.pagamento_empresa_propria,
        empresa_pagadora_id: data.pagamento_empresa_propria ? undefined : data.empresa_pagadora_id,
        observacoes: data.observacoes,
        recorrente: data.recorrente || false,
        data_termino_recorrencia: data.data_termino_recorrencia ? format(data.data_termino_recorrencia, 'yyyy-MM-dd') : undefined,
      })

      toast.success('Lançamento criado com sucesso!')
      reset()
      setAnexoUrl(null)
      setOpen(false)
      
      // Atualizar página após salvar
      if (typeof window !== 'undefined') {
        window.location.reload()
      }
    } catch (error: any) {
      toast.error('Erro ao criar lançamento', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  const date = watch('data_vencimento')

  // Filtrar categorias por tipo de lançamento
  const categoriasFiltradas = categorias.filter((cat) => {
    if (tipoLancamento === 'conta_receber') {
      return cat.tipo_financeiro === 'faturamento' || cat.tipo_financeiro === 'aporte_financeiro'
    } else {
      return ['custo_fixo', 'custo_variavel', 'despesa_fixa', 'despesa_variavel'].includes(cat.tipo_financeiro)
    }
  })

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button className="w-full bg-[hsl(var(--financeiro-receita))] hover:bg-[hsl(var(--financeiro-receita))]/90">
            <IconPlus className="mr-2 h-4 w-4" />
            Novo Lançamento
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Novo Lançamento</DialogTitle>
          <DialogDescription>
            Adicione um novo lançamento financeiro ao sistema
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="grid gap-4 py-4">
            {/* Tipo de Lançamento */}
            <div className="grid gap-2">
              <Label htmlFor="tipo">Tipo de Lançamento *</Label>
              <Select
                value={tipoLancamento}
                onValueChange={(value) => setValue('tipo_lancamento', value as 'conta_pagar' | 'conta_receber')}
              >
                <SelectTrigger id="tipo">
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="conta_receber">Conta a Receber</SelectItem>
                  <SelectItem value="conta_pagar">Conta a Pagar</SelectItem>
                </SelectContent>
              </Select>
              {errors.tipo_lancamento && (
                <p className="text-sm text-destructive">{errors.tipo_lancamento.message}</p>
              )}
            </div>

            {/* Empresa */}
            <div className="grid gap-2">
              <Label htmlFor="empresa">Empresa</Label>
              <Select onValueChange={(value) => setValue('empresa_id', value)}>
                <SelectTrigger id="empresa">
                  <SelectValue placeholder="Selecione a empresa" />
                </SelectTrigger>
                <SelectContent>
                  {empresasLoading ? (
                    <div className="px-2 py-1.5 text-sm text-muted-foreground">Carregando...</div>
                  ) : empresas.length === 0 ? (
                    <div className="px-2 py-1.5 text-sm text-muted-foreground">Nenhuma empresa cadastrada</div>
                  ) : (
                    empresas.map((empresa) => (
                      <SelectItem key={empresa.id} value={empresa.id}>
                        {empresa.nome_razao_social}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Grid com 2 colunas */}
            <div className="grid grid-cols-2 gap-4">
              {/* Categoria */}
              <div className="grid gap-2">
                <Label htmlFor="categoria">Categoria</Label>
                <Select onValueChange={(value) => setValue('categoria_id', value)}>
                  <SelectTrigger id="categoria">
                    <SelectValue placeholder="Categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {categoriasFiltradas.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Centro de Custo */}
              <div className="grid gap-2">
                <Label htmlFor="centro-custo">Centro de Custo</Label>
                <Select onValueChange={(value) => setValue('centro_custo_id', value)}>
                  <SelectTrigger id="centro-custo">
                    <SelectValue placeholder="Centro de custo" />
                  </SelectTrigger>
                  <SelectContent>
                    {centrosCusto.map((cc) => (
                      <SelectItem key={cc.id} value={cc.id}>
                        {cc.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Descrição */}
            <div className="grid gap-2">
              <Label htmlFor="descricao">Descrição *</Label>
              <Textarea
                id="descricao"
                placeholder="Descreva o lançamento..."
                className="min-h-[80px]"
                {...register('descricao')}
              />
              {errors.descricao && (
                <p className="text-sm text-destructive">{errors.descricao.message}</p>
              )}
            </div>

            {/* Grid com 3 colunas */}
            <div className="grid grid-cols-3 gap-4">
              {/* Valor */}
              <div className="grid gap-2">
                <Label htmlFor="valor">Valor *</Label>
                <Input
                  id="valor"
                  type="number"
                  placeholder="0,00"
                  step="0.01"
                  {...register('valor')}
                />
                {errors.valor && (
                  <p className="text-sm text-destructive">{errors.valor.message}</p>
                )}
              </div>

              {/* Data de Vencimento */}
              <div className="grid gap-2">
                <Label>Vencimento *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-start text-left font-normal"
                      type="button"
                    >
                      <IconCalendar className="mr-2 h-4 w-4" />
                      {date ? format(date, "dd/MM/yyyy", { locale: ptBR }) : "Selecione"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={date}
                      onSelect={(selectedDate) => {
                        if (selectedDate) {
                          setValue('data_vencimento', selectedDate, { shouldValidate: true })
                        }
                      }}
                      initialFocus
                      locale={ptBR}
                    />
                  </PopoverContent>
                </Popover>
                {errors.data_vencimento && (
                  <p className="text-sm text-destructive">{errors.data_vencimento.message}</p>
                )}
              </div>

              {/* Status */}
              <div className="grid gap-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  defaultValue="pendente"
                  onValueChange={(value) => setValue('realizado', value === 'realizado')}
                >
                  <SelectTrigger id="status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pendente">Pendente</SelectItem>
                    <SelectItem value="realizado">Realizado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Conta Bancária */}
            <div className="grid gap-2">
              <Label htmlFor="conta-bancaria">Conta Bancária</Label>
              <Select onValueChange={(value) => setValue('conta_bancaria_id', value)}>
                <SelectTrigger id="conta-bancaria">
                  <SelectValue placeholder="Selecione a conta" />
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

            {/* Pagamento da empresa própria? */}
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="empresa-propria"
                checked={pagamentoEmpresaPropria}
                onChange={(e) => {
                  const checked = e.target.checked
                  setPagamentoEmpresaPropria(checked)
                  setValue('pagamento_empresa_propria', checked)
                }}
                className="h-4 w-4 rounded border-gray-300"
              />
              <Label htmlFor="empresa-propria" className="cursor-pointer">
                Pagamento da empresa própria?
              </Label>
            </div>

            {/* Empresa Pagadora */}
            {!pagamentoEmpresaPropria && (
              <div className="grid gap-2">
                <Label htmlFor="empresa-pagadora">Empresa Pagadora *</Label>
                <Select onValueChange={(value) => setValue('empresa_pagadora_id', value)}>
                  <SelectTrigger id="empresa-pagadora">
                    <SelectValue placeholder="Qual empresa está pagando?" />
                  </SelectTrigger>
                  <SelectContent>
                    {empresas.map((empresa) => (
                      <SelectItem key={empresa.id} value={empresa.id}>
                        {empresa.nome_razao_social}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.empresa_pagadora_id && (
                  <p className="text-sm text-destructive">{errors.empresa_pagadora_id.message}</p>
                )}
              </div>
            )}

            {/* Recorrência */}
            <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="recorrente"
                  checked={recorrente}
                  onChange={(e) => {
                    const checked = e.target.checked
                    setRecorrente(checked)
                    setValue('recorrente', checked)
                    if (!checked) {
                      setValue('data_termino_recorrencia', null)
                    }
                  }}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <Label htmlFor="recorrente" className="cursor-pointer font-semibold">
                  Despesa Recorrente
                </Label>
              </div>

              {recorrente && (
                <div className="grid gap-2 pt-2">
                  <Label htmlFor="data-termino">Data de Término da Recorrência (opcional)</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                        type="button"
                      >
                        <IconCalendar className="mr-2 h-4 w-4" />
                        {dataTerminoRecorrencia ? format(dataTerminoRecorrencia, "dd/MM/yyyy", { locale: ptBR }) : "Selecione (opcional)"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={dataTerminoRecorrencia || undefined}
                        onSelect={(date) => {
                          setValue('data_termino_recorrencia', date || null, { shouldValidate: true })
                        }}
                        initialFocus
                        locale={ptBR}
                      />
                    </PopoverContent>
                  </Popover>
                  <p className="text-xs text-muted-foreground">
                    Deixe em branco para recorrência indefinida
                  </p>
                </div>
              )}
            </div>

            {/* Observações */}
            <div className="grid gap-2">
              <Label htmlFor="observacoes">Observações</Label>
              <Textarea
                id="observacoes"
                placeholder="Observações adicionais..."
                className="min-h-[60px]"
                {...register('observacoes')}
              />
            </div>

            {/* Upload de Comprovante */}
            <div className="grid gap-2">
              <FileUpload
                value={anexoUrl || undefined}
                onChange={(url) => setAnexoUrl(url || null)}
                folder="comprovantes"
                label="Comprovante/Anexo (opcional)"
                description="Faça upload de um comprovante, nota fiscal ou documento relacionado"
                accept={['application/pdf', 'image/*']}
                maxSize={5 * 1024 * 1024} // 5 MB
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} type="button" disabled={loading}>
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-[hsl(var(--financeiro-receita))] hover:bg-[hsl(var(--financeiro-receita))]/90"
              disabled={loading}
            >
              {loading ? (
                <>
                  <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                  Salvando...
                </>
              ) : (
                'Salvar Lançamento'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

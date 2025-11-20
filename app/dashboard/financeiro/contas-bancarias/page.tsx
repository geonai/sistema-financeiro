'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Plus, Building2, CreditCard, ArrowUpDown, TrendingUp, X } from 'lucide-react'
import { IconLoader2 } from '@tabler/icons-react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useContasBancarias } from '@/hooks/use-contas-bancarias'
import { useEmpresas } from '@/hooks/use-empresas'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { toast } from 'sonner'
import { Skeleton } from '@/components/ui/skeleton'
import type { ContaBancaria, TipoContaBancaria } from '@/lib/supabase-types'

const tipoContaLabels: Record<TipoContaBancaria, string> = {
  corrente: 'Conta Corrente',
  poupanca: 'Poupança',
  investimento: 'Investimento',
  carteira_digital: 'Carteira Digital',
}

const contaSchema = z.object({
  nome: z.string().min(3, 'Nome deve ter no mínimo 3 caracteres'),
  banco: z.string().optional(),
  agencia: z.string().optional(),
  conta: z.string().optional(),
  tipo_conta: z.enum(['corrente', 'poupanca', 'investimento', 'carteira_digital']),
  empresa_id: z.string().optional(),
  saldo_inicial: z.string().refine((val) => !isNaN(parseFloat(val)), {
    message: 'Saldo inicial deve ser um número',
  }),
})

type ContaFormData = z.infer<typeof contaSchema>

export default function ContasBancariasPage() {
  const [modalAberto, setModalAberto] = useState(false)
  const [modalTransferencia, setModalTransferencia] = useState(false)
  const { contas, loading, error, refetch, create } = useContasBancarias()
  const { empresas } = useEmpresas()

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm<ContaFormData>({
    resolver: zodResolver(contaSchema),
    defaultValues: {
      tipo_conta: 'corrente',
      saldo_inicial: '0',
    },
  })

  const saldoTotal = contas.reduce((acc, conta) => acc + (parseFloat(conta.saldo_atual.toString()) || 0), 0)

  const onSubmit = async (data: ContaFormData) => {
    try {
      await create({
        nome: data.nome,
        banco: data.banco || undefined,
        agencia: data.agencia || undefined,
        conta: data.conta || undefined,
        tipo_conta: data.tipo_conta,
        empresa_id: data.empresa_id || undefined,
        saldo_inicial: parseFloat(data.saldo_inicial) || 0,
        ativo: true,
      })
      setModalAberto(false)
      reset()
      refetch()
    } catch (error: any) {
      toast.error('Erro ao criar conta', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  if (loading) {
    return (
      <div className="flex flex-1 flex-col gap-6 p-6">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <X className="h-5 w-5" />
            Erro ao carregar contas bancárias
          </CardTitle>
          <CardDescription>
            {error.message || 'Ocorreu um erro ao carregar os dados.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={refetch} variant="outline">
            Tentar Novamente
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      {/* Breadcrumbs */}
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Financeiro', href: '/dashboard/financeiro' },
          { label: 'Contas Bancárias' },
        ]}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Contas Bancárias</h1>
          <p className="text-muted-foreground">Gerencie suas contas e saldos</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={modalTransferencia} onOpenChange={setModalTransferencia}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <ArrowUpDown className="mr-2 h-4 w-4" />
                Transferência
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Nova Transferência</DialogTitle>
                <DialogDescription>Transfira valores entre contas</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Conta Origem</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a conta" />
                    </SelectTrigger>
                    <SelectContent>
                      {contas.map((conta) => (
                        <SelectItem key={conta.id} value={conta.id}>
                          {conta.nome} - {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(parseFloat(conta.saldo_atual.toString()) || 0)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Conta Destino</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a conta" />
                    </SelectTrigger>
                    <SelectContent>
                      {contas.map((conta) => (
                        <SelectItem key={conta.id} value={conta.id}>
                          {conta.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Valor</Label>
                  <Input type="number" placeholder="0,00" step="0.01" />
                </div>
                <div className="space-y-2">
                  <Label>Descrição</Label>
                  <Input placeholder="Descrição da transferência" />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setModalTransferencia(false)}>
                  Cancelar
                </Button>
                <Button>Confirmar Transferência</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={modalAberto} onOpenChange={setModalAberto}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Nova Conta
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Nova Conta Bancária</DialogTitle>
                <DialogDescription>
                  Adicione uma nova conta bancária ao sistema
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit(onSubmit)}>
                <div className="space-y-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="nome">Nome da Conta *</Label>
                      <Input
                        id="nome"
                        placeholder="Ex: Conta Principal - BB"
                        {...register('nome')}
                      />
                      {errors.nome && (
                        <p className="text-sm text-destructive">{errors.nome.message}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="tipo_conta">Tipo *</Label>
                      <Select
                        value={watch('tipo_conta')}
                        onValueChange={(value) => setValue('tipo_conta', value as TipoContaBancaria)}
                      >
                        <SelectTrigger id="tipo_conta">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(tipoContaLabels).map(([value, label]) => (
                            <SelectItem key={value} value={value}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="banco">Banco</Label>
                      <Input id="banco" placeholder="Ex: Banco do Brasil" {...register('banco')} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="agencia">Agência</Label>
                      <Input id="agencia" placeholder="1234-5" {...register('agencia')} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="conta">Conta</Label>
                      <Input id="conta" placeholder="12345-6" {...register('conta')} />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="empresa_id">Empresa</Label>
                      <Select onValueChange={(value) => setValue('empresa_id', value)}>
                        <SelectTrigger id="empresa_id">
                          <SelectValue placeholder="Selecione (opcional)" />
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
                    <div className="space-y-2">
                      <Label htmlFor="saldo_inicial">Saldo Inicial *</Label>
                      <Input
                        id="saldo_inicial"
                        type="number"
                        placeholder="0,00"
                        step="0.01"
                        {...register('saldo_inicial')}
                      />
                      {errors.saldo_inicial && (
                        <p className="text-sm text-destructive">
                          {errors.saldo_inicial.message}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setModalAberto(false)} type="button">
                    Cancelar
                  </Button>
                  <Button type="submit">Criar Conta</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Saldo Total
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(saldoTotal)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {contas.length} conta(s)
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Contas Ativas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{contas.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Lista de Contas */}
      <div className="space-y-4">
        {contas.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <CreditCard className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nenhuma conta cadastrada</h3>
                <p className="text-muted-foreground mb-4">
                  Comece adicionando sua primeira conta bancária
                </p>
                <Button onClick={() => setModalAberto(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Nova Conta
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          contas.map((conta) => (
            <Card key={conta.id}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-lg bg-primary/10">
                      <CreditCard className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">{conta.nome}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        {conta.banco && (
                          <span className="text-sm text-muted-foreground">{conta.banco}</span>
                        )}
                        {conta.agencia && conta.conta && (
                          <>
                            <span className="text-muted-foreground">•</span>
                            <span className="text-sm text-muted-foreground">
                              {conta.agencia} / {conta.conta}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant="outline">
                          {tipoContaLabels[conta.tipo_conta]}
                        </Badge>
                        {conta.empresa_id && (
                          <Badge variant="secondary">Empresa</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground mb-1">Saldo Atual</p>
                    <p className="text-2xl font-bold">
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(parseFloat(conta.saldo_atual.toString()) || 0)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}

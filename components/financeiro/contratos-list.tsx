'use client'

import { useState } from 'react'
import { 
  IconFileText, 
  IconPlus, 
  IconPencil,
  IconEye,
  IconSearch,
  IconLoader2,
  IconX,
  IconTrash,
  IconRefresh
} from '@tabler/icons-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Contrato, StatusContrato, TipoContrato } from '@/lib/supabase-types'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Progress } from '@/components/ui/progress'
import { useContratos } from '@/hooks/use-contratos'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { renovarContrato } from '@/lib/supabase-queries'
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
} from '@/components/ui/alert-dialog'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ModalContrato } from './modal-contrato'

const statusLabels: Record<StatusContrato, string> = {
  ativo: 'Ativo',
  pausado: 'Pausado',
  encerrado: 'Encerrado',
  cancelado: 'Cancelado'
}

const statusCores: Record<StatusContrato, string> = {
  ativo: 'bg-green-500/10 text-green-700 dark:text-green-400',
  pausado: 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-400',
  encerrado: 'bg-gray-500/10 text-gray-700 dark:text-gray-400',
  cancelado: 'bg-red-500/10 text-red-700 dark:text-red-400'
}

const tipoContratoLabels: Record<TipoContrato, string> = {
  servico: 'Serviço',
  venda: 'Venda',
  locacao: 'Locação',
  outros: 'Outros'
}

export function ContratosList() {
  const [filtroStatus, setFiltroStatus] = useState<string>('todos')
  const [busca, setBusca] = useState('')
  const [contratoEditando, setContratoEditando] = useState<Contrato | null>(null)
  const [contratoVisualizando, setContratoVisualizando] = useState<Contrato | null>(null)
  const [renovando, setRenovando] = useState<string | null>(null)

  const handleRenovar = async (contrato: Contrato) => {
    if (!confirm(`Deseja renovar o contrato ${contrato.numero_contrato}? Um novo contrato será criado com base neste.`)) {
      return
    }

    try {
      setRenovando(contrato.id)
      const novoContratoId = await renovarContrato(contrato.id)
      toast.success('Contrato renovado com sucesso!', {
        description: `Novo contrato criado: ${novoContratoId.substring(0, 8)}...`,
      })
      refetch()
    } catch (error: any) {
      toast.error('Erro ao renovar contrato', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setRenovando(null)
    }
  }

  const { contratos, loading, error, refetch } = useContratos(
    filtroStatus !== 'todos' ? filtroStatus as StatusContrato : undefined
  )

  const contratosFiltrados = (contratos || []).filter((contrato: any) => {
    const matchStatus = filtroStatus === 'todos' || contrato.status === filtroStatus
    const matchBusca = contrato.numero_contrato?.toLowerCase().includes(busca.toLowerCase()) ||
      contrato.descricao?.toLowerCase().includes(busca.toLowerCase()) ||
      contrato.empresa?.nome_razao_social?.toLowerCase().includes(busca.toLowerCase())
    return matchStatus && matchBusca
  })

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48 mb-2" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <Skeleton className="h-10 flex-1" />
            <Skeleton className="h-10 w-48" />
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

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <IconX className="h-5 w-5" />
            Erro ao carregar contratos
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
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <IconFileText className="size-5" />
              Contratos e Serviços
            </CardTitle>
            <CardDescription>
              Gerencie contratos, acompanhe valores e prazos
            </CardDescription>
          </div>
          <ModalContrato onSuccess={() => refetch()} trigger={
            <Button>
              <IconPlus className="size-4" />
              Novo Contrato
            </Button>
          } />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Filtros */}
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="relative flex-1">
            <IconSearch className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar por número, descrição ou empresa..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={filtroStatus} onValueChange={setFiltroStatus}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos</SelectItem>
              <SelectItem value="ativo">Ativo</SelectItem>
              <SelectItem value="pausado">Pausado</SelectItem>
              <SelectItem value="encerrado">Encerrado</SelectItem>
              <SelectItem value="cancelado">Cancelado</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Tabela de contratos */}
        {contratosFiltrados.length === 0 ? (
          <div className="text-center py-12">
            <IconFileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nenhum contrato encontrado</h3>
            <p className="text-muted-foreground mb-4">
              {busca || filtroStatus !== 'todos'
                ? 'Tente ajustar os filtros de busca.'
                : 'Crie seu primeiro contrato usando o botão acima.'}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Contrato</TableHead>
                  <TableHead>Empresa</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Período</TableHead>
                  <TableHead className="text-right">Valor Total</TableHead>
                  <TableHead>Progresso</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {contratosFiltrados.map((contrato: any) => {
                  const progresso = (parseFloat(contrato.valor_pago?.toString() || '0') / parseFloat(contrato.valor_total?.toString() || '1')) * 100
                  const dataInicio = new Date(contrato.data_inicio)
                  const dataFim = contrato.data_fim ? new Date(contrato.data_fim) : null
                  const empresaNome = contrato.empresa?.nome_razao_social || '-'

                  return (
                    <TableRow key={contrato.id}>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <span className="font-mono text-sm font-semibold">
                            {contrato.numero_contrato}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            {contrato.descricao}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">
                        {empresaNome}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {tipoContratoLabels[contrato.tipo_contrato as keyof typeof tipoContratoLabels]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">
                        <div className="flex flex-col gap-1">
                          <span>{format(dataInicio, 'dd/MM/yyyy', { locale: ptBR })}</span>
                          {dataFim && (
                            <span className="text-muted-foreground">
                              até {format(dataFim, 'dd/MM/yyyy', { locale: ptBR })}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL'
                        }).format(parseFloat(contrato.valor_total?.toString() || '0'))}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-2">
                          <Progress value={progresso} className="h-2" />
                          <span className="text-xs text-muted-foreground">
                            {progresso.toFixed(0)}% pago
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={statusCores[contrato.status as keyof typeof statusCores]}
                        >
                          {statusLabels[contrato.status as keyof typeof statusLabels]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => setContratoVisualizando(contrato)}
                          >
                            <IconEye className="size-4" />
                          </Button>
                          {contrato.status === 'ativo' && contrato.data_fim && new Date(contrato.data_fim) <= new Date(new Date().setDate(new Date().getDate() + 30)) && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleRenovar(contrato)}
                              disabled={renovando === contrato.id}
                              title="Renovar Contrato"
                            >
                              {renovando === contrato.id ? (
                                <IconLoader2 className="size-4 animate-spin" />
                              ) : (
                                <IconRefresh className="size-4" />
                              )}
                            </Button>
                          )}
                          <ModalContrato
                            contrato={contrato}
                            onSuccess={() => refetch()}
                            trigger={
                              <Button variant="ghost" size="icon">
                                <IconPencil className="size-4" />
                              </Button>
                            }
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      {/* Modal de Visualização */}
      <Dialog open={!!contratoVisualizando} onOpenChange={(open) => !open && setContratoVisualizando(null)}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detalhes do Contrato</DialogTitle>
            <DialogDescription>
              Informações completas do contrato
            </DialogDescription>
          </DialogHeader>
          {contratoVisualizando && (
            <div className="space-y-4 py-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label className="text-xs text-muted-foreground">Número do Contrato</Label>
                  <p className="font-mono font-semibold">{contratoVisualizando.numero_contrato}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Status</Label>
                  <Badge className={statusCores[contratoVisualizando.status]}>
                    {statusLabels[contratoVisualizando.status]}
                  </Badge>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Empresa</Label>
                  <p className="font-medium">{(contratoVisualizando as any).empresa?.nome_razao_social || '-'}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Tipo</Label>
                  <p>{tipoContratoLabels[contratoVisualizando.tipo_contrato]}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Valor Total</Label>
                  <p className="font-mono font-semibold">
                    {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    }).format(contratoVisualizando.valor_total)}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Valor Pago</Label>
                  <p className="font-mono">
                    {new Intl.NumberFormat('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    }).format(parseFloat((contratoVisualizando.valor_pago || 0).toString()))}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Data de Início</Label>
                  <p>{format(new Date(contratoVisualizando.data_inicio), 'dd/MM/yyyy', { locale: ptBR })}</p>
                </div>
                {contratoVisualizando.data_fim && (
                  <div>
                    <Label className="text-xs text-muted-foreground">Data de Término</Label>
                    <p>{format(new Date(contratoVisualizando.data_fim), 'dd/MM/yyyy', { locale: ptBR })}</p>
                  </div>
                )}
                {contratoVisualizando.tipo_documento && contratoVisualizando.tipo_documento !== 'nenhum' && (
                  <>
                    <div>
                      <Label className="text-xs text-muted-foreground">Tipo de Documento</Label>
                      <p>
                        {contratoVisualizando.tipo_documento === 'nota_fiscal' ? 'Nota Fiscal' : 'Recibo de Pagamento'}
                      </p>
                    </div>
                    {contratoVisualizando.dias_aviso_vencimento && (
                      <div>
                        <Label className="text-xs text-muted-foreground">Dias de Aviso</Label>
                        <p>{contratoVisualizando.dias_aviso_vencimento} dias antes do vencimento</p>
                      </div>
                    )}
                  </>
                )}
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Descrição</Label>
                <p className="text-sm">{contratoVisualizando.descricao}</p>
              </div>
              {contratoVisualizando.observacoes && (
                <div>
                  <Label className="text-xs text-muted-foreground">Observações</Label>
                  <p className="text-sm">{contratoVisualizando.observacoes}</p>
                </div>
              )}
              {contratoVisualizando.documento_url && (
                <div>
                  <Label className="text-xs text-muted-foreground">Documento</Label>
                  <a 
                    href={contratoVisualizando.documento_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 hover:underline flex items-center gap-2"
                  >
                    <IconFileText className="h-4 w-4" />
                    Ver documento
                  </a>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  )
}

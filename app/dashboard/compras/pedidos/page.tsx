'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { IconPlus, IconLoader2, IconEdit, IconTrash, IconEye, IconCheck, IconX } from '@tabler/icons-react'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { getPedidosCompra, deletePedidoCompra, criarAprovacaoCompra, verificarAprovacaoCompra, getAprovacoesCompra, updatePedidoCompra } from '@/lib/supabase-queries'
import { ModalPedidoCompra } from '@/components/compras/modal-pedido-compra'
import { useRoles } from '@/hooks/use-roles'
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
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import type { StatusPedidoCompra } from '@/lib/supabase-types'

export default function PedidosCompraPage() {
  const { canApprove, isAdmin } = useRoles()
  const [pedidos, setPedidos] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFiltro, setStatusFiltro] = useState<StatusPedidoCompra | undefined>(undefined)
  const [pedidoEditando, setPedidoEditando] = useState<any>(null)
  const [modalAberto, setModalAberto] = useState(false)
  const [aprovacoes, setAprovacoes] = useState<Record<string, any[]>>({})
  const [observacaoAprovacao, setObservacaoAprovacao] = useState('')
  const [pedidoAprovando, setPedidoAprovando] = useState<string | null>(null)

  useEffect(() => {
    loadPedidos()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFiltro])

  async function loadPedidos() {
    try {
      setLoading(true)
      const dados = await getPedidosCompra(statusFiltro)
      setPedidos(dados || [])
      
      // Carregar aprovações para cada pedido
      if (canApprove() && dados) {
        const aprovacoesMap: Record<string, any[]> = {}
        for (const pedido of dados) {
          try {
            const aprovs = await getAprovacoesCompra(pedido.id)
            aprovacoesMap[pedido.id] = aprovs || []
          } catch (error) {
            console.error(`Erro ao carregar aprovações do pedido ${pedido.id}:`, error)
            aprovacoesMap[pedido.id] = []
          }
        }
        setAprovacoes(aprovacoesMap)
      }
    } catch (error: any) {
      toast.error('Erro ao carregar pedidos', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Tem certeza que deseja excluir este pedido de compra?')) return

    try {
      await deletePedidoCompra(id)
      toast.success('Pedido excluído com sucesso!')
      loadPedidos()
    } catch (error: any) {
      toast.error('Erro ao excluir pedido', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  function handleEdit(pedido: any) {
    setPedidoEditando(pedido)
    setModalAberto(true)
  }

  function handleNovo() {
    setPedidoEditando(null)
    setModalAberto(true)
  }

  function handleModalClose() {
    setModalAberto(false)
    setPedidoEditando(null)
    loadPedidos()
  }

  async function handleAprovar(pedidoId: string, aprovado: boolean) {
    try {
      await criarAprovacaoCompra(pedidoId, aprovado, observacaoAprovacao || undefined)
      
      // Se foi aprovado, verificar se já tem 2 aprovações
      if (aprovado) {
        const estaAprovado = await verificarAprovacaoCompra(pedidoId)
        if (estaAprovado) {
          // Atualizar status do pedido para aprovado
          const pedido = pedidos.find(p => p.id === pedidoId)
          if (pedido && pedido.status === 'pendente') {
            await updatePedidoCompra(pedidoId, { status: 'aprovado' })
            toast.success('Pedido aprovado por 2 sócios! Status atualizado para "Aprovado".')
          }
        }
      }
      
      toast.success(aprovado ? 'Aprovação registrada com sucesso!' : 'Aprovação negada')
      setPedidoAprovando(null)
      setObservacaoAprovacao('')
      loadPedidos()
    } catch (error: any) {
      toast.error('Erro ao processar aprovação', {
        description: error.message || 'Tente novamente.',
      })
    }
  }

  function getAprovacoesCount(pedidoId: string): number {
    const aprovs = aprovacoes[pedidoId] || []
    return aprovs.filter((a: any) => a.aprovado === true).length
  }

  function jaAprovou(pedidoId: string): boolean {
    const aprovs = aprovacoes[pedidoId] || []
    // Verificar se o usuário atual já aprovou
    // Isso será verificado no backend, mas podemos mostrar visualmente
    return false // Será implementado com verificação do user_id
  }

  function getStatusBadgeVariant(status: StatusPedidoCompra) {
    switch (status) {
      case 'aprovado':
        return 'default'
      case 'recebido':
        return 'default'
      case 'cancelado':
        return 'destructive'
      case 'parcial':
        return 'secondary'
      default:
        return 'outline'
    }
  }

  function getStatusLabel(status: StatusPedidoCompra) {
    const labels: Record<StatusPedidoCompra, string> = {
      pendente: 'Pendente',
      aprovado: 'Aprovado',
      recebido: 'Recebido',
      cancelado: 'Cancelado',
      parcial: 'Parcial',
    }
    return labels[status]
  }

  if (loading && pedidos.length === 0) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Compras', href: '/dashboard/compras' },
          { label: 'Pedidos de Compra' },
        ]}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Pedidos de Compra</h1>
          <p className="text-muted-foreground">
            Gerencie pedidos de compra e provisionamentos
          </p>
        </div>
        <Button onClick={handleNovo}>
          <IconPlus className="mr-2 h-4 w-4" />
          Novo Pedido
        </Button>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <Select
              value={statusFiltro || 'todos'}
              onValueChange={(value) => setStatusFiltro(value === 'todos' ? undefined : value as StatusPedidoCompra)}
            >
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Filtrar por status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os Status</SelectItem>
                <SelectItem value="pendente">Pendente</SelectItem>
                <SelectItem value="aprovado">Aprovado</SelectItem>
                <SelectItem value="recebido">Recebido</SelectItem>
                <SelectItem value="parcial">Parcial</SelectItem>
                <SelectItem value="cancelado">Cancelado</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Tabela de Pedidos */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Pedidos</CardTitle>
          <CardDescription>
            {pedidos.length} pedido(s) encontrado(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {pedidos.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum pedido encontrado
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Número</TableHead>
                  <TableHead>Fornecedor</TableHead>
                  <TableHead>Data Pedido</TableHead>
                  <TableHead>Valor Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Parcelado</TableHead>
                  {canApprove() && <TableHead>Aprovações</TableHead>}
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pedidos.map((pedido) => (
                  <TableRow key={pedido.id}>
                    <TableCell className="font-mono text-sm font-medium">
                      {pedido.numero_pedido}
                    </TableCell>
                    <TableCell>
                      {pedido.fornecedor?.nome_razao_social || '-'}
                    </TableCell>
                    <TableCell>
                      {format(new Date(pedido.data_pedido), "dd/MM/yyyy", { locale: ptBR })}
                    </TableCell>
                    <TableCell>
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(pedido.valor_total || 0)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusBadgeVariant(pedido.status)}>
                        {getStatusLabel(pedido.status)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {pedido.parcelado ? (
                        <Badge variant="outline">
                          {pedido.numero_parcelas}x {pedido.periodicidade}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    {canApprove() && (
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">
                            {getAprovacoesCount(pedido.id)}/2 sócios
                          </Badge>
                          {pedido.status === 'pendente' && (
                            <div className="flex gap-1">
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setPedidoAprovando(pedido.id)}
                                  >
                                    <IconCheck className="h-4 w-4 text-green-600" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Aprovar Pedido de Compra</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Você está prestes a aprovar o pedido {pedido.numero_pedido}.
                                      É necessário que 2 sócios aprovem para que o pedido seja aprovado.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <div className="space-y-4 py-4">
                                    <div className="space-y-2">
                                      <Label htmlFor="observacao">Observações (opcional)</Label>
                                      <Textarea
                                        id="observacao"
                                        value={observacaoAprovacao}
                                        onChange={(e) => setObservacaoAprovacao(e.target.value)}
                                        placeholder="Adicione observações sobre a aprovação..."
                                      />
                                    </div>
                                  </div>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel onClick={() => setObservacaoAprovacao('')}>
                                      Cancelar
                                    </AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleAprovar(pedido.id, true)}
                                    >
                                      Aprovar
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setPedidoAprovando(pedido.id)}
                                  >
                                    <IconX className="h-4 w-4 text-red-600" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Negar Aprovação</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Você está prestes a negar a aprovação do pedido {pedido.numero_pedido}.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <div className="space-y-4 py-4">
                                    <div className="space-y-2">
                                      <Label htmlFor="observacao-rejeitar">Motivo (opcional)</Label>
                                      <Textarea
                                        id="observacao-rejeitar"
                                        value={observacaoAprovacao}
                                        onChange={(e) => setObservacaoAprovacao(e.target.value)}
                                        placeholder="Adicione o motivo da rejeição..."
                                      />
                                    </div>
                                  </div>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel onClick={() => setObservacaoAprovacao('')}>
                                      Cancelar
                                    </AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleAprovar(pedido.id, false)}
                                      className="bg-red-600 hover:bg-red-700"
                                    >
                                      Negar
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          )}
                        </div>
                      </TableCell>
                    )}
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(pedido)}
                        >
                          <IconEdit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(pedido.id)}
                        >
                          <IconTrash className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Modal de Pedido */}
      <ModalPedidoCompra
        pedido={pedidoEditando}
        open={modalAberto}
        onOpenChange={setModalAberto}
        onSuccess={handleModalClose}
      />
    </div>
  )
}


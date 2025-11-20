'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { IconPlus, IconLoader2, IconEye, IconCheck, IconX } from '@tabler/icons-react'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { getNotasFiscais } from '@/lib/supabase-queries'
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
import type { TipoNotaFiscal, StatusSefaz } from '@/lib/supabase-types'

export default function NotasFiscaisPage() {
  const [loading, setLoading] = useState(true)
  const [notas, setNotas] = useState<any[]>([])
  const [tipoFiltro, setTipoFiltro] = useState<TipoNotaFiscal | undefined>(undefined)

  useEffect(() => {
    loadNotas()
  }, [tipoFiltro])

  async function loadNotas() {
    try {
      setLoading(true)
      const dados = await getNotasFiscais(tipoFiltro)
      setNotas(dados || [])
    } catch (error: any) {
      toast.error('Erro ao carregar notas fiscais', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  function getStatusBadgeVariant(status: StatusSefaz) {
    switch (status) {
      case 'validada':
        return 'default'
      case 'rejeitada':
        return 'destructive'
      case 'cancelada':
        return 'secondary'
      default:
        return 'outline'
    }
  }

  function getStatusLabel(status: StatusSefaz) {
    const labels: Record<StatusSefaz, string> = {
      pendente: 'Pendente',
      validada: 'Validada',
      rejeitada: 'Rejeitada',
      cancelada: 'Cancelada',
    }
    return labels[status]
  }

  if (loading) {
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
          { label: 'Notas Fiscais' },
        ]}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Notas Fiscais</h1>
          <p className="text-muted-foreground">
            Gerencie notas fiscais de entrada e saída (Base para integração Sefaz)
          </p>
        </div>
        <div className="flex gap-2">
          <Button disabled>
            <IconPlus className="mr-2 h-4 w-4" />
            Nova Nota Fiscal
          </Button>
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <Select
              value={tipoFiltro || 'todos'}
              onValueChange={(value) => setTipoFiltro(value === 'todos' ? undefined : value as TipoNotaFiscal)}
            >
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Filtrar por tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os Tipos</SelectItem>
                <SelectItem value="entrada">Entrada</SelectItem>
                <SelectItem value="saida">Saída</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Tabela de Notas Fiscais */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Notas Fiscais</CardTitle>
          <CardDescription>
            {notas.length} nota(s) encontrada(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {notas.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhuma nota fiscal cadastrada
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Número NF</TableHead>
                  <TableHead>Série</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Fornecedor</TableHead>
                  <TableHead>Data Emissão</TableHead>
                  <TableHead>Valor Total</TableHead>
                  <TableHead>Status Sefaz</TableHead>
                  <TableHead>Chave Acesso</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {notas.map((nota) => (
                  <TableRow key={nota.id}>
                    <TableCell className="font-mono text-sm font-medium">
                      {nota.numero_nf}
                    </TableCell>
                    <TableCell>{nota.serie_nf || '-'}</TableCell>
                    <TableCell>
                      <Badge variant={nota.tipo_nf === 'entrada' ? 'secondary' : 'default'}>
                        {nota.tipo_nf === 'entrada' ? 'Entrada' : 'Saída'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {nota.fornecedor?.nome_razao_social || '-'}
                    </TableCell>
                    <TableCell>
                      {format(new Date(nota.data_emissao), "dd/MM/yyyy", { locale: ptBR })}
                    </TableCell>
                    <TableCell>
                      {new Intl.NumberFormat('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                      }).format(nota.valor_total || 0)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusBadgeVariant(nota.status_sefaz)}>
                        {getStatusLabel(nota.status_sefaz)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {nota.chave_acesso ? (
                        <span className="font-mono text-xs text-muted-foreground">
                          {nota.chave_acesso.substring(0, 20)}...
                        </span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Aviso sobre Sefaz */}
      <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950/20">
        <CardHeader>
          <CardTitle className="text-blue-900 dark:text-blue-100">
            Integração Sefaz
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-blue-800 dark:text-blue-200">
            A estrutura para integração com Sefaz está preparada. A funcionalidade de validação automática será implementada em breve.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}


"use client"

import { useState, useEffect } from "react"
import { IconBell, IconFileText, IconCalendar, IconCheck, IconX, IconSend } from "@tabler/icons-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { getContratosProximosVencimento, marcarDocumentoEnviado } from "@/lib/supabase-queries"
import { toast } from "sonner"
import { Skeleton } from "@/components/ui/skeleton"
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
} from "@/components/ui/alert-dialog"

export function NotificacoesVencimento() {
  const [contratos, setContratos] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [marcandoEnviado, setMarcandoEnviado] = useState<string | null>(null)

  useEffect(() => {
    loadContratos()
  }, [])

  async function loadContratos() {
    try {
      setLoading(true)
      const data = await getContratosProximosVencimento(30) // Buscar contratos próximos de 30 dias
      setContratos(data || [])
    } catch (error: any) {
      console.error('Erro ao carregar contratos próximos do vencimento:', error)
      toast.error('Erro ao carregar notificações', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  async function handleMarcarEnviado(contratoId: string) {
    try {
      setMarcandoEnviado(contratoId)
      await marcarDocumentoEnviado(contratoId)
      toast.success('Documento marcado como enviado!')
      loadContratos()
    } catch (error: any) {
      toast.error('Erro ao marcar documento como enviado', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setMarcandoEnviado(null)
    }
  }

  function calcularDiasRestantes(dataFim: string): number {
    const hoje = new Date()
    const fim = new Date(dataFim)
    const diffTime = fim.getTime() - hoje.getTime()
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48 mb-2" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (contratos.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <IconBell className="h-5 w-5" />
            Notificações de Vencimento
          </CardTitle>
          <CardDescription>
            Contratos próximos do vencimento que precisam de atenção
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <IconCheck className="h-12 w-12 mx-auto text-green-600 mb-4" />
            <p className="text-sm text-muted-foreground">
              Nenhum contrato próximo do vencimento no momento.
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconBell className="h-5 w-5 text-orange-600" />
          Notificações de Vencimento
          <Badge variant="destructive" className="ml-2">
            {contratos.length}
          </Badge>
        </CardTitle>
        <CardDescription>
          Contratos próximos do vencimento que precisam de atenção
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {contratos.map((contrato: any) => {
          const diasRestantes = calcularDiasRestantes(contrato.data_fim)
          const precisaDocumento = contrato.tipo_documento && contrato.tipo_documento !== 'nenhum'
          const documentoEnviado = contrato.data_ultimo_envio_documento
          const urgente = diasRestantes <= 3
          const aviso = diasRestantes <= contrato.dias_aviso_vencimento || 10

          return (
            <Alert
              key={contrato.id}
              variant={urgente ? "destructive" : aviso ? "default" : "default"}
              className="border-l-4"
              style={{
                borderLeftColor: urgente
                  ? 'rgb(220 38 38)'
                  : aviso
                  ? 'rgb(249 115 22)'
                  : 'rgb(156 163 175)',
              }}
            >
              <IconCalendar className="h-4 w-4" />
              <AlertTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span>{contrato.numero_contrato}</span>
                  {urgente && (
                    <Badge variant="destructive" className="text-xs">
                      Urgente
                    </Badge>
                  )}
                </div>
                <Badge variant={urgente ? "destructive" : "outline"}>
                  {diasRestantes} {diasRestantes === 1 ? 'dia' : 'dias'}
                </Badge>
              </AlertTitle>
              <AlertDescription className="space-y-2">
                <div>
                  <p className="font-medium">{contrato.descricao}</p>
                  <p className="text-sm text-muted-foreground">
                    {contrato.empresa?.nome_razao_social || 'Sem empresa'}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Vencimento: {format(new Date(contrato.data_fim), "dd/MM/yyyy", { locale: ptBR })}
                  </p>
                </div>

                {precisaDocumento && (
                  <div className="flex items-center gap-2 p-2 bg-orange-50 dark:bg-orange-950/20 rounded border border-orange-200 dark:border-orange-900">
                    <IconFileText className="h-4 w-4 text-orange-600" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-orange-900 dark:text-orange-100">
                        {contrato.tipo_documento === 'nota_fiscal' ? 'Nota Fiscal' : 'Recibo de Pagamento'}
                      </p>
                      <p className="text-xs text-orange-700 dark:text-orange-300">
                        {documentoEnviado
                          ? `Documento enviado em ${format(new Date(contrato.data_ultimo_envio_documento), "dd/MM/yyyy", { locale: ptBR })}`
                          : 'Documento precisa ser enviado ao cliente'}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-2 border-t">
                  {precisaDocumento && !documentoEnviado && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={marcandoEnviado === contrato.id}
                        >
                          <IconSend className="h-3 w-3 mr-1" />
                          Marcar como Enviado
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Confirmar envio de documento</AlertDialogTitle>
                          <AlertDialogDescription>
                            Você confirma que o documento foi enviado ao cliente? Esta ação registrará a data de envio.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleMarcarEnviado(contrato.id)}
                            className="bg-orange-600 hover:bg-orange-700"
                          >
                            Confirmar Envio
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                  {contrato.documento_url && (
                    <Button
                      size="sm"
                      variant="outline"
                      asChild
                    >
                      <a
                        href={contrato.documento_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <IconFileText className="h-3 w-3 mr-1" />
                        Ver Documento
                      </a>
                    </Button>
                  )}
                </div>
              </AlertDescription>
            </Alert>
          )
        })}
      </CardContent>
    </Card>
  )
}


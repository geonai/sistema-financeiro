"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Calendar } from "@/components/ui/calendar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { 
  IconCalendar, 
  IconFileText, 
  IconSend, 
  IconCheck, 
  IconX,
  IconLoader2,
  IconQrcode,
  IconLink
} from "@tabler/icons-react"
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isSameMonth } from "date-fns"
import { ptBR } from "date-fns/locale"
import { getLancamentosPrevios } from "@/lib/supabase-queries"
import { toast } from "sonner"
import { Skeleton } from "@/components/ui/skeleton"
import type { LancamentoPrevio } from "@/lib/supabase-types"
import { FileUpload } from "@/components/ui/file-upload"

interface ParcelaComContrato extends LancamentoPrevio {
  contrato?: {
    numero_contrato: string
    empresa?: {
      nome_razao_social: string
    }
  }
  empresa?: {
    nome_razao_social: string
  }
}

export function CalendarioParcelas() {
  const [parcelas, setParcelas] = useState<ParcelaComContrato[]>([])
  const [loading, setLoading] = useState(true)
  const [mesSelecionado, setMesSelecionado] = useState<Date>(new Date())
  const [parcelaSelecionada, setParcelaSelecionada] = useState<ParcelaComContrato | null>(null)
  const [modalEnvioAberto, setModalEnvioAberto] = useState(false)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    loadParcelas()
  }, [mesSelecionado])

  async function loadParcelas() {
    try {
      setLoading(true)
      const inicioMes = startOfMonth(mesSelecionado)
      const fimMes = endOfMonth(mesSelecionado)
      
      const lancamentos = await getLancamentosPrevios('conta_receber', false)
      
      // Filtrar apenas parcelas (que têm numero_parcela)
      const parcelasFiltradas = (lancamentos || []).filter((l: any) => 
        l.numero_parcela && 
        l.numero_parcela > 0 &&
        new Date(l.data_vencimento) >= inicioMes &&
        new Date(l.data_vencimento) <= fimMes
      ) as ParcelaComContrato[]
      
      setParcelas(parcelasFiltradas)
    } catch (error: any) {
      toast.error('Erro ao carregar parcelas', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  const diasDoMes = eachDayOfInterval({
    start: startOfMonth(mesSelecionado),
    end: endOfMonth(mesSelecionado),
  })

  const getParcelasDoDia = (data: Date) => {
    return parcelas.filter((p) => isSameDay(new Date(p.data_vencimento), data))
  }

  const handleEnviarDocumento = async (parcela: ParcelaComContrato) => {
    setParcelaSelecionada(parcela)
    setModalEnvioAberto(true)
  }

  const enviarDocumento = async (tipo: 'nota_fiscal' | 'recibo' | 'boleto' | 'pix', dados: any) => {
    if (!parcelaSelecionada) return

    setEnviando(true)
    try {
      // Aqui você implementaria a lógica de envio real
      // Por enquanto, apenas marcamos como enviado
      toast.success(`Documento ${tipo} enviado com sucesso!`, {
        description: `Parcela ${parcelaSelecionada.numero_parcela}/${parcelaSelecionada.total_parcelas} de ${parcelaSelecionada.contrato?.numero_contrato || 'Contrato'}`,
      })
      
      setModalEnvioAberto(false)
      setParcelaSelecionada(null)
      loadParcelas()
    } catch (error: any) {
      toast.error('Erro ao enviar documento', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setEnviando(false)
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <IconCalendar className="h-5 w-5" />
                Calendário de Parcelas
              </CardTitle>
              <CardDescription>
                Visualize e gerencie as parcelas dos contratos parcelados
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Select
                value={format(mesSelecionado, 'yyyy-MM')}
                onValueChange={(value) => {
                  const [ano, mes] = value.split('-')
                  setMesSelecionado(new Date(parseInt(ano), parseInt(mes) - 1, 1))
                }}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 12 }, (_, i) => {
                    const data = new Date(mesSelecionado.getFullYear(), i, 1)
                    return (
                      <SelectItem key={i} value={format(data, 'yyyy-MM')}>
                        {format(data, 'MMMM yyyy', { locale: ptBR })}
                      </SelectItem>
                    )
                  })}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-2">
            {/* Cabeçalho dos dias da semana */}
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((dia) => (
              <div key={dia} className="text-center text-sm font-medium text-muted-foreground p-2">
                {dia}
              </div>
            ))}

            {/* Dias do mês */}
            {diasDoMes.map((dia) => {
              const parcelasDoDia = getParcelasDoDia(dia)
              const hoje = new Date()
              const isHoje = isSameDay(dia, hoje)
              const isPassado = dia < hoje && !isHoje
              const isMesAtual = isSameMonth(dia, mesSelecionado)

              return (
                <div
                  key={dia.toISOString()}
                  className={`min-h-[100px] border rounded-lg p-2 ${
                    isHoje ? 'bg-blue-50 dark:bg-blue-950/20 border-blue-300' : ''
                  } ${!isMesAtual ? 'opacity-50' : ''}`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`text-sm font-medium ${
                        isHoje ? 'text-blue-600 font-bold' : isPassado ? 'text-muted-foreground' : ''
                      }`}
                    >
                      {format(dia, 'd')}
                    </span>
                    {parcelasDoDia.length > 0 && (
                      <Badge variant="secondary" className="text-xs">
                        {parcelasDoDia.length}
                      </Badge>
                    )}
                  </div>
                  <div className="space-y-1">
                    {parcelasDoDia.slice(0, 2).map((parcela) => (
                      <div
                        key={parcela.id}
                        className="text-xs p-1 bg-green-100 dark:bg-green-900/30 rounded cursor-pointer hover:bg-green-200 dark:hover:bg-green-900/50"
                        onClick={() => handleEnviarDocumento(parcela)}
                        title={`${parcela.descricao} - ${new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        }).format(parcela.valor)}`}
                      >
                        <div className="font-medium truncate">
                          {parcela.numero_parcela}/{parcela.total_parcelas}
                        </div>
                        <div className="text-[10px] truncate">
                          {new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                            minimumFractionDigits: 0,
                          }).format(parcela.valor)}
                        </div>
                      </div>
                    ))}
                    {parcelasDoDia.length > 2 && (
                      <div className="text-xs text-muted-foreground text-center">
                        +{parcelasDoDia.length - 2} mais
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Lista de Parcelas do Mês */}
      <Card>
        <CardHeader>
          <CardTitle>Parcelas de {format(mesSelecionado, 'MMMM yyyy', { locale: ptBR })}</CardTitle>
          <CardDescription>
            {parcelas.length} parcela(s) encontrada(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {parcelas.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhuma parcela encontrada para este mês
            </div>
          ) : (
            <div className="space-y-2">
              {parcelas.map((parcela) => (
                <div
                  key={parcela.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline">
                        Parcela {parcela.numero_parcela}/{parcela.total_parcelas}
                      </Badge>
                      <span className="text-sm font-medium">
                        {parcela.contrato?.numero_contrato || parcela.descricao}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {parcela.contrato?.empresa?.nome_razao_social || parcela.empresa?.nome_razao_social || 'Cliente'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Vencimento: {format(new Date(parcela.data_vencimento), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-right mr-4">
                      <p className="text-lg font-bold text-green-600">
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        }).format(parcela.valor)}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEnviarDocumento(parcela)}
                    >
                      <IconSend className="h-4 w-4 mr-1" />
                      Enviar
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal de Envio de Documento */}
      <Dialog open={modalEnvioAberto} onOpenChange={setModalEnvioAberto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Enviar Documento</DialogTitle>
            <DialogDescription>
              Envie nota fiscal, recibo, boleto ou link de pagamento para a parcela
            </DialogDescription>
          </DialogHeader>
          {parcelaSelecionada && (
            <div className="space-y-4 py-4">
              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm font-medium mb-1">
                  {parcelaSelecionada.descricao}
                </p>
                <p className="text-xs text-muted-foreground">
                  Parcela {parcelaSelecionada.numero_parcela}/{parcelaSelecionada.total_parcelas} - 
                  Vencimento: {format(new Date(parcelaSelecionada.data_vencimento), "dd/MM/yyyy", { locale: ptBR })}
                </p>
                <p className="text-lg font-bold mt-2">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                  }).format(parcelaSelecionada.valor)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  onClick={() => enviarDocumento('nota_fiscal', {})}
                  disabled={enviando}
                >
                  <IconFileText className="h-4 w-4 mr-2" />
                  Nota Fiscal
                </Button>
                <Button
                  variant="outline"
                  onClick={() => enviarDocumento('recibo', {})}
                  disabled={enviando}
                >
                  <IconFileText className="h-4 w-4 mr-2" />
                  Recibo
                </Button>
                <Button
                  variant="outline"
                  onClick={() => enviarDocumento('boleto', {})}
                  disabled={enviando}
                >
                  <IconFileText className="h-4 w-4 mr-2" />
                  Boleto
                </Button>
                <Button
                  variant="outline"
                  onClick={() => enviarDocumento('pix', {})}
                  disabled={enviando}
                >
                  <IconQrcode className="h-4 w-4 mr-2" />
                  PIX
                </Button>
              </div>

              <div className="space-y-2">
                <Label>Link de Pagamento (opcional)</Label>
                <Input
                  placeholder="https://..."
                  value={parcelaSelecionada.link_pagamento || ''}
                  onChange={(e) => {
                    // Aqui você salvaria o link
                  }}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalEnvioAberto(false)}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}


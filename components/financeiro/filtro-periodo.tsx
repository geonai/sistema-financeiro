'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { IconCalendar } from '@tabler/icons-react'
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, startOfYear, endOfYear, subMonths, addMonths } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export type TipoPeriodo = 'mes' | 'semana' | 'quinzena' | 'trimestre' | 'semestre' | 'ano' | 'personalizado'

export interface PeriodoSelecionado {
  tipo: TipoPeriodo
  dataInicio: Date
  dataFim: Date
  label: string
}

interface FiltroPeriodoProps {
  value?: PeriodoSelecionado
  onChange?: (periodo: PeriodoSelecionado) => void
  className?: string
}

export function FiltroPeriodo({ value, onChange, className }: FiltroPeriodoProps) {
  const [tipoPeriodo, setTipoPeriodo] = useState<TipoPeriodo>(value?.tipo || 'mes')
  const [dataInicio, setDataInicio] = useState<Date>(value?.dataInicio || startOfMonth(new Date()))
  const [dataFim, setDataFim] = useState<Date>(value?.dataFim || endOfMonth(new Date()))
  const [mesSelecionado, setMesSelecionado] = useState<string>(format(new Date(), 'yyyy-MM'))
  const [anoSelecionado, setAnoSelecionado] = useState<string>(format(new Date(), 'yyyy'))

  const calcularPeriodo = (tipo: TipoPeriodo, mesAno?: string, ano?: string): PeriodoSelecionado => {
    let inicio: Date
    let fim: Date
    let label: string

    const hoje = new Date()
    const mes = mesAno ? new Date(mesAno + '-01') : hoje
    const anoNum = ano ? parseInt(ano) : hoje.getFullYear()

    switch (tipo) {
      case 'mes':
        inicio = startOfMonth(mes)
        fim = endOfMonth(mes)
        label = format(inicio, 'MMMM yyyy', { locale: ptBR })
        break

      case 'semana':
        inicio = startOfWeek(hoje, { weekStartsOn: 1 })
        fim = endOfWeek(hoje, { weekStartsOn: 1 })
        label = `${format(inicio, 'dd/MM', { locale: ptBR })} - ${format(fim, 'dd/MM/yyyy', { locale: ptBR })}`
        break

      case 'quinzena':
        const dia = hoje.getDate()
        if (dia <= 15) {
          inicio = new Date(hoje.getFullYear(), hoje.getMonth(), 1)
          fim = new Date(hoje.getFullYear(), hoje.getMonth(), 15)
        } else {
          inicio = new Date(hoje.getFullYear(), hoje.getMonth(), 16)
          fim = endOfMonth(hoje)
        }
        label = `${format(inicio, 'dd/MM', { locale: ptBR })} - ${format(fim, 'dd/MM/yyyy', { locale: ptBR })}`
        break

      case 'trimestre':
        const trimestre = Math.floor(hoje.getMonth() / 3)
        inicio = new Date(anoNum, trimestre * 3, 1)
        fim = new Date(anoNum, (trimestre + 1) * 3, 0)
        label = `${trimestre + 1}º Trimestre ${anoNum}`
        break

      case 'semestre':
        const semestre = hoje.getMonth() < 6 ? 0 : 1
        inicio = new Date(anoNum, semestre * 6, 1)
        fim = new Date(anoNum, (semestre + 1) * 6, 0)
        label = `${semestre + 1}º Semestre ${anoNum}`
        break

      case 'ano':
        inicio = startOfYear(new Date(anoNum, 0, 1))
        fim = endOfYear(new Date(anoNum, 0, 1))
        label = `Ano ${anoNum}`
        break

      case 'personalizado':
        inicio = dataInicio
        fim = dataFim
        label = `${format(inicio, 'dd/MM/yyyy', { locale: ptBR })} - ${format(fim, 'dd/MM/yyyy', { locale: ptBR })}`
        break

      default:
        inicio = startOfMonth(hoje)
        fim = endOfMonth(hoje)
        label = format(inicio, 'MMMM yyyy', { locale: ptBR })
    }

    return { tipo, dataInicio: inicio, dataFim: fim, label }
  }

  const handleTipoChange = (novoTipo: TipoPeriodo) => {
    setTipoPeriodo(novoTipo)
    const novoPeriodo = calcularPeriodo(novoTipo, mesSelecionado, anoSelecionado)
    onChange?.(novoPeriodo)
  }

  const handleMesChange = (novoMes: string) => {
    setMesSelecionado(novoMes)
    const novoPeriodo = calcularPeriodo(tipoPeriodo, novoMes, anoSelecionado)
    onChange?.(novoPeriodo)
  }

  const handleAnoChange = (novoAno: string) => {
    setAnoSelecionado(novoAno)
    const novoPeriodo = calcularPeriodo(tipoPeriodo, mesSelecionado, novoAno)
    onChange?.(novoPeriodo)
  }

  const handleDataInicioChange = (data: Date | undefined) => {
    if (data) {
      setDataInicio(data)
      const novoPeriodo = calcularPeriodo('personalizado')
      novoPeriodo.dataInicio = data
      novoPeriodo.dataFim = dataFim
      novoPeriodo.label = `${format(data, 'dd/MM/yyyy', { locale: ptBR })} - ${format(dataFim, 'dd/MM/yyyy', { locale: ptBR })}`
      onChange?.(novoPeriodo)
    }
  }

  const handleDataFimChange = (data: Date | undefined) => {
    if (data) {
      setDataFim(data)
      const novoPeriodo = calcularPeriodo('personalizado')
      novoPeriodo.dataInicio = dataInicio
      novoPeriodo.dataFim = data
      novoPeriodo.label = `${format(dataInicio, 'dd/MM/yyyy', { locale: ptBR })} - ${format(data, 'dd/MM/yyyy', { locale: ptBR })}`
      onChange?.(novoPeriodo)
    }
  }

  return (
    <div className={`flex flex-wrap gap-4 ${className}`}>
      <Select value={tipoPeriodo} onValueChange={handleTipoChange}>
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Tipo de período" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="mes">Mês</SelectItem>
          <SelectItem value="semana">Semana</SelectItem>
          <SelectItem value="quinzena">Quinzena</SelectItem>
          <SelectItem value="trimestre">Trimestre</SelectItem>
          <SelectItem value="semestre">Semestre</SelectItem>
          <SelectItem value="ano">Ano</SelectItem>
          <SelectItem value="personalizado">Personalizado</SelectItem>
        </SelectContent>
      </Select>

      {tipoPeriodo === 'mes' && (
        <Select value={mesSelecionado} onValueChange={handleMesChange}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Selecione o mês" />
          </SelectTrigger>
          <SelectContent>
            {Array.from({ length: 12 }, (_, i) => {
              const date = new Date()
              date.setMonth(date.getMonth() - i)
              const value = format(date, 'yyyy-MM')
              const label = format(date, 'MMMM yyyy', { locale: ptBR })
              return (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              )
            })}
          </SelectContent>
        </Select>
      )}

      {(tipoPeriodo === 'trimestre' || tipoPeriodo === 'semestre' || tipoPeriodo === 'ano') && (
        <Select value={anoSelecionado} onValueChange={handleAnoChange}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="Ano" />
          </SelectTrigger>
          <SelectContent>
            {Array.from({ length: 5 }, (_, i) => {
              const ano = new Date().getFullYear() - i
              return (
                <SelectItem key={ano.toString()} value={ano.toString()}>
                  {ano}
                </SelectItem>
              )
            })}
          </SelectContent>
        </Select>
      )}

      {tipoPeriodo === 'personalizado' && (
        <>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-[200px] justify-start text-left font-normal">
                <IconCalendar className="mr-2 h-4 w-4" />
                {format(dataInicio, 'dd/MM/yyyy', { locale: ptBR })}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={dataInicio}
                onSelect={handleDataInicioChange}
                initialFocus
                locale={ptBR}
              />
            </PopoverContent>
          </Popover>

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-[200px] justify-start text-left font-normal">
                <IconCalendar className="mr-2 h-4 w-4" />
                {format(dataFim, 'dd/MM/yyyy', { locale: ptBR })}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={dataFim}
                onSelect={handleDataFimChange}
                initialFocus
                locale={ptBR}
              />
            </PopoverContent>
          </Popover>
        </>
      )}

      {value && (
        <div className="flex items-center text-sm text-muted-foreground">
          Período: {value.label}
        </div>
      )}
    </div>
  )
}


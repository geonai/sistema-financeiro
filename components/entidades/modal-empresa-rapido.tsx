'use client'

import * as React from 'react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { createEmpresa } from '@/lib/supabase-queries'
import { toast } from 'sonner'
import type { Empresa } from '@/lib/supabase-types'

const empresaRapidaSchema = z.object({
  nome_razao_social: z.string().min(1, 'Nome/Razão Social é obrigatório'),
  nome_fantasia: z.string().optional(),
  cnpj: z.string().optional(),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  telefone: z.string().optional(),
})

type EmpresaRapidaFormData = z.infer<typeof empresaRapidaSchema>

interface ModalEmpresaRapidoProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: (empresa: Empresa) => void
  tipoEntidade?: 'cliente' | 'fornecedor' | 'funcionario' | 'empresa_propria'
}

export function ModalEmpresaRapido({
  open,
  onOpenChange,
  onSuccess,
  tipoEntidade = 'cliente',
}: ModalEmpresaRapidoProps) {
  const [loading, setLoading] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<EmpresaRapidaFormData>({
    resolver: zodResolver(empresaRapidaSchema),
    defaultValues: {
      nome_razao_social: '',
      nome_fantasia: '',
      cnpj: '',
      email: '',
      telefone: '',
    },
  })

  const onSubmit = async (data: EmpresaRapidaFormData) => {
    try {
      setLoading(true)
      const empresa = await createEmpresa({
        nome_razao_social: data.nome_razao_social,
        nome_fantasia: data.nome_fantasia || undefined,
        cnpj: data.cnpj || undefined,
        email: data.email || undefined,
        telefone: data.telefone || undefined,
        tipo_entidade: tipoEntidade,
        ativo: true,
      })

      toast.success('Cliente criado com sucesso!')
      reset()
      onSuccess(empresa)
      onOpenChange(false)
    } catch (error: any) {
      toast.error('Erro ao criar cliente', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Criar Novo Cliente</DialogTitle>
          <DialogDescription>
            Preencha os dados básicos do cliente. Você poderá editar informações completas depois.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="nome_razao_social">
                Nome/Razão Social *
              </Label>
              <Input
                id="nome_razao_social"
                {...register('nome_razao_social')}
                placeholder="Nome completo ou Razão Social"
              />
              {errors.nome_razao_social && (
                <p className="text-sm text-destructive">
                  {errors.nome_razao_social.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="nome_fantasia">Nome Fantasia</Label>
              <Input
                id="nome_fantasia"
                {...register('nome_fantasia')}
                placeholder="Nome fantasia (opcional)"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cnpj">CNPJ/CPF</Label>
                <Input
                  id="cnpj"
                  {...register('cnpj')}
                  placeholder="00.000.000/0000-00"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="telefone">Telefone</Label>
                <Input
                  id="telefone"
                  {...register('telefone')}
                  placeholder="(00) 00000-0000"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                {...register('email')}
                placeholder="email@exemplo.com"
              />
              {errors.email && (
                <p className="text-sm text-destructive">{errors.email.message}</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                reset()
                onOpenChange(false)
              }}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Criando...' : 'Criar Cliente'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}


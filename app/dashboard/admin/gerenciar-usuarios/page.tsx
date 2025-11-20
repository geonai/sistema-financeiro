'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { IconPlus, IconLoader2, IconEdit, IconTrash } from '@tabler/icons-react'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { toast } from 'sonner'
import { getAllPerfis, createPerfilUsuario, updatePerfilUsuario, getPerfilUsuario } from '@/lib/supabase-queries'
import type { PerfilUsuario, UserRole } from '@/lib/supabase-types'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'

const perfilSchema = z.object({
  user_id: z.string().min(1, 'ID do usuário é obrigatório'),
  role: z.enum(['admin', 'comprador', 'vendedor', 'financeiro', 'visualizador']),
  is_socio: z.boolean().default(false),
  ativo: z.boolean().default(true),
})

type PerfilFormData = z.infer<typeof perfilSchema>

export default function GerenciarUsuariosPage() {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [perfis, setPerfis] = useState<PerfilUsuario[]>([])
  const [perfilEditando, setPerfilEditando] = useState<PerfilUsuario | null>(null)
  const [userIdInput, setUserIdInput] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm<PerfilFormData>({
    resolver: zodResolver(perfilSchema),
    defaultValues: {
      role: 'visualizador',
      is_socio: false,
      ativo: true,
    },
  })

  const role = watch('role')
  const isSocio = watch('is_socio')

  useEffect(() => {
    loadPerfis()
  }, [])

  async function loadPerfis() {
    try {
      setLoading(true)
      const data = await getAllPerfis()
      setPerfis(data)
    } catch (error: any) {
      toast.error('Erro ao carregar perfis', {
        description: error.message,
      })
    } finally {
      setLoading(false)
    }
  }

  const onSubmit = async (data: PerfilFormData) => {
    try {
      if (perfilEditando) {
        await updatePerfilUsuario(perfilEditando.user_id, data)
        toast.success('Perfil atualizado com sucesso!')
      } else {
        await createPerfilUsuario(data)
        toast.success('Perfil criado com sucesso!')
      }
      setOpen(false)
      reset()
      setPerfilEditando(null)
      setUserIdInput('')
      loadPerfis()
    } catch (error: any) {
      toast.error('Erro ao salvar perfil', {
        description: error.message,
      })
    }
  }

  const handleEdit = (perfil: PerfilUsuario) => {
    setPerfilEditando(perfil)
    setUserIdInput(perfil.user_id)
    setValue('user_id', perfil.user_id)
    setValue('role', perfil.role)
    setValue('is_socio', perfil.is_socio)
    setValue('ativo', perfil.ativo)
    setOpen(true)
  }

  const handleNew = () => {
    setPerfilEditando(null)
    setUserIdInput('')
    reset()
    setOpen(true)
  }

  const getRoleBadgeColor = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return 'destructive'
      case 'comprador':
        return 'default'
      case 'vendedor':
        return 'secondary'
      case 'financeiro':
        return 'outline'
      case 'visualizador':
        return 'outline'
      default:
        return 'outline'
    }
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Admin', href: '/dashboard/admin' },
          { label: 'Gerenciar Usuários' },
        ]}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gerenciar Usuários</h1>
          <p className="text-muted-foreground">
            Gerencie perfis, roles e permissões dos usuários do sistema
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleNew}>
              <IconPlus className="mr-2 h-4 w-4" />
              Novo Perfil
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>
                {perfilEditando ? 'Editar Perfil' : 'Novo Perfil'}
              </DialogTitle>
              <DialogDescription>
                {perfilEditando
                  ? 'Atualize as informações do perfil do usuário'
                  : 'Crie um novo perfil de usuário com role e permissões'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="user_id">ID do Usuário (UUID)</Label>
                <Input
                  id="user_id"
                  {...register('user_id')}
                  value={userIdInput}
                  onChange={(e) => {
                    setUserIdInput(e.target.value)
                    setValue('user_id', e.target.value)
                  }}
                  placeholder="00000000-0000-0000-0000-000000000000"
                  disabled={!!perfilEditando}
                />
                {errors.user_id && (
                  <p className="text-sm text-destructive">{errors.user_id.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <Select
                  value={role}
                  onValueChange={(value) => setValue('role', value as UserRole)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="comprador">Comprador</SelectItem>
                    <SelectItem value="vendedor">Vendedor</SelectItem>
                    <SelectItem value="financeiro">Financeiro</SelectItem>
                    <SelectItem value="visualizador">Visualizador</SelectItem>
                  </SelectContent>
                </Select>
                {errors.role && (
                  <p className="text-sm text-destructive">{errors.role.message}</p>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="is_socio"
                  checked={isSocio}
                  onCheckedChange={(checked) => setValue('is_socio', checked === true)}
                />
                <Label htmlFor="is_socio" className="cursor-pointer">
                  É Sócio (pode aprovar compras)
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="ativo"
                  checked={watch('ativo')}
                  onCheckedChange={(checked) => setValue('ativo', checked === true)}
                />
                <Label htmlFor="ativo" className="cursor-pointer">
                  Ativo
                </Label>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setOpen(false)
                    reset()
                    setPerfilEditando(null)
                    setUserIdInput('')
                  }}
                >
                  Cancelar
                </Button>
                <Button type="submit">Salvar</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Perfis de Usuários</CardTitle>
          <CardDescription>
            Lista de todos os perfis cadastrados no sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID do Usuário</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Sócio</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {perfis.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      Nenhum perfil cadastrado
                    </TableCell>
                  </TableRow>
                ) : (
                  perfis.map((perfil) => (
                    <TableRow key={perfil.id}>
                      <TableCell className="font-mono text-xs">
                        {perfil.user_id.substring(0, 8)}...
                      </TableCell>
                      <TableCell>
                        <Badge variant={getRoleBadgeColor(perfil.role)}>
                          {perfil.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {perfil.is_socio ? (
                          <Badge variant="default">Sim</Badge>
                        ) : (
                          <span className="text-muted-foreground">Não</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {perfil.ativo ? (
                          <Badge variant="default">Ativo</Badge>
                        ) : (
                          <Badge variant="secondary">Inativo</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(perfil)}
                        >
                          <IconEdit className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}


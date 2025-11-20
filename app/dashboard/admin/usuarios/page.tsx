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
import { Badge } from '@/components/ui/badge'
import { IconPlus, IconEdit, IconLoader2, IconShield, IconUser } from '@tabler/icons-react'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { useRoles } from '@/hooks/use-roles'
import { getPerfisUsuarios, updatePerfilUsuario, createPerfilUsuario } from '@/lib/supabase-queries'
import { toast } from 'sonner'
import { Skeleton } from '@/components/ui/skeleton'
import { useRouter } from 'next/navigation'

type UserRole = 'admin' | 'comprador' | 'vendedor' | 'financeiro' | 'visualizador'

interface PerfilUsuario {
  id: string
  user_id: string
  role: UserRole
  is_socio: boolean
  ativo: boolean
  data_criacao: string
  data_atualizacao: string
  auth_users?: {
    id: string
    email: string
  }
}

export default function GerenciarUsuariosPage() {
  const router = useRouter()
  const { isAdmin, loading: loadingRole } = useRoles()
  const [perfis, setPerfis] = useState<PerfilUsuario[]>([])
  const [loading, setLoading] = useState(true)
  const [openModal, setOpenModal] = useState(false)
  const [editingPerfil, setEditingPerfil] = useState<PerfilUsuario | null>(null)
  const [formData, setFormData] = useState({
    user_id: '',
    role: 'visualizador' as UserRole,
    is_socio: false,
    ativo: true,
  })

  useEffect(() => {
    if (!loadingRole) {
      if (!isAdmin()) {
        toast.error('Acesso negado: apenas administradores podem gerenciar usuários')
        router.push('/dashboard')
        return
      }
      loadPerfis()
    }
  }, [loadingRole, isAdmin, router])

  async function loadPerfis() {
    try {
      setLoading(true)
      const data = await getPerfisUsuarios()
      setPerfis(data || [])
    } catch (error: any) {
      console.error('Erro ao carregar perfis:', error)
      toast.error('Erro ao carregar perfis de usuários', {
        description: error.message,
      })
    } finally {
      setLoading(false)
    }
  }

  function openEditModal(perfil: PerfilUsuario) {
    setEditingPerfil(perfil)
    setFormData({
      user_id: perfil.user_id,
      role: perfil.role,
      is_socio: perfil.is_socio,
      ativo: perfil.ativo,
    })
    setOpenModal(true)
  }

  function openCreateModal() {
    setEditingPerfil(null)
    setFormData({
      user_id: '',
      role: 'visualizador',
      is_socio: false,
      ativo: true,
    })
    setOpenModal(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    try {
      if (editingPerfil) {
        await updatePerfilUsuario(editingPerfil.user_id, {
          role: formData.role,
          is_socio: formData.is_socio,
          ativo: formData.ativo,
        })
        toast.success('Perfil atualizado com sucesso!')
      } else {
        if (!formData.user_id) {
          toast.error('ID do usuário é obrigatório')
          return
        }
        await createPerfilUsuario(formData.user_id, {
          role: formData.role,
          is_socio: formData.is_socio,
          ativo: formData.ativo,
        })
        toast.success('Perfil criado com sucesso!')
      }
      setOpenModal(false)
      loadPerfis()
    } catch (error: any) {
      console.error('Erro ao salvar perfil:', error)
      toast.error('Erro ao salvar perfil', {
        description: error.message,
      })
    }
  }

  function getRoleBadgeColor(role: UserRole) {
    switch (role) {
      case 'admin':
        return 'bg-red-500'
      case 'comprador':
        return 'bg-blue-500'
      case 'vendedor':
        return 'bg-green-500'
      case 'financeiro':
        return 'bg-purple-500'
      default:
        return 'bg-gray-500'
    }
  }

  if (loadingRole) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Admin', href: '/dashboard/admin' },
          { label: 'Usuários' },
        ]}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gerenciar Usuários</h1>
          <p className="text-muted-foreground">
            Gerencie roles e permissões dos usuários do sistema
          </p>
        </div>
        <Dialog open={openModal} onOpenChange={setOpenModal}>
          <DialogTrigger asChild>
            <Button onClick={openCreateModal}>
              <IconPlus className="mr-2 h-4 w-4" />
              Novo Perfil
            </Button>
          </DialogTrigger>
          <DialogContent>
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>
                  {editingPerfil ? 'Editar Perfil' : 'Criar Perfil'}
                </DialogTitle>
                <DialogDescription>
                  {editingPerfil
                    ? 'Atualize as informações do perfil do usuário'
                    : 'Crie um novo perfil para um usuário'}
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="user_id">ID do Usuário (UUID)</Label>
                  <Input
                    id="user_id"
                    value={formData.user_id}
                    onChange={(e) => setFormData({ ...formData, user_id: e.target.value })}
                    disabled={!!editingPerfil}
                    placeholder="00000000-0000-0000-0000-000000000000"
                    required
                  />
                  {editingPerfil && (
                    <p className="text-xs text-muted-foreground">
                      Email: {editingPerfil.auth_users?.email || 'N/A'}
                    </p>
                  )}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="role">Role</Label>
                  <Select
                    value={formData.role}
                    onValueChange={(value) =>
                      setFormData({ ...formData, role: value as UserRole })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="comprador">Comprador</SelectItem>
                      <SelectItem value="vendedor">Vendedor</SelectItem>
                      <SelectItem value="financeiro">Financeiro</SelectItem>
                      <SelectItem value="visualizador">Visualizador</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="is_socio"
                    checked={formData.is_socio}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, is_socio: checked as boolean })
                    }
                  />
                  <Label htmlFor="is_socio" className="cursor-pointer">
                    É Sócio
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="ativo"
                    checked={formData.ativo}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, ativo: checked as boolean })
                    }
                  />
                  <Label htmlFor="ativo" className="cursor-pointer">
                    Ativo
                  </Label>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpenModal(false)}>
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
            Lista de todos os perfis de usuários cadastrados no sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : perfis.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum perfil encontrado
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Usuário</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Sócio</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Criado em</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {perfis.map((perfil) => (
                  <TableRow key={perfil.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {perfil.role === 'admin' ? (
                          <IconShield className="h-4 w-4 text-red-500" />
                        ) : (
                          <IconUser className="h-4 w-4 text-gray-500" />
                        )}
                        <div>
                          <div className="font-medium">
                            {perfil.auth_users?.email || perfil.user_id.substring(0, 8) + '...'}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {perfil.user_id}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getRoleBadgeColor(perfil.role)}>
                        {perfil.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {perfil.is_socio ? (
                        <Badge variant="outline" className="border-green-500 text-green-700">
                          Sim
                        </Badge>
                      ) : (
                        <Badge variant="outline">Não</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {perfil.ativo ? (
                        <Badge className="bg-green-500">Ativo</Badge>
                      ) : (
                        <Badge variant="destructive">Inativo</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {new Date(perfil.data_criacao).toLocaleDateString('pt-BR')}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditModal(perfil)}
                      >
                        <IconEdit className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}


'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { IconLoader2 } from '@tabler/icons-react'

const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres'),
})

type LoginFormData = z.infer<typeof loginSchema>

export default function LoginPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  // Listener para detectar quando a sessão é estabelecida
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session) {
        console.log('Auth state changed: SIGNED_IN', { userId: session.user?.id })
        // Aguardar um pouco para garantir que os cookies sejam salvos
        await new Promise(resolve => setTimeout(resolve, 500))
        // Redirecionar para o dashboard
        window.location.href = '/dashboard'
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const onSubmit = async (data: LoginFormData) => {
    setLoading(true)
    try {
      console.log('Iniciando login para:', data.email)
      
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      })

      if (error) {
        console.error('Erro no login:', error)
        toast.error('Erro ao fazer login', {
          description: error.message,
        })
        setLoading(false)
        return
      }

      console.log('Login resposta:', {
        hasUser: !!authData.user,
        hasSession: !!authData.session,
        userId: authData.user?.id
      })

      if (authData.user && authData.session) {
        console.log('Login bem-sucedido, sessão criada')
        
        toast.success('Login realizado com sucesso!', {
          description: 'Redirecionando para o dashboard...',
        })
        
        // O onAuthStateChange vai detectar a mudança e redirecionar
        // Mas vamos garantir o redirecionamento também aqui após um delay
        setTimeout(async () => {
          const { data: { session } } = await supabase.auth.getSession()
          if (session) {
            console.log('Redirecionando para dashboard...')
            window.location.href = '/dashboard'
          } else {
            console.error('Sessão não encontrada após login')
            toast.error('Erro ao estabelecer sessão', {
              description: 'A sessão não foi persistida. Tente novamente.',
            })
            setLoading(false)
          }
        }, 800)
      } else if (authData.user && !authData.session) {
        console.warn('Usuário criado mas sem sessão - email não confirmado?')
        // Usuário pode precisar confirmar o email primeiro
        toast.warning('Confirme seu email', {
          description: 'Por favor, verifique seu email e confirme sua conta antes de fazer login.',
        })
        setLoading(false)
      } else {
        console.error('Login retornou sem usuário e sem sessão')
        toast.error('Erro ao fazer login', {
          description: 'Não foi possível criar a sessão. Tente novamente.',
        })
        setLoading(false)
      }
    } catch (error: any) {
      console.error('Erro inesperado no login:', error)
      toast.error('Erro inesperado', {
        description: error?.message || 'Ocorreu um erro ao fazer login. Tente novamente.',
      })
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">
            Sistema Financeiro
          </CardTitle>
          <CardDescription className="text-center">
            Faça login para acessar sua conta
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="seu@email.com"
                {...register('email')}
                disabled={loading}
              />
              {errors.email && (
                <p className="text-sm text-destructive">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Senha</Label>
                <Link
                  href="/auth/forgot-password"
                  className="text-sm text-primary hover:underline"
                >
                  Esqueceu a senha?
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                {...register('password')}
                disabled={loading}
              />
              {errors.password && (
                <p className="text-sm text-destructive">{errors.password.message}</p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={loading}
            >
              {loading ? (
                <>
                  <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                  Entrando...
                </>
              ) : (
                'Entrar'
              )}
            </Button>
          </form>

          <div className="mt-4 text-center text-sm">
            <span className="text-muted-foreground">Não tem uma conta? </span>
            <Link href="/auth/register" className="text-primary hover:underline">
              Cadastre-se
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}


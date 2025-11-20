'use client'

import { useState } from 'react'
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
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp'
import { toast } from 'sonner'
import { IconLoader2, IconMail, IconLock } from '@tabler/icons-react'

const forgotPasswordSchema = z.object({
  email: z.string().email('Email inválido'),
})

const resetPasswordSchema = z.object({
  password: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres'),
  confirmPassword: z.string().min(6, 'Confirmação de senha é obrigatória'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'As senhas não coincidem',
  path: ['confirmPassword'],
})

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>
type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>

export default function ForgotPasswordPage() {
  const router = useRouter()
  const [step, setStep] = useState<'email' | 'otp' | 'reset'>('email')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [emailSent, setEmailSent] = useState(false)

  const emailForm = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
  })

  const resetForm = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
  })

  // Passo 1: Verificar se email existe ANTES de enviar código OTP
  const handleRequestReset = async (data: ForgotPasswordFormData) => {
    setLoading(true)
    try {
      // PRIMEIRO: Verificar se o email está cadastrado
      // Tentamos fazer signIn com senha incorreta para verificar se o email existe
      // Se retornar erro de "Invalid login credentials" genérico, pode existir
      // Se retornar erro específico de "User not found", não existe
      const { error: checkError } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: 'VERIFICACAO_EMAIL_NAO_EXISTE_12345!@#$%ABCDE', // Senha fictícia
      })

      // Analisar o erro para determinar se o email existe
      if (checkError) {
        const errorMsg = checkError.message.toLowerCase()
        
        // Se o erro for específico de usuário não encontrado
        if (errorMsg.includes('user not found') || 
            errorMsg.includes('email not found') ||
            errorMsg.includes('no user found') ||
            errorMsg.includes('email does not exist') ||
            (errorMsg.includes('invalid') && errorMsg.includes('email') && !errorMsg.includes('credentials'))) {
          toast.error('Usuário não encontrado', {
            description: 'Este email não está cadastrado no sistema. Verifique o email digitado.',
          })
          setLoading(false)
          return
        }
        
        // Se for "Invalid login credentials" genérico, significa que o email existe
        // (mas a senha está errada, o que é esperado)
        // Continuamos para enviar o código OTP
      }

      // SEGUNDO: Se chegou aqui, o email existe - enviar código OTP
      const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
        redirectTo: `${window.location.origin}/auth/forgot-password?step=reset&email=${encodeURIComponent(data.email)}`,
      })

      if (error) {
        toast.error('Erro ao solicitar recuperação', {
          description: error.message,
        })
        setLoading(false)
        return
      }

      // Se chegou aqui, o código foi enviado com sucesso
      setEmail(data.email)
      setEmailSent(true)
      setStep('otp')
      toast.success('Email enviado!', {
        description: 'Verifique seu email para o código OTP de 8 dígitos.',
      })
    } catch (error: any) {
      // Verificar se é erro de email não encontrado
      const errorMessage = error?.message?.toLowerCase() || ''
      
      if (errorMessage.includes('user not found') || 
          errorMessage.includes('email not found') ||
          errorMessage.includes('no user found') ||
          errorMessage.includes('email does not exist')) {
        toast.error('Usuário não encontrado', {
          description: 'Este email não está cadastrado no sistema. Verifique o email digitado.',
        })
      } else {
        toast.error('Erro inesperado', {
          description: error?.message || 'Ocorreu um erro ao solicitar recuperação. Tente novamente.',
        })
      }
    } finally {
      setLoading(false)
    }
  }

  // Passo 2: Verificar OTP
  const handleVerifyOTP = async () => {
    if (otp.length !== 8) {
      toast.error('Código inválido', {
        description: 'Por favor, insira o código de 8 dígitos.',
      })
      return
    }

    setLoading(true)
    try {
      // Tentar verificar com type 'recovery' (padrão para recuperação de senha)
      let verificationResult = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: 'recovery',
      })

      // Se falhar com 'recovery', tentar com 'email' (tipo alternativo)
      if (verificationResult.error) {
        verificationResult = await supabase.auth.verifyOtp({
          email,
          token: otp,
          type: 'email',
        })
      }

      // Se ainda falhar, tentar com 'signup' (pode ser usado em alguns casos)
      if (verificationResult.error && verificationResult.error.message.includes('token')) {
        verificationResult = await supabase.auth.verifyOtp({
          email,
          token: otp,
          type: 'signup',
        })
      }

      const { data, error } = verificationResult

      if (error) {
        toast.error('Código inválido', {
          description: error.message || 'O código inserido está incorreto ou expirou. Verifique e tente novamente.',
        })
        return
      }

      if (data?.user) {
        toast.success('Código verificado com sucesso!', {
          description: 'Agora você pode definir uma nova senha.',
        })
        setStep('reset')
      }
    } catch (error: any) {
      toast.error('Erro inesperado', {
        description: error?.message || 'Ocorreu um erro ao verificar o código. Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  // Passo 3: Redefinir senha
  const handleResetPassword = async (data: ResetPasswordFormData) => {
    setLoading(true)
    try {
      const { error } = await supabase.auth.updateUser({
        password: data.password,
      })

      if (error) {
        toast.error('Erro ao redefinir senha', {
          description: error.message,
        })
        return
      }

      toast.success('Senha redefinida com sucesso!', {
        description: 'Redirecionando para o login...',
      })
      
      setTimeout(() => {
        router.push('/auth/login')
      }, 2000)
    } catch (error) {
      toast.error('Erro inesperado', {
        description: 'Ocorreu um erro ao redefinir a senha. Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleResendOTP = async () => {
    setResending(true)
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/forgot-password?step=reset&email=${encodeURIComponent(email)}`,
      })

      if (error) {
        toast.error('Erro ao reenviar código', {
          description: error.message,
        })
        return
      }

      setEmailSent(true)
      toast.success('Código reenviado!', {
        description: 'Verifique seu email para o novo código OTP.',
      })
      
      setTimeout(() => setEmailSent(false), 3000)
    } catch (error) {
      toast.error('Erro inesperado', {
        description: 'Não foi possível reenviar o código. Tente novamente.',
      })
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            {step === 'email' && <IconMail className="h-6 w-6 text-primary" />}
            {step === 'otp' && <IconMail className="h-6 w-6 text-primary" />}
            {step === 'reset' && <IconLock className="h-6 w-6 text-primary" />}
          </div>
          <CardTitle className="text-2xl font-bold">
            {step === 'email' && 'Esqueceu sua senha?'}
            {step === 'otp' && 'Verificar Código'}
            {step === 'reset' && 'Nova Senha'}
          </CardTitle>
          <CardDescription>
            {step === 'email' && 'Digite seu email para receber um código de recuperação'}
            {step === 'otp' && `Insira o código de 8 dígitos enviado para ${email}`}
            {step === 'reset' && 'Defina uma nova senha para sua conta'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Passo 1: Solicitar reset */}
          {step === 'email' && (
            <form onSubmit={emailForm.handleSubmit(handleRequestReset)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="seu@email.com"
                  {...emailForm.register('email')}
                  disabled={loading}
                />
                {emailForm.formState.errors.email && (
                  <p className="text-sm text-destructive">
                    {emailForm.formState.errors.email.message}
                  </p>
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
                    Enviando...
                  </>
                ) : (
                  'Enviar Código'
                )}
              </Button>

              <div className="text-center text-sm">
                <Link href="/auth/login" className="text-primary hover:underline">
                  Voltar para login
                </Link>
              </div>
            </form>
          )}

          {/* Passo 2: Verificar OTP */}
          {step === 'otp' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="otp" className="text-center w-full block">
                  Código OTP
                </Label>
                <div className="flex justify-center">
                  <InputOTP
                    maxLength={8}
                    value={otp}
                    onChange={(value) => setOtp(value)}
                    disabled={loading}
                  >
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                      <InputOTPSlot index={6} />
                      <InputOTPSlot index={7} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>
              </div>

              <Button
                onClick={handleVerifyOTP}
                className="w-full"
                disabled={loading || otp.length !== 8}
              >
                {loading ? (
                  <>
                    <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verificando...
                  </>
                ) : (
                  'Verificar Código'
                )}
              </Button>

              <div className="text-center space-y-2">
                <p className="text-sm text-muted-foreground">
                  Não recebeu o código?
                </p>
                <Button
                  variant="ghost"
                  onClick={handleResendOTP}
                  disabled={resending || emailSent}
                  className="w-full"
                >
                  {resending ? (
                    <>
                      <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                      Reenviando...
                    </>
                  ) : emailSent ? (
                    'Email Enviado!'
                  ) : (
                    'Reenviar Código'
                  )}
                </Button>
              </div>

              <div className="pt-4 border-t text-center text-sm">
                <Link href="/auth/login" className="text-primary hover:underline">
                  Voltar para login
                </Link>
              </div>
            </div>
          )}

          {/* Passo 3: Redefinir senha */}
          {step === 'reset' && (
            <form onSubmit={resetForm.handleSubmit(handleResetPassword)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">Nova Senha</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  {...resetForm.register('password')}
                  disabled={loading}
                />
                {resetForm.formState.errors.password && (
                  <p className="text-sm text-destructive">
                    {resetForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirmar Nova Senha</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  {...resetForm.register('confirmPassword')}
                  disabled={loading}
                />
                {resetForm.formState.errors.confirmPassword && (
                  <p className="text-sm text-destructive">
                    {resetForm.formState.errors.confirmPassword.message}
                  </p>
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
                    Redefinindo...
                  </>
                ) : (
                  'Redefinir Senha'
                )}
              </Button>

              <div className="text-center text-sm">
                <Link href="/auth/login" className="text-primary hover:underline">
                  Voltar para login
                </Link>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}


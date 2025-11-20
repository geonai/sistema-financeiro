'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp'
import { toast } from 'sonner'
import { IconLoader2, IconMail } from '@tabler/icons-react'

function VerifyOTPContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const email = searchParams.get('email') || ''
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [emailSent, setEmailSent] = useState(false)

  useEffect(() => {
    if (!email) {
      toast.error('Email não encontrado', {
        description: 'Por favor, faça o cadastro novamente.',
      })
      router.push('/auth/register')
    }
  }, [email, router])

  const handleVerify = async () => {
    if (otp.length !== 8) {
      toast.error('Código inválido', {
        description: 'Por favor, insira o código de 8 dígitos.',
      })
      return
    }

    setLoading(true)
    try {
      // Tentar verificar com type 'signup' (padrão para cadastro)
      let verificationResult = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: 'signup',
      })

      // Se falhar com 'signup', tentar com 'email' (tipo alternativo)
      if (verificationResult.error && verificationResult.error.message.includes('token')) {
        verificationResult = await supabase.auth.verifyOtp({
          email,
          token: otp,
          type: 'email',
        })
      }

      // Se ainda falhar, tentar com 'magiclink' (outro tipo possível)
      if (verificationResult.error && verificationResult.error.message.includes('token')) {
        verificationResult = await supabase.auth.verifyOtp({
          email,
          token: otp,
          type: 'magiclink',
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
        toast.success('Conta verificada com sucesso!', {
          description: 'Redirecionando para o dashboard...',
        })
        router.push('/dashboard')
        router.refresh()
      }
    } catch (error: any) {
      toast.error('Erro inesperado', {
        description: error?.message || 'Ocorreu um erro ao verificar o código. Tente novamente.',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    setResending(true)
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/verify-otp`,
        },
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
            <IconMail className="h-6 w-6 text-primary" />
          </div>
          <CardTitle className="text-2xl font-bold">
            Verificar Email
          </CardTitle>
          <CardDescription>
            Insira o código de 8 dígitos enviado para
          </CardDescription>
          <CardDescription className="font-medium text-foreground">
            {email}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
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
            onClick={handleVerify}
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
              onClick={handleResend}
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
        </CardContent>
      </Card>
    </div>
  )
}

export default function VerifyOTPPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex items-center justify-center">
              <IconLoader2 className="h-6 w-6 animate-spin" />
            </div>
          </CardContent>
        </Card>
      </div>
    }>
      <VerifyOTPContent />
    </Suspense>
  )
}


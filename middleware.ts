import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value,
            ...options,
          })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({
            name,
            value,
            ...options,
          })
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value: '',
            ...options,
          })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({
            name,
            value: '',
            ...options,
          })
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Proteger rotas do dashboard
  if (request.nextUrl.pathname.startsWith('/dashboard')) {
    if (!user) {
      return NextResponse.redirect(new URL('/auth/login', request.url))
    }

    // Verificar permissões para rotas administrativas
    if (request.nextUrl.pathname.startsWith('/dashboard/admin')) {
      try {
        const { data: perfil } = await supabase
          .from('perfis_usuario')
          .select('role')
          .eq('user_id', user.id)
          .eq('ativo', true)
          .single()

        if (!perfil || perfil.role !== 'admin') {
          return NextResponse.redirect(new URL('/dashboard', request.url))
        }
      } catch (error) {
        // Se não encontrar perfil, redirecionar (usuário sem perfil não pode acessar admin)
        return NextResponse.redirect(new URL('/dashboard', request.url))
      }
    }
  }

  // Redirecionar usuários autenticados que tentam acessar páginas de auth
  if (request.nextUrl.pathname.startsWith('/auth') && user) {
    // Permitir acesso a verify-otp e forgot-password mesmo se autenticado
    if (request.nextUrl.pathname !== '/auth/verify-otp' && 
        !request.nextUrl.pathname.startsWith('/auth/forgot-password')) {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
  }

  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}


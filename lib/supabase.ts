import { createBrowserClient } from '@supabase/ssr'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

// Cliente Supabase para uso no cliente (browser)
// Usa createBrowserClient do @supabase/ssr para gerenciar cookies corretamente
export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey)

// Função helper para obter o cliente Supabase no servidor (mantida para compatibilidade)
export function createServerClient() {
  const { createClient } = require('@supabase/supabase-js')
  return createClient(supabaseUrl, supabaseAnonKey)
}


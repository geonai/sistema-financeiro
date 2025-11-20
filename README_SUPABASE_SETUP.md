# ✅ Configuração do Supabase - Concluída

## 📋 O que foi configurado:

### 1. **Dependências**
- ✅ Instalado `@supabase/supabase-js` via npm

### 2. **Variáveis de Ambiente**
- ✅ Criado arquivo `.env.local` com:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 3. **Cliente Supabase**
- ✅ Criado `lib/supabase.ts` com:
  - Cliente inicializado para uso no browser
  - Função helper para uso no servidor

### 4. **Funções de Acesso aos Dados**
- ✅ Criado `lib/supabase-queries.ts` com funções para:
  - **Empresas**: `getEmpresas`, `getEmpresaById`, `createEmpresa`, `updateEmpresa`, `deleteEmpresa`
  - **Centros de Custo**: `getCentrosCusto`, `createCentroCusto`
  - **Categorias Financeiras**: `getCategoriasFinanceiras`, `createCategoriaFinanceira`
  - **Lançamentos Prévios**: `getLancamentosPrevios`, `getLancamentosVencendo`, `createLancamentoPrevio`, `updateLancamentoPrevio`
  - **Contratos**: `getContratos`, `createContrato`
  - **Contas Bancárias**: `getContasBancarias`, `createContaBancaria`
  - **Metas Financeiras**: `getMetasFinanceiras`, `createMetaFinanceira`
  - **Views e Funções**: `getContasDia`, `calcularIndicadoresPeriodo`, `calcularDrePeriodo`

### 5. **Tipos TypeScript**
- ✅ Arquivo `lib/supabase-types.ts` já contém os tipos principais

---

## 🚀 Como usar:

### Exemplo: Buscar empresas

```typescript
import { getEmpresas } from '@/lib/supabase-queries'

// No componente ou página
const empresas = await getEmpresas('cliente') // ou 'fornecedor', 'funcionario', etc.
```

### Exemplo: Criar empresa

```typescript
import { createEmpresa } from '@/lib/supabase-queries'

const novaEmpresa = await createEmpresa({
  nome_razao_social: 'Empresa ABC Ltda',
  tipo_entidade: 'cliente',
  cnpj: '12.345.678/0001-90',
  email: 'contato@empresa.com',
  telefone: '(11) 99999-9999',
  ativo: true,
})
```

### Exemplo: Buscar lançamentos do dia

```typescript
import { getContasDia } from '@/lib/supabase-queries'

const contasHoje = await getContasDia()
```

---

## ⚠️ IMPORTANTE - Próximos Passos:

### 1. **Autenticação**
Antes de usar as funções que dependem de `user_id`, é necessário:

```typescript
import { supabase } from '@/lib/supabase'

// Login
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'usuario@email.com',
  password: 'senha123'
})

// Cadastro
const { data, error } = await supabase.auth.signUp({
  email: 'usuario@email.com',
  password: 'senha123'
})
```

### 2. **Substituir Dados Mock**
Agora você pode começar a substituir os dados estáticos nas páginas:

**Exemplo em `app/dashboard/entidades/page.tsx`:**
```typescript
'use client'

import { useEffect, useState } from 'react'
import { getEmpresas } from '@/lib/supabase-queries'
import type { Empresa } from '@/lib/supabase-types'

export default function EntidadesPage() {
  const [empresas, setEmpresas] = useState<Empresa[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadData() {
      try {
        const data = await getEmpresas()
        setEmpresas(data)
      } catch (error) {
        console.error('Erro ao carregar empresas:', error)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  if (loading) return <div>Carregando...</div>

  return (
    <div>
      {/* Renderizar empresas */}
    </div>
  )
}
```

### 3. **Tratamento de Erros**
Adicione tratamento de erros em todas as chamadas:

```typescript
try {
  const data = await getEmpresas()
} catch (error) {
  console.error('Erro:', error)
  // Mostrar toast de erro
}
```

### 4. **Estados de Loading**
Implemente estados de loading durante as operações:

```typescript
const [loading, setLoading] = useState(false)

async function handleSave() {
  setLoading(true)
  try {
    await createEmpresa(data)
    // Sucesso
  } catch (error) {
    // Erro
  } finally {
    setLoading(false)
  }
}
```

---

## 📁 Estrutura de Arquivos Criada:

```
lib/
  ├── supabase.ts          # Cliente Supabase inicializado
  ├── supabase-queries.ts  # Funções de acesso aos dados
  └── supabase-types.ts    # Tipos TypeScript (já existia)

.env.local                 # Variáveis de ambiente (não commitado)
.gitignore                # Atualizado para ignorar .env.local
```

---

## 🔗 Links Úteis:

- [Documentação Supabase JS](https://supabase.com/docs/reference/javascript/introduction)
- [Row Level Security (RLS)](https://supabase.com/docs/guides/auth/row-level-security)
- [Supabase Auth](https://supabase.com/docs/guides/auth)

---

## ✨ Status:

✅ **Banco configurado e conectado!**  
✅ **Cliente Supabase instalado e configurado!**  
✅ **Funções de acesso aos dados criadas!**  
⏳ **Aguardando implementação de autenticação**  
⏳ **Aguardando substituição de dados mock nas páginas**

---

**Última atualização:** 2024-11-14


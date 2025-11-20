-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Parte 1: Tabelas de Entidades
-- ============================================

-- Tabela de Empresas (Clientes, Fornecedores, Funcionários)
CREATE TABLE IF NOT EXISTS empresas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  nome_razao_social TEXT NOT NULL,
  nome_fantasia TEXT,
  cnpj TEXT,
  tipo_entidade TEXT NOT NULL CHECK (tipo_entidade IN ('cliente', 'fornecedor', 'funcionario', 'empresa_propria')),
  email TEXT,
  telefone TEXT,
  endereco JSONB,
  observacoes TEXT,
  ativo BOOLEAN DEFAULT true,
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, cnpj) WHERE cnpj IS NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_empresas_user_tipo ON empresas(user_id, tipo_entidade);
CREATE INDEX IF NOT EXISTS idx_empresas_ativo ON empresas(ativo) WHERE ativo = true;

-- Tabela de Centros de Custo
CREATE TABLE IF NOT EXISTS centros_custo (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  nome TEXT NOT NULL,
  codigo TEXT,
  tipo TEXT NOT NULL CHECK (tipo IN ('cliente', 'fornecedor', 'funcionario', 'empresa', 'projeto', 'obra')),
  empresa_id UUID REFERENCES empresas(id) ON DELETE SET NULL,
  descricao TEXT,
  ativo BOOLEAN DEFAULT true,
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, codigo) WHERE codigo IS NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_centros_custo_user ON centros_custo(user_id);
CREATE INDEX IF NOT EXISTS idx_centros_custo_tipo ON centros_custo(tipo);

-- Tabela de Categorias Financeiras Empresariais
CREATE TABLE IF NOT EXISTS categorias_financeiras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  nome TEXT NOT NULL,
  icone TEXT DEFAULT '📌',
  cor TEXT DEFAULT '#2563eb',
  tipo_financeiro TEXT NOT NULL CHECK (tipo_financeiro IN (
    'custo_fixo',
    'custo_variavel',
    'despesa_fixa',
    'despesa_variavel',
    'faturamento',
    'aporte_financeiro',
    'retirada_socios'
  )),
  grupo_despesa TEXT CHECK (grupo_despesa IN ('G1', 'Diagonal', 'outros')),
  descricao TEXT,
  ativo BOOLEAN DEFAULT true,
  padrao BOOLEAN DEFAULT false,
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_categorias_user_tipo ON categorias_financeiras(user_id, tipo_financeiro);

-- Row Level Security
ALTER TABLE empresas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "empresas_own" ON empresas;
CREATE POLICY "empresas_own" ON empresas
  FOR ALL USING (auth.uid() = user_id);

ALTER TABLE centros_custo ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "centros_custo_own" ON centros_custo;
CREATE POLICY "centros_custo_own" ON centros_custo
  FOR ALL USING (auth.uid() = user_id);

ALTER TABLE categorias_financeiras ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "categorias_financeiras_own" ON categorias_financeiras;
CREATE POLICY "categorias_financeiras_own" ON categorias_financeiras
  FOR ALL USING (auth.uid() = user_id);

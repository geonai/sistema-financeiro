-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Parte 2: Contratos e Lançamentos
-- ============================================

-- Tabela de Contratos e Serviços
CREATE TABLE IF NOT EXISTS contratos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  numero_contrato TEXT NOT NULL,
  empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  centro_custo_id UUID REFERENCES centros_custo(id) ON DELETE SET NULL,
  tipo_contrato TEXT NOT NULL CHECK (tipo_contrato IN ('servico', 'venda', 'locacao', 'outros')),
  descricao TEXT NOT NULL,
  valor_total NUMERIC(15,2) NOT NULL,
  valor_pago NUMERIC(15,2) DEFAULT 0,
  data_inicio DATE NOT NULL,
  data_fim DATE,
  status TEXT DEFAULT 'ativo' CHECK (status IN ('ativo', 'pausado', 'encerrado', 'cancelado')),
  observacoes TEXT,
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, numero_contrato)
);

CREATE INDEX IF NOT EXISTS idx_contratos_empresa ON contratos(empresa_id);
CREATE INDEX IF NOT EXISTS idx_contratos_status ON contratos(status);

-- Tabela de Lançamentos Prévios (Contas a Pagar/Receber)
CREATE TABLE IF NOT EXISTS lancamentos_previos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  tipo_lancamento TEXT NOT NULL CHECK (tipo_lancamento IN ('conta_pagar', 'conta_receber')),
  contrato_id UUID REFERENCES contratos(id) ON DELETE SET NULL,
  empresa_id UUID REFERENCES empresas(id) ON DELETE SET NULL,
  centro_custo_id UUID REFERENCES centros_custo(id) ON DELETE SET NULL,
  categoria_id UUID REFERENCES categorias_financeiras(id) ON DELETE SET NULL,
  descricao TEXT NOT NULL,
  valor NUMERIC(15,2) NOT NULL,
  data_vencimento DATE NOT NULL,
  data_pagamento DATE,
  realizado BOOLEAN DEFAULT false,
  pagamento_empresa_propria BOOLEAN DEFAULT true,
  empresa_pagadora_id UUID REFERENCES empresas(id) ON DELETE SET NULL,
  observacoes TEXT,
  recorrente BOOLEAN DEFAULT false,
  recorrente_id UUID REFERENCES lancamentos_previos(id) ON DELETE SET NULL,
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lancamentos_tipo ON lancamentos_previos(tipo_lancamento);
CREATE INDEX IF NOT EXISTS idx_lancamentos_vencimento ON lancamentos_previos(data_vencimento);
CREATE INDEX IF NOT EXISTS idx_lancamentos_realizado ON lancamentos_previos(realizado);
CREATE INDEX IF NOT EXISTS idx_lancamentos_empresa ON lancamentos_previos(empresa_id);

-- Tabela de Projetos/Obras
CREATE TABLE IF NOT EXISTS projetos_obras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  nome TEXT NOT NULL,
  codigo TEXT,
  empresa_cliente_id UUID REFERENCES empresas(id) ON DELETE SET NULL,
  centro_custo_id UUID REFERENCES centros_custo(id) ON DELETE SET NULL,
  descricao TEXT,
  data_inicio DATE,
  data_fim DATE,
  valor_orcado NUMERIC(15,2),
  valor_realizado NUMERIC(15,2) DEFAULT 0,
  status TEXT DEFAULT 'em_andamento' CHECK (status IN ('planejado', 'em_andamento', 'pausado', 'concluido', 'cancelado')),
  observacoes TEXT,
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_projetos_user ON projetos_obras(user_id);
CREATE INDEX IF NOT EXISTS idx_projetos_cliente ON projetos_obras(empresa_cliente_id);
CREATE INDEX IF NOT EXISTS idx_projetos_status ON projetos_obras(status);

-- Row Level Security
ALTER TABLE contratos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "contratos_own" ON contratos;
CREATE POLICY "contratos_own" ON contratos
  FOR ALL USING (auth.uid() = user_id);

ALTER TABLE lancamentos_previos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "lancamentos_previos_own" ON lancamentos_previos;
CREATE POLICY "lancamentos_previos_own" ON lancamentos_previos
  FOR ALL USING (auth.uid() = user_id);

ALTER TABLE projetos_obras ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "projetos_obras_own" ON projetos_obras;
CREATE POLICY "projetos_obras_own" ON projetos_obras
  FOR ALL USING (auth.uid() = user_id);

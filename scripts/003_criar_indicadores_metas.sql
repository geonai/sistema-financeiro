-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Parte 3: Indicadores e Metas
-- ============================================

-- Tabela de Metas Financeiras
CREATE TABLE IF NOT EXISTS metas_financeiras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  tipo_meta TEXT NOT NULL CHECK (tipo_meta IN ('diaria', 'mensal', 'quinzenal', 'anual')),
  periodo_referencia TEXT NOT NULL,
  valor_meta NUMERIC(15,2) NOT NULL,
  categoria_id UUID REFERENCES categorias_financeiras(id) ON DELETE SET NULL,
  centro_custo_id UUID REFERENCES centros_custo(id) ON DELETE SET NULL,
  descricao TEXT,
  ativo BOOLEAN DEFAULT true,
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_metas_user_periodo ON metas_financeiras(user_id, periodo_referencia);
CREATE INDEX IF NOT EXISTS idx_metas_tipo ON metas_financeiras(tipo_meta);

-- Tabela de Indicadores Financeiros
CREATE TABLE IF NOT EXISTS indicadores_financeiros (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  periodo_referencia TEXT NOT NULL,
  receita_total NUMERIC(15,2) DEFAULT 0,
  custo_fixo_total NUMERIC(15,2) DEFAULT 0,
  custo_variavel_total NUMERIC(15,2) DEFAULT 0,
  despesa_fixa_total NUMERIC(15,2) DEFAULT 0,
  despesa_variavel_total NUMERIC(15,2) DEFAULT 0,
  lucro_bruto NUMERIC(15,2) DEFAULT 0,
  lucro_liquido NUMERIC(15,2) DEFAULT 0,
  margem_lucro_bruta NUMERIC(5,2) DEFAULT 0,
  margem_lucro_liquida NUMERIC(5,2) DEFAULT 0,
  rentabilidade NUMERIC(5,2) DEFAULT 0,
  data_calculo TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, periodo_referencia)
);

CREATE INDEX IF NOT EXISTS idx_indicadores_user_periodo ON indicadores_financeiros(user_id, periodo_referencia);

-- Row Level Security
ALTER TABLE metas_financeiras ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "metas_financeiras_own" ON metas_financeiras;
CREATE POLICY "metas_financeiras_own" ON metas_financeiras
  FOR ALL USING (auth.uid() = user_id);

ALTER TABLE indicadores_financeiros ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "indicadores_financeiros_own" ON indicadores_financeiros;
CREATE POLICY "indicadores_financeiros_own" ON indicadores_financeiros
  FOR ALL USING (auth.uid() = user_id);

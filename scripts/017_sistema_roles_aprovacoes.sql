-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Script 017: Sistema de Roles e Aprovações
-- ============================================

-- Tabela de Perfis de Usuário
CREATE TABLE IF NOT EXISTS perfis_usuario (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'comprador', 'vendedor', 'financeiro', 'visualizador')),
  is_socio BOOLEAN DEFAULT false,
  ativo BOOLEAN DEFAULT true,
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_perfis_user ON perfis_usuario(user_id);
CREATE INDEX IF NOT EXISTS idx_perfis_role ON perfis_usuario(role);
CREATE INDEX IF NOT EXISTS idx_perfis_socio ON perfis_usuario(is_socio) WHERE is_socio = true;

-- Tabela de Configurações do Sistema
CREATE TABLE IF NOT EXISTS configuracoes_sistema (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  chave TEXT NOT NULL,
  valor JSONB NOT NULL,
  descricao TEXT,
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, chave)
);

CREATE INDEX IF NOT EXISTS idx_config_user ON configuracoes_sistema(user_id);

-- Tabela de Aprovações de Compra
CREATE TABLE IF NOT EXISTS aprovacoes_compra (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_compra_id UUID NOT NULL REFERENCES pedidos_compra(id) ON DELETE CASCADE,
  usuario_id UUID NOT NULL,
  aprovado BOOLEAN NOT NULL,
  data_aprovacao TIMESTAMPTZ DEFAULT NOW(),
  observacoes TEXT,
  data_criacao TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_aprovacoes_compra_pedido ON aprovacoes_compra(pedido_compra_id);
CREATE INDEX IF NOT EXISTS idx_aprovacoes_compra_usuario ON aprovacoes_compra(usuario_id);

-- Tabela de Aprovações de Cotação
CREATE TABLE IF NOT EXISTS aprovacoes_cotacao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cotacao_id UUID NOT NULL REFERENCES cotacoes(id) ON DELETE CASCADE,
  usuario_id UUID NOT NULL,
  aprovado BOOLEAN NOT NULL,
  data_aprovacao TIMESTAMPTZ DEFAULT NOW(),
  observacoes TEXT,
  data_criacao TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_aprovacoes_cotacao_cotacao ON aprovacoes_cotacao(cotacao_id);
CREATE INDEX IF NOT EXISTS idx_aprovacoes_cotacao_usuario ON aprovacoes_cotacao(usuario_id);

-- Adicionar campos em cotacoes para múltiplos arquivos e aprovação
ALTER TABLE cotacoes
ADD COLUMN IF NOT EXISTS requer_aprovacao BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS arquivos_cotacao JSONB DEFAULT '[]'::JSONB;

-- Função para verificar se uma compra foi aprovada por 2 sócios
CREATE OR REPLACE FUNCTION verificar_aprovacao_compra(p_pedido_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_count_socios INTEGER;
  v_count_aprovacoes INTEGER;
BEGIN
  -- Contar quantos sócios existem
  SELECT COUNT(*) INTO v_count_socios
  FROM perfis_usuario
  WHERE is_socio = true AND ativo = true;
  
  -- Se não há sócios, não requer aprovação
  IF v_count_socios = 0 THEN
    RETURN true;
  END IF;
  
  -- Contar aprovações de sócios para este pedido
  SELECT COUNT(*) INTO v_count_aprovacoes
  FROM aprovacoes_compra ac
  INNER JOIN perfis_usuario pu ON ac.usuario_id = pu.user_id
  WHERE ac.pedido_compra_id = p_pedido_id
    AND ac.aprovado = true
    AND pu.is_socio = true
    AND pu.ativo = true;
  
  -- Retorna true se pelo menos 2 sócios aprovaram
  RETURN v_count_aprovacoes >= 2;
END;
$$ LANGUAGE plpgsql;

-- Função para verificar se uma cotação requer aprovação
CREATE OR REPLACE FUNCTION verificar_requer_aprovacao_cotacao(p_cotacao_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_valor_total NUMERIC;
  v_valor_limite NUMERIC;
  v_config JSONB;
BEGIN
  -- Buscar valor total da cotação
  SELECT valor_total INTO v_valor_total
  FROM cotacoes
  WHERE id = p_cotacao_id;
  
  -- Buscar valor limite de aprovação nas configurações
  SELECT valor INTO v_config
  FROM configuracoes_sistema
  WHERE chave = 'valor_limite_aprovacao'
  LIMIT 1;
  
  -- Se não há configuração, usar padrão de R$ 50
  IF v_config IS NULL THEN
    v_valor_limite := 50.00;
  ELSE
    v_valor_limite := (v_config->>'valor')::NUMERIC;
  END IF;
  
  -- Retorna true se valor total > limite
  RETURN COALESCE(v_valor_total, 0) > v_valor_limite;
END;
$$ LANGUAGE plpgsql;

-- Trigger para atualizar data_atualizacao
DROP TRIGGER IF EXISTS perfis_usuario_updated_at ON perfis_usuario;
CREATE TRIGGER perfis_usuario_updated_at
  BEFORE UPDATE ON perfis_usuario
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS configuracoes_sistema_updated_at ON configuracoes_sistema;
CREATE TRIGGER configuracoes_sistema_updated_at
  BEFORE UPDATE ON configuracoes_sistema
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- Row Level Security
ALTER TABLE perfis_usuario ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "perfis_usuario_own" ON perfis_usuario;
CREATE POLICY "perfis_usuario_own" ON perfis_usuario
  FOR ALL USING (auth.uid() = user_id);

-- Admin pode ver todos os perfis
DROP POLICY IF EXISTS "perfis_usuario_admin" ON perfis_usuario;
CREATE POLICY "perfis_usuario_admin" ON perfis_usuario
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM perfis_usuario
      WHERE user_id = auth.uid() AND role = 'admin' AND ativo = true
    )
  );

ALTER TABLE configuracoes_sistema ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "configuracoes_sistema_own" ON configuracoes_sistema;
CREATE POLICY "configuracoes_sistema_own" ON configuracoes_sistema
  FOR ALL USING (auth.uid() = user_id);

ALTER TABLE aprovacoes_compra ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "aprovacoes_compra_own" ON aprovacoes_compra;
CREATE POLICY "aprovacoes_compra_own" ON aprovacoes_compra
  FOR ALL USING (
    usuario_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM perfis_usuario
      WHERE user_id = auth.uid() AND role = 'admin' AND ativo = true
    )
  );

ALTER TABLE aprovacoes_cotacao ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "aprovacoes_cotacao_own" ON aprovacoes_cotacao;
CREATE POLICY "aprovacoes_cotacao_own" ON aprovacoes_cotacao
  FOR ALL USING (
    usuario_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM perfis_usuario
      WHERE user_id = auth.uid() AND role = 'admin' AND ativo = true
    )
  );

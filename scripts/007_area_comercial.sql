-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Parte 7: Área Comercial
-- ============================================

-- Tabela de Contatos
CREATE TABLE IF NOT EXISTS contatos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  nome TEXT NOT NULL,
  empresa TEXT,
  cargo TEXT,
  email TEXT,
  telefone TEXT,
  whatsapp TEXT,
  endereco JSONB,
  observacoes TEXT,
  tags TEXT[],
  ativo BOOLEAN DEFAULT true,
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Solicitações de Campo
CREATE TABLE IF NOT EXISTS solicitacoes_campo (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  contato_id UUID REFERENCES contatos(id) ON DELETE SET NULL,
  empresa_nome TEXT NOT NULL,
  descricao TEXT NOT NULL,
  audio_url TEXT,
  transcricao TEXT,
  status TEXT DEFAULT 'pendente' CHECK (status IN ('pendente', 'em_cotacao', 'cotado', 'cancelado')),
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Cotações
CREATE TABLE IF NOT EXISTS cotacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  solicitacao_id UUID REFERENCES solicitacoes_campo(id) ON DELETE CASCADE,
  fornecedor_id UUID REFERENCES empresas(id) ON DELETE SET NULL,
  arquivo_url TEXT,
  itens JSONB NOT NULL DEFAULT '[]',
  valor_total NUMERIC(15,2) DEFAULT 0,
  prazo_entrega TEXT,
  condicoes_pagamento TEXT,
  observacoes TEXT,
  status TEXT DEFAULT 'pendente' CHECK (status IN ('pendente', 'aprovada', 'rejeitada')),
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Precificação
CREATE TABLE IF NOT EXISTS precificacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  cotacao_id UUID REFERENCES cotacoes(id) ON DELETE CASCADE,
  itens JSONB NOT NULL DEFAULT '[]',
  taxa_vendedor NUMERIC(5,2) DEFAULT 5.00,
  taxa_imposto NUMERIC(5,2) DEFAULT 15.00,
  margem_lucro NUMERIC(5,2) DEFAULT 30.00,
  valor_custo_total NUMERIC(15,2) DEFAULT 0,
  valor_venda_total NUMERIC(15,2) DEFAULT 0,
  margem_contribuicao NUMERIC(15,2) DEFAULT 0,
  observacoes TEXT,
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de Propostas Comerciais
CREATE TABLE IF NOT EXISTS propostas_comerciais (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  precificacao_id UUID REFERENCES precificacoes(id) ON DELETE CASCADE,
  contato_id UUID REFERENCES contatos(id) ON DELETE SET NULL,
  numero_proposta TEXT NOT NULL,
  titulo TEXT NOT NULL,
  descricao TEXT,
  itens JSONB NOT NULL DEFAULT '[]',
  valor_total NUMERIC(15,2) NOT NULL,
  validade_dias INTEGER DEFAULT 15,
  condicoes_pagamento TEXT,
  observacoes TEXT,
  status TEXT DEFAULT 'rascunho' CHECK (status IN ('rascunho', 'enviada_aprovacao', 'aprovada', 'enviada_cliente', 'aceita', 'rejeitada', 'cancelada')),
  pdf_url TEXT,
  data_envio TIMESTAMPTZ,
  data_resposta TIMESTAMPTZ,
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, numero_proposta)
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_contatos_user ON contatos(user_id);
CREATE INDEX IF NOT EXISTS idx_contatos_tags ON contatos USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_solicitacoes_user ON solicitacoes_campo(user_id);
CREATE INDEX IF NOT EXISTS idx_solicitacoes_status ON solicitacoes_campo(status);
CREATE INDEX IF NOT EXISTS idx_cotacoes_user ON cotacoes(user_id);
CREATE INDEX IF NOT EXISTS idx_cotacoes_solicitacao ON cotacoes(solicitacao_id);
CREATE INDEX IF NOT EXISTS idx_precificacoes_user ON precificacoes(user_id);
CREATE INDEX IF NOT EXISTS idx_precificacoes_cotacao ON precificacoes(cotacao_id);
CREATE INDEX IF NOT EXISTS idx_propostas_user ON propostas_comerciais(user_id);
CREATE INDEX IF NOT EXISTS idx_propostas_status ON propostas_comerciais(status);

-- RLS
ALTER TABLE contatos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "contatos_own" ON contatos;
CREATE POLICY "contatos_own" ON contatos FOR ALL USING (auth.uid() = user_id);

ALTER TABLE solicitacoes_campo ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "solicitacoes_campo_own" ON solicitacoes_campo;
CREATE POLICY "solicitacoes_campo_own" ON solicitacoes_campo FOR ALL USING (auth.uid() = user_id);

ALTER TABLE cotacoes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "cotacoes_own" ON cotacoes;
CREATE POLICY "cotacoes_own" ON cotacoes FOR ALL USING (auth.uid() = user_id);

ALTER TABLE precificacoes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "precificacoes_own" ON precificacoes;
CREATE POLICY "precificacoes_own" ON precificacoes FOR ALL USING (auth.uid() = user_id);

ALTER TABLE propostas_comerciais ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "propostas_comerciais_own" ON propostas_comerciais;
CREATE POLICY "propostas_comerciais_own" ON propostas_comerciais FOR ALL USING (auth.uid() = user_id);

-- Triggers
DROP TRIGGER IF EXISTS contatos_updated_at ON contatos;
CREATE TRIGGER contatos_updated_at BEFORE UPDATE ON contatos
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS solicitacoes_campo_updated_at ON solicitacoes_campo;
CREATE TRIGGER solicitacoes_campo_updated_at BEFORE UPDATE ON solicitacoes_campo
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS cotacoes_updated_at ON cotacoes;
CREATE TRIGGER cotacoes_updated_at BEFORE UPDATE ON cotacoes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS precificacoes_updated_at ON precificacoes;
CREATE TRIGGER precificacoes_updated_at BEFORE UPDATE ON precificacoes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS propostas_comerciais_updated_at ON propostas_comerciais;
CREATE TRIGGER propostas_comerciais_updated_at BEFORE UPDATE ON propostas_comerciais
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

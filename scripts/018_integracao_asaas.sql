-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Script 018: Integração Asaas
-- ============================================

-- Tabela de Cobranças Asaas
CREATE TABLE IF NOT EXISTS cobrancas_asaas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  lancamento_id UUID REFERENCES lancamentos_previos(id) ON DELETE CASCADE,
  asaas_id TEXT NOT NULL,
  tipo_pagamento TEXT NOT NULL CHECK (tipo_pagamento IN ('boleto', 'pix', 'cartao_credito', 'link_pagamento')),
  url_boleto TEXT,
  qr_code_pix TEXT,
  link_pagamento TEXT,
  status TEXT DEFAULT 'pendente' CHECK (status IN ('pendente', 'confirmado', 'vencido', 'cancelado')),
  data_vencimento DATE NOT NULL,
  valor NUMERIC(15,2) NOT NULL,
  observacoes TEXT,
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cobrancas_asaas_lancamento ON cobrancas_asaas(lancamento_id);
CREATE INDEX IF NOT EXISTS idx_cobrancas_asaas_asaas_id ON cobrancas_asaas(asaas_id);
CREATE INDEX IF NOT EXISTS idx_cobrancas_asaas_status ON cobrancas_asaas(status);
CREATE INDEX IF NOT EXISTS idx_cobrancas_asaas_user ON cobrancas_asaas(user_id);

-- Adicionar campo metodo_pagamento em contratos
ALTER TABLE contratos
ADD COLUMN IF NOT EXISTS metodo_pagamento TEXT CHECK (metodo_pagamento IN ('boleto', 'pix', 'cartao_credito', 'link_pagamento', 'transferencia'));

-- Trigger para atualizar data_atualizacao
DROP TRIGGER IF EXISTS cobrancas_asaas_updated_at ON cobrancas_asaas;
CREATE TRIGGER cobrancas_asaas_updated_at
  BEFORE UPDATE ON cobrancas_asaas
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- Row Level Security
ALTER TABLE cobrancas_asaas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "cobrancas_asaas_own" ON cobrancas_asaas;
CREATE POLICY "cobrancas_asaas_own" ON cobrancas_asaas
  FOR ALL USING (auth.uid() = user_id);


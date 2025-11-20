-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Parte 8: Transações Realizadas e Movimentações
-- ============================================

-- Tabela de Transações Realizadas (DRE Real)
CREATE TABLE IF NOT EXISTS transacoes_realizadas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  lancamento_previo_id UUID REFERENCES lancamentos_previos(id) ON DELETE SET NULL,
  tipo_transacao TEXT NOT NULL CHECK (tipo_transacao IN ('receita', 'custo_fixo', 'custo_variavel', 'despesa_fixa', 'despesa_variavel', 'aporte', 'retirada')),
  empresa_id UUID REFERENCES empresas(id) ON DELETE SET NULL,
  centro_custo_id UUID REFERENCES centros_custo(id) ON DELETE SET NULL,
  categoria_id UUID NOT NULL REFERENCES categorias_financeiras(id) ON DELETE RESTRICT,
  conta_bancaria_id UUID REFERENCES contas_bancarias(id) ON DELETE SET NULL,
  descricao TEXT NOT NULL,
  valor NUMERIC(15,2) NOT NULL,
  data_transacao DATE NOT NULL,
  forma_pagamento TEXT CHECK (forma_pagamento IN ('dinheiro', 'transferencia', 'pix', 'cartao_credito', 'cartao_debito', 'boleto', 'cheque', 'outros')),
  numero_documento TEXT,
  comprovante_url TEXT,
  observacoes TEXT,
  tags TEXT[],
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transacoes_user ON transacoes_realizadas(user_id);
CREATE INDEX IF NOT EXISTS idx_transacoes_tipo ON transacoes_realizadas(tipo_transacao);
CREATE INDEX IF NOT EXISTS idx_transacoes_data ON transacoes_realizadas(data_transacao);
CREATE INDEX IF NOT EXISTS idx_transacoes_conta ON transacoes_realizadas(conta_bancaria_id);
CREATE INDEX IF NOT EXISTS idx_transacoes_empresa ON transacoes_realizadas(empresa_id);
CREATE INDEX IF NOT EXISTS idx_transacoes_categoria ON transacoes_realizadas(categoria_id);
CREATE INDEX IF NOT EXISTS idx_transacoes_tags ON transacoes_realizadas USING GIN(tags);

-- Tabela de Anexos de Transações
CREATE TABLE IF NOT EXISTS transacoes_anexos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  transacao_id UUID NOT NULL REFERENCES transacoes_realizadas(id) ON DELETE CASCADE,
  tipo_arquivo TEXT NOT NULL,
  arquivo_url TEXT NOT NULL,
  arquivo_nome TEXT NOT NULL,
  tamanho_bytes BIGINT,
  data_upload TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_anexos_transacao ON transacoes_anexos(transacao_id);

-- RLS
ALTER TABLE transacoes_realizadas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "transacoes_realizadas_own" ON transacoes_realizadas;
CREATE POLICY "transacoes_realizadas_own" ON transacoes_realizadas FOR ALL USING (auth.uid() = user_id);

ALTER TABLE transacoes_anexos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "transacoes_anexos_own" ON transacoes_anexos;
CREATE POLICY "transacoes_anexos_own" ON transacoes_anexos FOR ALL USING (auth.uid() = user_id);

-- Trigger para atualizar saldo da conta bancária
CREATE OR REPLACE FUNCTION atualizar_saldo_conta()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.conta_bancaria_id IS NOT NULL THEN
    IF NEW.tipo_transacao IN ('receita', 'aporte') THEN
      UPDATE contas_bancarias 
      SET saldo_atual = saldo_atual + NEW.valor
      WHERE id = NEW.conta_bancaria_id;
    ELSIF NEW.tipo_transacao IN ('custo_fixo', 'custo_variavel', 'despesa_fixa', 'despesa_variavel', 'retirada') THEN
      UPDATE contas_bancarias 
      SET saldo_atual = saldo_atual - NEW.valor
      WHERE id = NEW.conta_bancaria_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS transacao_atualiza_saldo ON transacoes_realizadas;
CREATE TRIGGER transacao_atualiza_saldo 
AFTER INSERT ON transacoes_realizadas
FOR EACH ROW EXECUTE FUNCTION atualizar_saldo_conta();

-- Trigger para marcar lançamento prévio como realizado
CREATE OR REPLACE FUNCTION marcar_lancamento_realizado()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.lancamento_previo_id IS NOT NULL THEN
    UPDATE lancamentos_previos 
    SET realizado = true, 
        data_pagamento = NEW.data_transacao
    WHERE id = NEW.lancamento_previo_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS transacao_marca_lancamento ON transacoes_realizadas;
CREATE TRIGGER transacao_marca_lancamento 
AFTER INSERT ON transacoes_realizadas
FOR EACH ROW EXECUTE FUNCTION marcar_lancamento_realizado();

-- Triggers de atualização
DROP TRIGGER IF EXISTS transacoes_realizadas_updated_at ON transacoes_realizadas;
CREATE TRIGGER transacoes_realizadas_updated_at BEFORE UPDATE ON transacoes_realizadas
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

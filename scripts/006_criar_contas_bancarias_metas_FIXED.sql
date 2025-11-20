-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Parte 6: Contas Bancárias e Transferências (CORRIGIDO)
-- ============================================
-- NOTA: Este script foi corrigido para não criar metas_financeiras duplicada
-- A tabela metas_financeiras já é criada no script 003

-- Criar tabela de contas bancárias
CREATE TABLE IF NOT EXISTS contas_bancarias (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    nome VARCHAR(255) NOT NULL,
    banco VARCHAR(255),
    agencia VARCHAR(50),
    conta VARCHAR(50),
    tipo_conta VARCHAR(50) CHECK (tipo_conta IN ('corrente', 'poupanca', 'investimento', 'carteira_digital')),
    empresa_id UUID REFERENCES empresas(id) ON DELETE CASCADE,
    saldo_inicial DECIMAL(15, 2) DEFAULT 0,
    saldo_atual DECIMAL(15, 2) DEFAULT 0,
    ativo BOOLEAN DEFAULT true,
    data_criacao TIMESTAMPTZ DEFAULT NOW(),
    data_atualizacao TIMESTAMPTZ DEFAULT NOW()
);

-- Criar tabela de transferências entre contas
CREATE TABLE IF NOT EXISTS transferencias (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    conta_origem_id UUID REFERENCES contas_bancarias(id) ON DELETE CASCADE,
    conta_destino_id UUID REFERENCES contas_bancarias(id) ON DELETE CASCADE,
    valor DECIMAL(15, 2) NOT NULL,
    descricao TEXT,
    data_transferencia DATE NOT NULL,
    realizado BOOLEAN DEFAULT false,
    data_realizacao TIMESTAMPTZ,
    data_criacao TIMESTAMPTZ DEFAULT NOW()
);

-- NOTA: A tabela metas_financeiras já foi criada no script 003
-- Apenas adicionamos campos/extensões se necessário no futuro

-- Adicionar campos de conta bancária na tabela de lançamentos
ALTER TABLE lancamentos_previos
ADD COLUMN IF NOT EXISTS conta_bancaria_id UUID REFERENCES contas_bancarias(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS conta_destino_id UUID REFERENCES contas_bancarias(id) ON DELETE SET NULL;

-- Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_contas_bancarias_user ON contas_bancarias(user_id);
CREATE INDEX IF NOT EXISTS idx_contas_bancarias_empresa ON contas_bancarias(empresa_id);
CREATE INDEX IF NOT EXISTS idx_contas_bancarias_ativo ON contas_bancarias(ativo) WHERE ativo = true;
CREATE INDEX IF NOT EXISTS idx_transferencias_user ON transferencias(user_id);
CREATE INDEX IF NOT EXISTS idx_transferencias_origem ON transferencias(conta_origem_id);
CREATE INDEX IF NOT EXISTS idx_transferencias_destino ON transferencias(conta_destino_id);
CREATE INDEX IF NOT EXISTS idx_transferencias_realizado ON transferencias(realizado) WHERE realizado = false;

-- Habilitar RLS
ALTER TABLE contas_bancarias ENABLE ROW LEVEL SECURITY;
ALTER TABLE transferencias ENABLE ROW LEVEL SECURITY;

-- Políticas RLS padronizadas (usando FOR ALL como nos outros scripts)
DROP POLICY IF EXISTS "contas_bancarias_own" ON contas_bancarias;
CREATE POLICY "contas_bancarias_own" ON contas_bancarias
  FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "transferencias_own" ON transferencias;
CREATE POLICY "transferencias_own" ON transferencias
  FOR ALL USING (auth.uid() = user_id);

-- Trigger para atualizar data_atualizacao (usando função já criada no script 004)
DROP TRIGGER IF EXISTS contas_bancarias_updated_at ON contas_bancarias;
CREATE TRIGGER contas_bancarias_updated_at BEFORE UPDATE ON contas_bancarias
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS transferencias_updated_at ON transferencias;
CREATE TRIGGER transferencias_updated_at BEFORE UPDATE ON transferencias
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();


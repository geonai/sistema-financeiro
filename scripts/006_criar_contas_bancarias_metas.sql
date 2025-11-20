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
    data_criacao TIMESTAMP DEFAULT NOW(),
    data_atualizacao TIMESTAMP DEFAULT NOW()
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
    data_realizacao TIMESTAMP,
    data_criacao TIMESTAMP DEFAULT NOW()
);

-- Criar tabela de metas financeiras
CREATE TABLE IF NOT EXISTS metas_financeiras (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    tipo_meta VARCHAR(50) CHECK (tipo_meta IN ('receita', 'lucro', 'despesa')),
    periodo VARCHAR(50) CHECK (periodo IN ('diaria', 'quinzenal', 'mensal', 'trimestral', 'anual')),
    valor_meta DECIMAL(15, 2) NOT NULL,
    mes_referencia INTEGER CHECK (mes_referencia BETWEEN 1 AND 12),
    ano_referencia INTEGER,
    descricao TEXT,
    ativo BOOLEAN DEFAULT true,
    data_criacao TIMESTAMP DEFAULT NOW(),
    data_atualizacao TIMESTAMP DEFAULT NOW()
);

-- Adicionar campo conta_bancaria_id nas tabelas de lançamentos
ALTER TABLE lancamentos_previos
ADD COLUMN IF NOT EXISTS conta_bancaria_id UUID REFERENCES contas_bancarias(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS conta_destino_id UUID REFERENCES contas_bancarias(id) ON DELETE SET NULL;

-- Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_contas_bancarias_user ON contas_bancarias(user_id);
CREATE INDEX IF NOT EXISTS idx_contas_bancarias_empresa ON contas_bancarias(empresa_id);
CREATE INDEX IF NOT EXISTS idx_transferencias_user ON transferencias(user_id);
CREATE INDEX IF NOT EXISTS idx_transferencias_origem ON transferencias(conta_origem_id);
CREATE INDEX IF NOT EXISTS idx_transferencias_destino ON transferencias(conta_destino_id);
CREATE INDEX IF NOT EXISTS idx_metas_user ON metas_financeiras(user_id);
CREATE INDEX IF NOT EXISTS idx_metas_periodo ON metas_financeiras(ano_referencia, mes_referencia);

-- Habilitar RLS
ALTER TABLE contas_bancarias ENABLE ROW LEVEL SECURITY;
ALTER TABLE transferencias ENABLE ROW LEVEL SECURITY;
ALTER TABLE metas_financeiras ENABLE ROW LEVEL SECURITY;

-- Políticas RLS
CREATE POLICY "Users can view own contas_bancarias"
ON contas_bancarias FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own contas_bancarias"
ON contas_bancarias FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own contas_bancarias"
ON contas_bancarias FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own contas_bancarias"
ON contas_bancarias FOR DELETE
USING (auth.uid() = user_id);

CREATE POLICY "Users can view own transferencias"
ON transferencias FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own transferencias"
ON transferencias FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own transferencias"
ON transferencias FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can view own metas_financeiras"
ON metas_financeiras FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own metas_financeiras"
ON metas_financeiras FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own metas_financeiras"
ON metas_financeiras FOR UPDATE
USING (auth.uid() = user_id);

-- Trigger para atualizar data_atualizacao
CREATE OR REPLACE FUNCTION update_contas_bancarias_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.data_atualizacao = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_contas_bancarias
BEFORE UPDATE ON contas_bancarias
FOR EACH ROW EXECUTE FUNCTION update_contas_bancarias_timestamp();

CREATE TRIGGER trigger_update_metas_financeiras
BEFORE UPDATE ON metas_financeiras
FOR EACH ROW EXECUTE FUNCTION update_contas_bancarias_timestamp();

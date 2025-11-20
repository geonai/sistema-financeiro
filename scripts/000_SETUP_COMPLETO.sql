-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- SCRIPT CONSOLIDADO - SETUP COMPLETO DO BANCO
-- ============================================
-- ATENÇÃO: Execute este script apenas em um banco NOVO
-- Este script consolida todos os outros scripts em ordem correta
-- Útil para setup inicial rápido ou testes

-- ============================================
-- PARTE 1: Tabelas de Entidades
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
  data_atualizacao TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_empresas_user_cnpj_unique ON empresas(user_id, cnpj) WHERE cnpj IS NOT NULL;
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
  data_atualizacao TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_centros_custo_user_codigo_unique ON centros_custo(user_id, codigo) WHERE codigo IS NOT NULL;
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

-- ============================================
-- PARTE 2: Contratos e Lançamentos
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

-- ============================================
-- PARTE 3: Indicadores e Metas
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

-- ============================================
-- PARTE 4: Contas Bancárias e Transferências
-- ============================================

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

-- Adicionar campos de conta bancária na tabela de lançamentos
ALTER TABLE lancamentos_previos
ADD COLUMN IF NOT EXISTS conta_bancaria_id UUID REFERENCES contas_bancarias(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS conta_destino_id UUID REFERENCES contas_bancarias(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_contas_bancarias_user ON contas_bancarias(user_id);
CREATE INDEX IF NOT EXISTS idx_contas_bancarias_empresa ON contas_bancarias(empresa_id);
CREATE INDEX IF NOT EXISTS idx_contas_bancarias_ativo ON contas_bancarias(ativo) WHERE ativo = true;
CREATE INDEX IF NOT EXISTS idx_transferencias_user ON transferencias(user_id);
CREATE INDEX IF NOT EXISTS idx_transferencias_origem ON transferencias(conta_origem_id);
CREATE INDEX IF NOT EXISTS idx_transferencias_destino ON transferencias(conta_destino_id);

-- ============================================
-- PARTE 5: Área Comercial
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

-- ============================================
-- PARTE 6: Transações Realizadas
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

-- ============================================
-- PARTE 7: Auditoria
-- ============================================

-- Tabela de Auditoria (Audit Log)
CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  tabela TEXT NOT NULL,
  registro_id UUID NOT NULL,
  acao TEXT NOT NULL CHECK (acao IN ('INSERT', 'UPDATE', 'DELETE')),
  dados_antigos JSONB,
  dados_novos JSONB,
  ip_address INET,
  user_agent TEXT,
  data_criacao TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_user ON audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_tabela ON audit_log(tabela);
CREATE INDEX IF NOT EXISTS idx_audit_registro ON audit_log(registro_id);
CREATE INDEX IF NOT EXISTS idx_audit_data ON audit_log(data_criacao);

-- Tabela de Notificações
CREATE TABLE IF NOT EXISTS notificacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('vencimento', 'alerta', 'meta', 'aprovacao', 'geral')),
  titulo TEXT NOT NULL,
  mensagem TEXT NOT NULL,
  link TEXT,
  lida BOOLEAN DEFAULT false,
  data_criacao TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notificacoes_user ON notificacoes(user_id);
CREATE INDEX IF NOT EXISTS idx_notificacoes_lida ON notificacoes(lida) WHERE lida = false;

-- ============================================
-- PARTE 8: Funções e Triggers
-- ============================================

-- Função para atualizar data_atualizacao
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.data_atualizacao = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para atualizar data_atualizacao
DROP TRIGGER IF EXISTS empresas_updated_at ON empresas;
CREATE TRIGGER empresas_updated_at BEFORE UPDATE ON empresas
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS centros_custo_updated_at ON centros_custo;
CREATE TRIGGER centros_custo_updated_at BEFORE UPDATE ON centros_custo
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS categorias_financeiras_updated_at ON categorias_financeiras;
CREATE TRIGGER categorias_financeiras_updated_at BEFORE UPDATE ON categorias_financeiras
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS contratos_updated_at ON contratos;
CREATE TRIGGER contratos_updated_at BEFORE UPDATE ON contratos
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS lancamentos_previos_updated_at ON lancamentos_previos;
CREATE TRIGGER lancamentos_previos_updated_at BEFORE UPDATE ON lancamentos_previos
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS projetos_obras_updated_at ON projetos_obras;
CREATE TRIGGER projetos_obras_updated_at BEFORE UPDATE ON projetos_obras
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS contas_bancarias_updated_at ON contas_bancarias;
CREATE TRIGGER contas_bancarias_updated_at BEFORE UPDATE ON contas_bancarias
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS transferencias_updated_at ON transferencias;
CREATE TRIGGER transferencias_updated_at BEFORE UPDATE ON transferencias
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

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

DROP TRIGGER IF EXISTS transacoes_realizadas_updated_at ON transacoes_realizadas;
CREATE TRIGGER transacoes_realizadas_updated_at BEFORE UPDATE ON transacoes_realizadas
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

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

-- Função genérica de auditoria
CREATE OR REPLACE FUNCTION audit_trigger_func()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO audit_log (user_id, tabela, registro_id, acao, dados_novos)
    VALUES (NEW.user_id, TG_TABLE_NAME, NEW.id, 'INSERT', row_to_json(NEW)::JSONB);
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO audit_log (user_id, tabela, registro_id, acao, dados_antigos, dados_novos)
    VALUES (NEW.user_id, TG_TABLE_NAME, NEW.id, 'UPDATE', row_to_json(OLD)::JSONB, row_to_json(NEW)::JSONB);
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO audit_log (user_id, tabela, registro_id, acao, dados_antigos)
    VALUES (OLD.user_id, TG_TABLE_NAME, OLD.id, 'DELETE', row_to_json(OLD)::JSONB);
    RETURN OLD;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Aplicar trigger de auditoria nas tabelas principais
DROP TRIGGER IF EXISTS audit_transacoes_realizadas ON transacoes_realizadas;
CREATE TRIGGER audit_transacoes_realizadas
AFTER INSERT OR UPDATE OR DELETE ON transacoes_realizadas
FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();

DROP TRIGGER IF EXISTS audit_lancamentos_previos ON lancamentos_previos;
CREATE TRIGGER audit_lancamentos_previos
AFTER INSERT OR UPDATE OR DELETE ON lancamentos_previos
FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();

DROP TRIGGER IF EXISTS audit_contratos ON contratos;
CREATE TRIGGER audit_contratos
AFTER INSERT OR UPDATE OR DELETE ON contratos
FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();

DROP TRIGGER IF EXISTS audit_contas_bancarias ON contas_bancarias;
CREATE TRIGGER audit_contas_bancarias
AFTER INSERT OR UPDATE OR DELETE ON contas_bancarias
FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();

-- ============================================
-- PARTE 9: Views
-- ============================================

-- View: Contas a Pagar/Receber do dia
CREATE OR REPLACE VIEW vw_contas_dia AS
SELECT 
  lp.id,
  lp.user_id,
  lp.tipo_lancamento,
  lp.descricao,
  lp.valor,
  lp.data_vencimento,
  lp.realizado,
  e.nome_razao_social as empresa_nome,
  cc.nome as centro_custo_nome,
  cf.nome as categoria_nome,
  CASE 
    WHEN lp.tipo_lancamento = 'conta_pagar' THEN 'A Pagar'
    ELSE 'A Receber'
  END as tipo_display
FROM lancamentos_previos lp
LEFT JOIN empresas e ON lp.empresa_id = e.id
LEFT JOIN centros_custo cc ON lp.centro_custo_id = cc.id
LEFT JOIN categorias_financeiras cf ON lp.categoria_id = cf.id
WHERE lp.data_vencimento = CURRENT_DATE
  AND lp.realizado = false;

-- View: Faturamento por Empresa
CREATE OR REPLACE VIEW vw_faturamento_empresa AS
SELECT 
  e.id as empresa_id,
  e.nome_razao_social,
  e.tipo_entidade,
  DATE_TRUNC('month', c.data_criacao)::DATE as mes_referencia,
  SUM(c.valor_total) as faturamento_total,
  COUNT(DISTINCT c.id) as num_contratos
FROM empresas e
LEFT JOIN contratos c ON c.empresa_id = e.id
WHERE e.tipo_entidade = 'cliente'
GROUP BY e.id, e.nome_razao_social, e.tipo_entidade, DATE_TRUNC('month', c.data_criacao)::DATE;

-- View: Investimento e Retorno por Projeto
CREATE OR REPLACE VIEW vw_investimento_retorno_projeto AS
SELECT 
  po.id as projeto_id,
  po.nome as projeto_nome,
  e.nome_razao_social as cliente_nome,
  po.valor_orcado as investimento_total,
  po.valor_realizado as faturamento_total,
  (po.valor_realizado - po.valor_orcado) as retorno_liquido,
  CASE 
    WHEN po.valor_orcado > 0
    THEN ((po.valor_realizado - po.valor_orcado) / po.valor_orcado) * 100
    ELSE 0
  END as roi_percentual
FROM projetos_obras po
LEFT JOIN empresas e ON po.empresa_cliente_id = e.id;

-- View: Resumo Financeiro Geral
CREATE OR REPLACE VIEW vw_resumo_financeiro AS
SELECT 
  tr.user_id,
  DATE_TRUNC('month', tr.data_transacao)::DATE as mes_referencia,
  SUM(CASE WHEN tr.tipo_transacao = 'receita' THEN tr.valor ELSE 0 END) as total_receitas,
  SUM(CASE WHEN tr.tipo_transacao IN ('custo_fixo', 'custo_variavel') THEN tr.valor ELSE 0 END) as total_custos,
  SUM(CASE WHEN tr.tipo_transacao IN ('despesa_fixa', 'despesa_variavel') THEN tr.valor ELSE 0 END) as total_despesas,
  SUM(CASE WHEN tr.tipo_transacao = 'retirada' THEN tr.valor ELSE 0 END) as total_retiradas,
  SUM(CASE WHEN tr.tipo_transacao = 'receita' THEN tr.valor ELSE -tr.valor END) as saldo_periodo
FROM transacoes_realizadas tr
GROUP BY tr.user_id, DATE_TRUNC('month', tr.data_transacao)::DATE;

-- View: Próximos Vencimentos
CREATE OR REPLACE VIEW vw_proximos_vencimentos AS
SELECT 
  lp.id,
  lp.user_id,
  lp.tipo_lancamento,
  lp.descricao,
  lp.valor,
  lp.data_vencimento,
  (lp.data_vencimento - CURRENT_DATE) as dias_ate_vencimento,
  e.nome_razao_social as empresa_nome,
  cf.nome as categoria_nome,
  cc.nome as centro_custo_nome
FROM lancamentos_previos lp
LEFT JOIN empresas e ON lp.empresa_id = e.id
LEFT JOIN categorias_financeiras cf ON lp.categoria_id = cf.id
LEFT JOIN centros_custo cc ON lp.centro_custo_id = cc.id
WHERE lp.realizado = false
  AND lp.data_vencimento BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days'
ORDER BY lp.data_vencimento ASC;

-- ============================================
-- PARTE 10: Funções Avançadas
-- ============================================

-- Função: Calcular Indicadores do Período
CREATE OR REPLACE FUNCTION calcular_indicadores_periodo(
  p_user_id UUID,
  p_periodo TEXT
) RETURNS TABLE (
  receita_total NUMERIC,
  custo_fixo_total NUMERIC,
  custo_variavel_total NUMERIC,
  despesa_fixa_total NUMERIC,
  despesa_variavel_total NUMERIC,
  lucro_bruto NUMERIC,
  lucro_liquido NUMERIC,
  margem_lucro_bruta NUMERIC,
  margem_lucro_liquida NUMERIC,
  rentabilidade NUMERIC
) AS $$
DECLARE
  v_receita NUMERIC := 0;
  v_custo_fixo NUMERIC := 0;
  v_custo_variavel NUMERIC := 0;
  v_despesa_fixa NUMERIC := 0;
  v_despesa_variavel NUMERIC := 0;
  v_lucro_bruto NUMERIC := 0;
  v_lucro_liquido NUMERIC := 0;
BEGIN
  -- Receita (faturamento)
  SELECT COALESCE(SUM(valor_total), 0) INTO v_receita
  FROM contratos
  WHERE user_id = p_user_id
    AND TO_CHAR(data_criacao, 'YYYY-MM') = p_periodo
    AND status = 'ativo';

  -- Custos e Despesas dos lançamentos prévios realizados
  SELECT 
    COALESCE(SUM(CASE WHEN cf.tipo_financeiro = 'custo_fixo' THEN lp.valor ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN cf.tipo_financeiro = 'custo_variavel' THEN lp.valor ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN cf.tipo_financeiro = 'despesa_fixa' THEN lp.valor ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN cf.tipo_financeiro = 'despesa_variavel' THEN lp.valor ELSE 0 END), 0)
  INTO v_custo_fixo, v_custo_variavel, v_despesa_fixa, v_despesa_variavel
  FROM lancamentos_previos lp
  INNER JOIN categorias_financeiras cf ON lp.categoria_id = cf.id
  WHERE lp.user_id = p_user_id
    AND TO_CHAR(lp.data_criacao, 'YYYY-MM') = p_periodo
    AND lp.realizado = true;

  -- Cálculos
  v_lucro_bruto := v_receita - v_custo_fixo - v_custo_variavel;
  v_lucro_liquido := v_lucro_bruto - v_despesa_fixa - v_despesa_variavel;

  RETURN QUERY SELECT 
    v_receita,
    v_custo_fixo,
    v_custo_variavel,
    v_despesa_fixa,
    v_despesa_variavel,
    v_lucro_bruto,
    v_lucro_liquido,
    CASE WHEN v_receita > 0 THEN (v_lucro_bruto / v_receita) * 100 ELSE 0 END,
    CASE WHEN v_receita > 0 THEN (v_lucro_liquido / v_receita) * 100 ELSE 0 END,
    CASE WHEN (v_custo_fixo + v_custo_variavel + v_despesa_fixa + v_despesa_variavel) > 0 
      THEN (v_lucro_liquido / (v_custo_fixo + v_custo_variavel + v_despesa_fixa + v_despesa_variavel)) * 100 
      ELSE 0 
    END;
END;
$$ LANGUAGE plpgsql;

-- Função: Calcular DRE do Período
CREATE OR REPLACE FUNCTION calcular_dre_periodo(
  p_user_id UUID,
  p_data_inicio DATE,
  p_data_fim DATE
) RETURNS TABLE (
  faturamento_bruto NUMERIC,
  impostos_faturamento NUMERIC,
  faturamento_liquido NUMERIC,
  custos_fixos NUMERIC,
  custos_variaveis NUMERIC,
  lucro_bruto NUMERIC,
  despesas_fixas NUMERIC,
  despesas_variaveis NUMERIC,
  lucro_operacional NUMERIC,
  retirada_socios NUMERIC,
  lucro_liquido NUMERIC,
  margem_bruta NUMERIC,
  margem_liquida NUMERIC
) AS $$
DECLARE
  v_faturamento NUMERIC := 0;
  v_impostos NUMERIC := 0;
  v_custos_fixos NUMERIC := 0;
  v_custos_variaveis NUMERIC := 0;
  v_despesas_fixas NUMERIC := 0;
  v_despesas_variaveis NUMERIC := 0;
  v_retirada_socios NUMERIC := 0;
  v_lucro_bruto NUMERIC := 0;
  v_lucro_operacional NUMERIC := 0;
  v_lucro_liquido NUMERIC := 0;
BEGIN
  -- Faturamento Bruto
  SELECT COALESCE(SUM(valor), 0) INTO v_faturamento
  FROM transacoes_realizadas
  WHERE user_id = p_user_id
    AND tipo_transacao = 'receita'
    AND data_transacao BETWEEN p_data_inicio AND p_data_fim;

  -- Impostos sobre faturamento (estimado 15%)
  v_impostos := v_faturamento * 0.15;

  -- Custos e Despesas
  SELECT 
    COALESCE(SUM(CASE WHEN tipo_transacao = 'custo_fixo' THEN valor ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN tipo_transacao = 'custo_variavel' THEN valor ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN tipo_transacao = 'despesa_fixa' THEN valor ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN tipo_transacao = 'despesa_variavel' THEN valor ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN tipo_transacao = 'retirada' THEN valor ELSE 0 END), 0)
  INTO v_custos_fixos, v_custos_variaveis, v_despesas_fixas, v_despesas_variaveis, v_retirada_socios
  FROM transacoes_realizadas
  WHERE user_id = p_user_id
    AND data_transacao BETWEEN p_data_inicio AND p_data_fim;

  -- Cálculos
  v_lucro_bruto := (v_faturamento - v_impostos) - v_custos_fixos - v_custos_variaveis;
  v_lucro_operacional := v_lucro_bruto - v_despesas_fixas - v_despesas_variaveis;
  v_lucro_liquido := v_lucro_operacional - v_retirada_socios;

  RETURN QUERY SELECT 
    v_faturamento,
    v_impostos,
    v_faturamento - v_impostos,
    v_custos_fixos,
    v_custos_variaveis,
    v_lucro_bruto,
    v_despesas_fixas,
    v_despesas_variaveis,
    v_lucro_operacional,
    v_retirada_socios,
    v_lucro_liquido,
    CASE WHEN v_faturamento > 0 THEN (v_lucro_bruto / v_faturamento) * 100 ELSE 0 END,
    CASE WHEN v_faturamento > 0 THEN (v_lucro_liquido / v_faturamento) * 100 ELSE 0 END;
END;
$$ LANGUAGE plpgsql;

-- Função: Obter Contas Vencidas
CREATE OR REPLACE FUNCTION obter_contas_vencidas(
  p_user_id UUID,
  p_dias_atraso INTEGER DEFAULT 0
) RETURNS TABLE (
  id UUID,
  tipo_lancamento TEXT,
  descricao TEXT,
  valor NUMERIC,
  data_vencimento DATE,
  dias_atraso INTEGER,
  empresa_nome TEXT
) AS $$
BEGIN
  RETURN QUERY 
  SELECT 
    lp.id,
    lp.tipo_lancamento,
    lp.descricao,
    lp.valor,
    lp.data_vencimento,
    (CURRENT_DATE - lp.data_vencimento)::INTEGER as dias_atraso,
    e.nome_razao_social
  FROM lancamentos_previos lp
  LEFT JOIN empresas e ON lp.empresa_id = e.id
  WHERE lp.user_id = p_user_id
    AND lp.realizado = false
    AND lp.data_vencimento < CURRENT_DATE - p_dias_atraso
  ORDER BY lp.data_vencimento ASC;
END;
$$ LANGUAGE plpgsql;

-- Função: Calcular Fluxo de Caixa Projetado
CREATE OR REPLACE FUNCTION calcular_fluxo_caixa_projetado(
  p_user_id UUID,
  p_meses_futuros INTEGER DEFAULT 3
) RETURNS TABLE (
  mes_referencia DATE,
  saldo_inicial NUMERIC,
  entradas_previstas NUMERIC,
  saidas_previstas NUMERIC,
  saldo_final NUMERIC
) AS $$
DECLARE
  v_saldo_atual NUMERIC := 0;
  v_mes_atual DATE := DATE_TRUNC('month', CURRENT_DATE)::DATE;
  v_mes DATE;
  v_entradas NUMERIC;
  v_saidas NUMERIC;
BEGIN
  -- Saldo atual das contas bancárias
  SELECT COALESCE(SUM(saldo_atual), 0) INTO v_saldo_atual
  FROM contas_bancarias
  WHERE user_id = p_user_id AND ativo = true;

  -- Iterar pelos próximos meses
  FOR i IN 0..p_meses_futuros-1 LOOP
    v_mes := v_mes_atual + (i || ' months')::INTERVAL;
    
    -- Entradas previstas (contas a receber)
    SELECT COALESCE(SUM(valor), 0) INTO v_entradas
    FROM lancamentos_previos
    WHERE user_id = p_user_id
      AND tipo_lancamento = 'conta_receber'
      AND realizado = false
      AND DATE_TRUNC('month', data_vencimento) = v_mes;
    
    -- Saídas previstas (contas a pagar)
    SELECT COALESCE(SUM(valor), 0) INTO v_saidas
    FROM lancamentos_previos
    WHERE user_id = p_user_id
      AND tipo_lancamento = 'conta_pagar'
      AND realizado = false
      AND DATE_TRUNC('month', data_vencimento) = v_mes;
    
    RETURN QUERY SELECT 
      v_mes,
      v_saldo_atual,
      v_entradas,
      v_saidas,
      v_saldo_atual + v_entradas - v_saidas;
    
    v_saldo_atual := v_saldo_atual + v_entradas - v_saidas;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Função: Criar notificação de vencimento
CREATE OR REPLACE FUNCTION criar_notificacao_vencimento()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER := 0;
  r RECORD;
BEGIN
  FOR r IN 
    SELECT DISTINCT ON (lp.user_id, lp.id)
      lp.user_id,
      lp.id,
      lp.descricao,
      lp.valor,
      lp.data_vencimento,
      lp.tipo_lancamento
    FROM lancamentos_previos lp
    WHERE lp.realizado = false
      AND lp.data_vencimento = CURRENT_DATE + INTERVAL '1 day'
      AND NOT EXISTS (
        SELECT 1 FROM notificacoes n
        WHERE n.user_id = lp.user_id
          AND n.tipo = 'vencimento'
          AND n.link LIKE '%' || lp.id::TEXT || '%'
          AND n.data_criacao::DATE = CURRENT_DATE
      )
  LOOP
    INSERT INTO notificacoes (user_id, tipo, titulo, mensagem, link)
    VALUES (
      r.user_id,
      'vencimento',
      'Vencimento Amanhã',
      r.descricao || ' - R$ ' || r.valor || ' vence amanhã',
      '/dashboard/financeiro/contas-' || 
        CASE WHEN r.tipo_lancamento = 'conta_pagar' THEN 'pagar' ELSE 'receber' END
    );
    v_count := v_count + 1;
  END LOOP;
  
  RETURN v_count;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- PARTE 11: Row Level Security (RLS)
-- ============================================

-- Habilitar RLS em todas as tabelas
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

ALTER TABLE metas_financeiras ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "metas_financeiras_own" ON metas_financeiras;
CREATE POLICY "metas_financeiras_own" ON metas_financeiras
  FOR ALL USING (auth.uid() = user_id);

ALTER TABLE indicadores_financeiros ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "indicadores_financeiros_own" ON indicadores_financeiros;
CREATE POLICY "indicadores_financeiros_own" ON indicadores_financeiros
  FOR ALL USING (auth.uid() = user_id);

ALTER TABLE contas_bancarias ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "contas_bancarias_own" ON contas_bancarias;
CREATE POLICY "contas_bancarias_own" ON contas_bancarias
  FOR ALL USING (auth.uid() = user_id);

ALTER TABLE transferencias ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "transferencias_own" ON transferencias;
CREATE POLICY "transferencias_own" ON transferencias
  FOR ALL USING (auth.uid() = user_id);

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

ALTER TABLE transacoes_realizadas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "transacoes_realizadas_own" ON transacoes_realizadas;
CREATE POLICY "transacoes_realizadas_own" ON transacoes_realizadas FOR ALL USING (auth.uid() = user_id);

ALTER TABLE transacoes_anexos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "transacoes_anexos_own" ON transacoes_anexos;
CREATE POLICY "transacoes_anexos_own" ON transacoes_anexos FOR ALL USING (auth.uid() = user_id);

ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "audit_log_own" ON audit_log;
CREATE POLICY "audit_log_own" ON audit_log FOR SELECT USING (auth.uid() = user_id);

ALTER TABLE notificacoes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "notificacoes_own" ON notificacoes;
CREATE POLICY "notificacoes_own" ON notificacoes FOR ALL USING (auth.uid() = user_id);

-- ============================================
-- FIM DO SCRIPT CONSOLIDADO
-- ============================================
-- Total: 19 tabelas, 6 views, 7 funções principais
-- Execute este script em um banco NOVO ou use os scripts individuais na ordem correta


-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Script Consolidado: Novas Funcionalidades
-- ============================================
-- Este script consolida todas as novas funcionalidades:
-- 1. Parcelamento de Contratos
-- 2. Produtos e Pedidos de Compra
-- 3. DRE Gerencial vs Fiscal
-- 4. Recorrência de Despesas com Data de Término
-- ============================================

-- ============================================
-- PARTE 1: PARCELAMENTO DE CONTRATOS
-- ============================================

-- Adicionar campos de parcelamento na tabela contratos
ALTER TABLE contratos 
ADD COLUMN IF NOT EXISTS parcelado BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS numero_parcelas INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS periodicidade TEXT DEFAULT 'mensal' CHECK (periodicidade IN ('diaria', 'semanal', 'quinzenal', 'mensal', 'bimestral', 'trimestral', 'semestral', 'anual')),
ADD COLUMN IF NOT EXISTS dia_vencimento INTEGER DEFAULT 10 CHECK (dia_vencimento >= 1 AND dia_vencimento <= 31);

-- Adicionar campos para rastrear parcelas em lançamentos
ALTER TABLE lancamentos_previos
ADD COLUMN IF NOT EXISTS numero_parcela INTEGER,
ADD COLUMN IF NOT EXISTS total_parcelas INTEGER,
ADD COLUMN IF NOT EXISTS link_pagamento TEXT,
ADD COLUMN IF NOT EXISTS boleto_url TEXT,
ADD COLUMN IF NOT EXISTS pix_qrcode TEXT,
ADD COLUMN IF NOT EXISTS documento_enviado BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS data_envio_documento TIMESTAMPTZ;

-- Criar índice para buscar parcelas de um contrato
CREATE INDEX IF NOT EXISTS idx_lancamentos_parcela ON lancamentos_previos(contrato_id, numero_parcela) WHERE contrato_id IS NOT NULL;

-- Função para gerar parcelas automaticamente de contratos
CREATE OR REPLACE FUNCTION gerar_parcelas_contrato(
  p_contrato_id UUID,
  p_valor_total NUMERIC,
  p_numero_parcelas INTEGER,
  p_periodicidade TEXT,
  p_data_inicio DATE,
  p_dia_vencimento INTEGER,
  p_empresa_id UUID,
  p_centro_custo_id UUID,
  p_categoria_id UUID,
  p_user_id UUID
) RETURNS INTEGER AS $$
DECLARE
  v_valor_parcela NUMERIC;
  v_data_vencimento DATE;
  v_intervalo_dias INTEGER;
  v_parcela_atual INTEGER;
  v_descricao TEXT;
BEGIN
  -- Calcular valor da parcela
  v_valor_parcela := p_valor_total / p_numero_parcelas;
  
  -- Determinar intervalo em dias baseado na periodicidade
  CASE p_periodicidade
    WHEN 'diaria' THEN v_intervalo_dias := 1;
    WHEN 'semanal' THEN v_intervalo_dias := 7;
    WHEN 'quinzenal' THEN v_intervalo_dias := 15;
    WHEN 'mensal' THEN v_intervalo_dias := 30;
    WHEN 'bimestral' THEN v_intervalo_dias := 60;
    WHEN 'trimestral' THEN v_intervalo_dias := 90;
    WHEN 'semestral' THEN v_intervalo_dias := 180;
    WHEN 'anual' THEN v_intervalo_dias := 365;
    ELSE v_intervalo_dias := 30;
  END CASE;
  
  -- Gerar cada parcela
  FOR v_parcela_atual IN 1..p_numero_parcelas LOOP
    -- Calcular data de vencimento
    v_data_vencimento := p_data_inicio + (v_intervalo_dias * (v_parcela_atual - 1))::INTERVAL;
    
    -- Ajustar para o dia de vencimento especificado
    IF p_dia_vencimento IS NOT NULL THEN
      v_data_vencimento := DATE_TRUNC('month', v_data_vencimento) + (p_dia_vencimento - 1)::INTERVAL;
    END IF;
    
    -- Criar descrição da parcela
    v_descricao := 'Parcela ' || v_parcela_atual || '/' || p_numero_parcelas || ' - Contrato';
    
    -- Inserir lançamento prévio
    INSERT INTO lancamentos_previos (
      user_id,
      tipo_lancamento,
      contrato_id,
      empresa_id,
      centro_custo_id,
      categoria_id,
      descricao,
      valor,
      data_vencimento,
      numero_parcela,
      total_parcelas,
      realizado,
      pagamento_empresa_propria,
      observacoes
    ) VALUES (
      p_user_id,
      'conta_receber',
      p_contrato_id,
      p_empresa_id,
      p_centro_custo_id,
      p_categoria_id,
      v_descricao,
      v_valor_parcela,
      v_data_vencimento,
      v_parcela_atual,
      p_numero_parcelas,
      false,
      true,
      'Parcela gerada automaticamente do contrato'
    );
  END LOOP;
  
  RETURN p_numero_parcelas;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- PARTE 2: PRODUTOS E PEDIDOS DE COMPRA
-- ============================================

-- Tabela de Produtos
CREATE TABLE IF NOT EXISTS produtos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  codigo TEXT,
  nome TEXT NOT NULL,
  descricao TEXT,
  unidade_medida TEXT DEFAULT 'UN' CHECK (unidade_medida IN ('UN', 'KG', 'LT', 'MT', 'M2', 'M3', 'CX', 'PC')),
  categoria_produto TEXT,
  fornecedor_id UUID REFERENCES empresas(id) ON DELETE SET NULL,
  preco_compra NUMERIC(15,2) DEFAULT 0,
  preco_venda NUMERIC(15,2) DEFAULT 0,
  estoque_atual NUMERIC(15,3) DEFAULT 0,
  estoque_minimo NUMERIC(15,3) DEFAULT 0,
  ativo BOOLEAN DEFAULT true,
  observacoes TEXT,
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_produtos_user ON produtos(user_id);
CREATE INDEX IF NOT EXISTS idx_produtos_ativo ON produtos(ativo) WHERE ativo = true;
CREATE INDEX IF NOT EXISTS idx_produtos_fornecedor ON produtos(fornecedor_id);

-- Índice único para código do produto (apenas quando código não é NULL)
CREATE UNIQUE INDEX IF NOT EXISTS idx_produtos_user_codigo_unique 
ON produtos(user_id, codigo) WHERE codigo IS NOT NULL;

-- Tabela de Pedidos de Compra
CREATE TABLE IF NOT EXISTS pedidos_compra (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  numero_pedido TEXT NOT NULL,
  fornecedor_id UUID REFERENCES empresas(id) ON DELETE SET NULL,
  centro_custo_id UUID REFERENCES centros_custo(id) ON DELETE SET NULL,
  tipo_pedido TEXT DEFAULT 'produto' CHECK (tipo_pedido IN ('produto', 'servico')),
  descricao TEXT NOT NULL,
  valor_total NUMERIC(15,2) NOT NULL DEFAULT 0,
  data_pedido DATE NOT NULL,
  data_vencimento DATE,
  prazo_entrega TEXT,
  status TEXT DEFAULT 'pendente' CHECK (status IN ('pendente', 'aprovado', 'recebido', 'cancelado', 'parcial')),
  parcelado BOOLEAN DEFAULT false,
  numero_parcelas INTEGER DEFAULT 1,
  periodicidade TEXT DEFAULT 'mensal' CHECK (periodicidade IN ('diaria', 'semanal', 'quinzenal', 'mensal', 'bimestral', 'trimestral', 'semestral', 'anual')),
  dia_vencimento INTEGER DEFAULT 10 CHECK (dia_vencimento >= 1 AND dia_vencimento <= 31),
  observacoes TEXT,
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, numero_pedido)
);

CREATE INDEX IF NOT EXISTS idx_pedidos_user ON pedidos_compra(user_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_fornecedor ON pedidos_compra(fornecedor_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_status ON pedidos_compra(status);

-- Tabela de Itens do Pedido de Compra
CREATE TABLE IF NOT EXISTS pedidos_compra_itens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id UUID NOT NULL REFERENCES pedidos_compra(id) ON DELETE CASCADE,
  produto_id UUID REFERENCES produtos(id) ON DELETE SET NULL,
  nome_produto TEXT NOT NULL,
  quantidade NUMERIC(15,3) NOT NULL,
  valor_unitario NUMERIC(15,2) NOT NULL,
  valor_total NUMERIC(15,2) NOT NULL,
  descricao TEXT,
  data_criacao TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pedidos_itens_pedido ON pedidos_compra_itens(pedido_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_itens_produto ON pedidos_compra_itens(produto_id);

-- Tabela de Notas Fiscais (base para Sefaz)
CREATE TABLE IF NOT EXISTS notas_fiscais (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  pedido_compra_id UUID REFERENCES pedidos_compra(id) ON DELETE SET NULL,
  numero_nf TEXT NOT NULL,
  serie_nf TEXT,
  chave_acesso TEXT,
  fornecedor_id UUID REFERENCES empresas(id) ON DELETE SET NULL,
  tipo_nf TEXT DEFAULT 'entrada' CHECK (tipo_nf IN ('entrada', 'saida')),
  valor_total NUMERIC(15,2) NOT NULL,
  data_emissao DATE NOT NULL,
  data_vencimento DATE,
  status_sefaz TEXT DEFAULT 'pendente' CHECK (status_sefaz IN ('pendente', 'validada', 'rejeitada', 'cancelada')),
  xml_url TEXT,
  pdf_url TEXT,
  observacoes TEXT,
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, numero_nf, serie_nf)
);

CREATE INDEX IF NOT EXISTS idx_notas_user ON notas_fiscais(user_id);
CREATE INDEX IF NOT EXISTS idx_notas_pedido ON notas_fiscais(pedido_compra_id);
CREATE INDEX IF NOT EXISTS idx_notas_sefaz ON notas_fiscais(status_sefaz);

-- Função para gerar parcelas de pedido de compra
CREATE OR REPLACE FUNCTION gerar_parcelas_pedido_compra(
  p_pedido_id UUID,
  p_valor_total NUMERIC,
  p_numero_parcelas INTEGER,
  p_periodicidade TEXT,
  p_data_pedido DATE,
  p_dia_vencimento INTEGER,
  p_fornecedor_id UUID,
  p_centro_custo_id UUID,
  p_categoria_id UUID,
  p_user_id UUID
) RETURNS INTEGER AS $$
DECLARE
  v_valor_parcela NUMERIC;
  v_data_vencimento DATE;
  v_intervalo_dias INTEGER;
  v_parcela_atual INTEGER;
  v_descricao TEXT;
BEGIN
  -- Calcular valor da parcela
  v_valor_parcela := p_valor_total / p_numero_parcelas;
  
  -- Determinar intervalo em dias
  CASE p_periodicidade
    WHEN 'diaria' THEN v_intervalo_dias := 1;
    WHEN 'semanal' THEN v_intervalo_dias := 7;
    WHEN 'quinzenal' THEN v_intervalo_dias := 15;
    WHEN 'mensal' THEN v_intervalo_dias := 30;
    WHEN 'bimestral' THEN v_intervalo_dias := 60;
    WHEN 'trimestral' THEN v_intervalo_dias := 90;
    WHEN 'semestral' THEN v_intervalo_dias := 180;
    WHEN 'anual' THEN v_intervalo_dias := 365;
    ELSE v_intervalo_dias := 30;
  END CASE;
  
  -- Gerar cada parcela
  FOR v_parcela_atual IN 1..p_numero_parcelas LOOP
    -- Calcular data de vencimento
    v_data_vencimento := p_data_pedido + (v_intervalo_dias * (v_parcela_atual - 1))::INTERVAL;
    
    -- Ajustar para o dia de vencimento especificado
    IF p_dia_vencimento IS NOT NULL THEN
      v_data_vencimento := DATE_TRUNC('month', v_data_vencimento) + (p_dia_vencimento - 1)::INTERVAL;
    END IF;
    
    -- Criar descrição da parcela
    v_descricao := 'Parcela ' || v_parcela_atual || '/' || p_numero_parcelas || ' - Pedido de Compra';
    
    -- Inserir lançamento prévio (conta a pagar)
    INSERT INTO lancamentos_previos (
      user_id,
      tipo_lancamento,
      empresa_id,
      centro_custo_id,
      categoria_id,
      descricao,
      valor,
      data_vencimento,
      numero_parcela,
      total_parcelas,
      realizado,
      pagamento_empresa_propria,
      observacoes
    ) VALUES (
      p_user_id,
      'conta_pagar',
      p_fornecedor_id,
      p_centro_custo_id,
      p_categoria_id,
      v_descricao,
      v_valor_parcela,
      v_data_vencimento,
      v_parcela_atual,
      p_numero_parcelas,
      false,
      true,
      'Parcela gerada automaticamente do pedido de compra'
    );
  END LOOP;
  
  RETURN p_numero_parcelas;
END;
$$ LANGUAGE plpgsql;

-- Row Level Security para novas tabelas
ALTER TABLE produtos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "produtos_own" ON produtos;
CREATE POLICY "produtos_own" ON produtos
  FOR ALL USING (auth.uid() = user_id);

ALTER TABLE pedidos_compra ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pedidos_compra_own" ON pedidos_compra;
CREATE POLICY "pedidos_compra_own" ON pedidos_compra
  FOR ALL USING (auth.uid() = user_id);

ALTER TABLE pedidos_compra_itens ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pedidos_compra_itens_own" ON pedidos_compra_itens;
CREATE POLICY "pedidos_compra_itens_own" ON pedidos_compra_itens
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM pedidos_compra pc
      WHERE pc.id = pedidos_compra_itens.pedido_id
      AND pc.user_id = auth.uid()
    )
  );

ALTER TABLE notas_fiscais ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "notas_fiscais_own" ON notas_fiscais;
CREATE POLICY "notas_fiscais_own" ON notas_fiscais
  FOR ALL USING (auth.uid() = user_id);

-- ============================================
-- PARTE 3: DRE GERENCIAL VS FISCAL
-- ============================================

-- Função: Calcular DRE Gerencial (sem impostos declarados)
CREATE OR REPLACE FUNCTION calcular_dre_gerencial(
  p_user_id UUID,
  p_data_inicio DATE,
  p_data_fim DATE
) RETURNS TABLE (
  faturamento_bruto NUMERIC,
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
  v_faturamento_liquido NUMERIC := 0;
  v_custos_fixos NUMERIC := 0;
  v_custos_variaveis NUMERIC := 0;
  v_despesas_fixas NUMERIC := 0;
  v_despesas_variaveis NUMERIC := 0;
  v_retirada_socios NUMERIC := 0;
  v_lucro_bruto NUMERIC := 0;
  v_lucro_operacional NUMERIC := 0;
  v_lucro_liquido NUMERIC := 0;
BEGIN
  -- Faturamento Bruto (apenas movimentação, sem considerar impostos)
  SELECT COALESCE(SUM(valor), 0) INTO v_faturamento
  FROM transacoes_realizadas
  WHERE user_id = p_user_id
    AND tipo_transacao = 'receita'
    AND data_transacao >= p_data_inicio
    AND data_transacao <= p_data_fim;

  -- Custos Fixos
  SELECT COALESCE(SUM(valor), 0) INTO v_custos_fixos
  FROM transacoes_realizadas tr
  JOIN categorias_financeiras cf ON tr.categoria_id = cf.id
  WHERE tr.user_id = p_user_id
    AND tr.tipo_transacao = 'despesa'
    AND cf.tipo_financeiro = 'custo_fixo'
    AND tr.data_transacao >= p_data_inicio
    AND tr.data_transacao <= p_data_fim;

  -- Custos Variáveis
  SELECT COALESCE(SUM(valor), 0) INTO v_custos_variaveis
  FROM transacoes_realizadas tr
  JOIN categorias_financeiras cf ON tr.categoria_id = cf.id
  WHERE tr.user_id = p_user_id
    AND tr.tipo_transacao = 'despesa'
    AND cf.tipo_financeiro = 'custo_variavel'
    AND tr.data_transacao >= p_data_inicio
    AND tr.data_transacao <= p_data_fim;

  -- Despesas Fixas
  SELECT COALESCE(SUM(valor), 0) INTO v_despesas_fixas
  FROM transacoes_realizadas tr
  JOIN categorias_financeiras cf ON tr.categoria_id = cf.id
  WHERE tr.user_id = p_user_id
    AND tr.tipo_transacao = 'despesa'
    AND cf.tipo_financeiro = 'despesa_fixa'
    AND tr.data_transacao >= p_data_inicio
    AND tr.data_transacao <= p_data_fim;

  -- Despesas Variáveis
  SELECT COALESCE(SUM(valor), 0) INTO v_despesas_variaveis
  FROM transacoes_realizadas tr
  JOIN categorias_financeiras cf ON tr.categoria_id = cf.id
  WHERE tr.user_id = p_user_id
    AND tr.tipo_transacao = 'despesa'
    AND cf.tipo_financeiro = 'despesa_variavel'
    AND tr.data_transacao >= p_data_inicio
    AND tr.data_transacao <= p_data_fim;

  -- Retirada de Sócios
  SELECT COALESCE(SUM(valor), 0) INTO v_retirada_socios
  FROM transacoes_realizadas tr
  JOIN categorias_financeiras cf ON tr.categoria_id = cf.id
  WHERE tr.user_id = p_user_id
    AND tr.tipo_transacao = 'despesa'
    AND cf.tipo_financeiro = 'retirada_socios'
    AND tr.data_transacao >= p_data_inicio
    AND tr.data_transacao <= p_data_fim;

  -- Cálculos
  v_faturamento_liquido := v_faturamento; -- Gerencial não desconta impostos
  v_lucro_bruto := v_faturamento_liquido - v_custos_fixos - v_custos_variaveis;
  v_lucro_operacional := v_lucro_bruto - v_despesas_fixas - v_despesas_variaveis;
  v_lucro_liquido := v_lucro_operacional - v_retirada_socios;

  RETURN QUERY SELECT
    v_faturamento,
    v_faturamento_liquido,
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

-- Função: Calcular DRE Fiscal (com impostos e notas fiscais)
CREATE OR REPLACE FUNCTION calcular_dre_fiscal(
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
  v_faturamento_liquido NUMERIC := 0;
  v_custos_fixos NUMERIC := 0;
  v_custos_variaveis NUMERIC := 0;
  v_despesas_fixas NUMERIC := 0;
  v_despesas_variaveis NUMERIC := 0;
  v_retirada_socios NUMERIC := 0;
  v_lucro_bruto NUMERIC := 0;
  v_lucro_operacional NUMERIC := 0;
  v_lucro_liquido NUMERIC := 0;
BEGIN
  -- Faturamento Bruto (apenas de notas fiscais emitidas)
  SELECT COALESCE(SUM(valor_total), 0) INTO v_faturamento
  FROM notas_fiscais
  WHERE user_id = p_user_id
    AND tipo_nf = 'saida'
    AND status_sefaz = 'validada'
    AND data_emissao >= p_data_inicio
    AND data_emissao <= p_data_fim;

  -- Impostos sobre Faturamento (estimado - pode ser calculado de forma mais precisa)
  -- Considerando uma taxa média de impostos (ex: 15% para Simples Nacional)
  -- TODO: Calcular baseado em impostos reais quando houver integração com Sefaz
  v_impostos := v_faturamento * 0.15; -- 15% de impostos estimados

  -- Custos Fixos (apenas de notas fiscais de entrada)
  SELECT COALESCE(SUM(valor_total), 0) INTO v_custos_fixos
  FROM notas_fiscais nf
  JOIN pedidos_compra pc ON nf.pedido_compra_id = pc.id
  WHERE nf.user_id = p_user_id
    AND nf.tipo_nf = 'entrada'
    AND nf.status_sefaz = 'validada'
    AND nf.data_emissao >= p_data_inicio
    AND nf.data_emissao <= p_data_fim
    AND pc.tipo_pedido = 'produto';

  -- Custos Variáveis (de transações com categoria de custo variável)
  SELECT COALESCE(SUM(tr.valor), 0) INTO v_custos_variaveis
  FROM transacoes_realizadas tr
  JOIN categorias_financeiras cf ON tr.categoria_id = cf.id
  WHERE tr.user_id = p_user_id
    AND tr.tipo_transacao = 'despesa'
    AND cf.tipo_financeiro = 'custo_variavel'
    AND tr.data_transacao >= p_data_inicio
    AND tr.data_transacao <= p_data_fim;

  -- Despesas Fixas
  SELECT COALESCE(SUM(valor), 0) INTO v_despesas_fixas
  FROM transacoes_realizadas tr
  JOIN categorias_financeiras cf ON tr.categoria_id = cf.id
  WHERE tr.user_id = p_user_id
    AND tr.tipo_transacao = 'despesa'
    AND cf.tipo_financeiro = 'despesa_fixa'
    AND tr.data_transacao >= p_data_inicio
    AND tr.data_transacao <= p_data_fim;

  -- Despesas Variáveis
  SELECT COALESCE(SUM(valor), 0) INTO v_despesas_variaveis
  FROM transacoes_realizadas tr
  JOIN categorias_financeiras cf ON tr.categoria_id = cf.id
  WHERE tr.user_id = p_user_id
    AND tr.tipo_transacao = 'despesa'
    AND cf.tipo_financeiro = 'despesa_variavel'
    AND tr.data_transacao >= p_data_inicio
    AND tr.data_transacao <= p_data_fim;

  -- Retirada de Sócios
  SELECT COALESCE(SUM(valor), 0) INTO v_retirada_socios
  FROM transacoes_realizadas tr
  JOIN categorias_financeiras cf ON tr.categoria_id = cf.id
  WHERE tr.user_id = p_user_id
    AND tr.tipo_transacao = 'despesa'
    AND cf.tipo_financeiro = 'retirada_socios'
    AND tr.data_transacao >= p_data_inicio
    AND tr.data_transacao <= p_data_fim;

  -- Cálculos
  v_faturamento_liquido := v_faturamento - v_impostos;
  v_lucro_bruto := v_faturamento_liquido - v_custos_fixos - v_custos_variaveis;
  v_lucro_operacional := v_lucro_bruto - v_despesas_fixas - v_despesas_variaveis;
  v_lucro_liquido := v_lucro_operacional - v_retirada_socios;

  RETURN QUERY SELECT
    v_faturamento,
    v_impostos,
    v_faturamento_liquido,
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

-- ============================================
-- PARTE 4: RECORRÊNCIA DE DESPESAS COM DATA DE TÉRMINO
-- ============================================

-- Adicionar campo de data de término para recorrências
ALTER TABLE lancamentos_previos
ADD COLUMN IF NOT EXISTS data_termino_recorrencia DATE;

-- Criar índice para buscar recorrências ativas
CREATE INDEX IF NOT EXISTS idx_lancamentos_recorrente_ativo 
ON lancamentos_previos(recorrente_id, data_vencimento) 
WHERE recorrente = true AND (data_termino_recorrencia IS NULL OR data_vencimento <= data_termino_recorrencia);

-- Função para gerar próximas parcelas de despesas recorrentes
CREATE OR REPLACE FUNCTION gerar_proximas_parcelas_recorrentes()
RETURNS INTEGER AS $$
DECLARE
  v_lancamento_base RECORD;
  v_nova_data_vencimento DATE;
  v_intervalo_dias INTEGER;
  v_parcelas_geradas INTEGER := 0;
  v_ultima_parcela RECORD;
BEGIN
  -- Buscar todos os lançamentos recorrentes que são a base (recorrente_id IS NULL)
  FOR v_lancamento_base IN 
    SELECT * FROM lancamentos_previos
    WHERE recorrente = true
      AND recorrente_id IS NULL
      AND realizado = false
      AND (data_termino_recorrencia IS NULL OR data_termino_recorrencia >= CURRENT_DATE)
  LOOP
    -- Buscar a última parcela gerada desta recorrência
    SELECT * INTO v_ultima_parcela
    FROM lancamentos_previos
    WHERE recorrente_id = v_lancamento_base.id
    ORDER BY data_vencimento DESC
    LIMIT 1;
    
    -- Se não há parcelas geradas, usar o lançamento base
    IF v_ultima_parcela IS NULL THEN
      v_ultima_parcela := v_lancamento_base;
    END IF;
    
    -- Calcular intervalo baseado na periodicidade (assumindo mensal por padrão)
    -- TODO: Adicionar campo de periodicidade se necessário
    v_intervalo_dias := 30; -- Mensal por padrão
    
    -- Calcular próxima data de vencimento
    v_nova_data_vencimento := v_ultima_parcela.data_vencimento + (v_intervalo_dias || ' days')::INTERVAL;
    
    -- Verificar se a próxima parcela não ultrapassa a data de término
    IF v_lancamento_base.data_termino_recorrencia IS NULL 
       OR v_nova_data_vencimento <= v_lancamento_base.data_termino_recorrencia THEN
      
      -- Verificar se já não existe uma parcela para esta data
      IF NOT EXISTS (
        SELECT 1 FROM lancamentos_previos
        WHERE recorrente_id = v_lancamento_base.id
          AND data_vencimento = v_nova_data_vencimento
      ) THEN
        -- Criar nova parcela
        INSERT INTO lancamentos_previos (
          user_id,
          tipo_lancamento,
          empresa_id,
          centro_custo_id,
          categoria_id,
          descricao,
          valor,
          data_vencimento,
          realizado,
          pagamento_empresa_propria,
          observacoes,
          recorrente,
          recorrente_id
        ) VALUES (
          v_lancamento_base.user_id,
          v_lancamento_base.tipo_lancamento,
          v_lancamento_base.empresa_id,
          v_lancamento_base.centro_custo_id,
          v_lancamento_base.categoria_id,
          v_lancamento_base.descricao,
          v_lancamento_base.valor,
          v_nova_data_vencimento,
          false,
          v_lancamento_base.pagamento_empresa_propria,
          v_lancamento_base.observacoes || ' - Parcela gerada automaticamente',
          true,
          v_lancamento_base.id
        );
        
        v_parcelas_geradas := v_parcelas_geradas + 1;
      END IF;
    END IF;
  END LOOP;
  
  RETURN v_parcelas_geradas;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- FIM DO SCRIPT CONSOLIDADO
-- ============================================
-- Todas as novas funcionalidades foram aplicadas!
-- Execute este script uma única vez no banco de dados.
-- ============================================


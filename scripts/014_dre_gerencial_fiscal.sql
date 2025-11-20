-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Script 14: DRE Gerencial vs Fiscal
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


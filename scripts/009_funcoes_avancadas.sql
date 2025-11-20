-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Parte 9: Funções e Procedures Avançadas
-- ============================================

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

-- Função: Gerar Lançamentos Recorrentes
CREATE OR REPLACE FUNCTION gerar_lancamentos_recorrentes()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER := 0;
  r RECORD;
BEGIN
  -- Buscar lançamentos recorrentes que precisam ser duplicados
  FOR r IN 
    SELECT * FROM lancamentos_previos
    WHERE recorrente = true
      AND recorrente_id IS NULL
      AND data_vencimento < CURRENT_DATE + INTERVAL '30 days'
      AND NOT EXISTS (
        SELECT 1 FROM lancamentos_previos lp2
        WHERE lp2.recorrente_id = lancamentos_previos.id
          AND DATE_TRUNC('month', lp2.data_vencimento) = 
              DATE_TRUNC('month', lancamentos_previos.data_vencimento + INTERVAL '1 month')
      )
  LOOP
    INSERT INTO lancamentos_previos (
      user_id, tipo_lancamento, contrato_id, empresa_id, centro_custo_id,
      categoria_id, descricao, valor, data_vencimento, recorrente,
      recorrente_id, pagamento_empresa_propria, empresa_pagadora_id
    ) VALUES (
      r.user_id, r.tipo_lancamento, r.contrato_id, r.empresa_id, r.centro_custo_id,
      r.categoria_id, r.descricao, r.valor, 
      r.data_vencimento + INTERVAL '1 month',
      true, r.id, r.pagamento_empresa_propria, r.empresa_pagadora_id
    );
    v_count := v_count + 1;
  END LOOP;
  
  RETURN v_count;
END;
$$ LANGUAGE plpgsql;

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

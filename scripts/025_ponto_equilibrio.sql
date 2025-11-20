-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Script 025: Cálculo Automático de Ponto de Equilíbrio
-- ============================================

-- Função para calcular ponto de equilíbrio
CREATE OR REPLACE FUNCTION calcular_ponto_equilibrio(
  p_periodo TEXT DEFAULT NULL
)
RETURNS TABLE (
  custos_fixos_mensais NUMERIC,
  preco_venda_medio NUMERIC,
  custo_variavel_medio NUMERIC,
  margem_contribuicao_unitaria NUMERIC,
  percentual_margem_contribuicao NUMERIC,
  ponto_equilibrio_unidades NUMERIC,
  ponto_equilibrio_receita NUMERIC
) AS $$
DECLARE
  v_custos_fixos NUMERIC := 0;
  v_despesas_fixas NUMERIC := 0;
  v_total_fixos NUMERIC := 0;
  v_receitas_totais NUMERIC := 0;
  v_custos_variaveis NUMERIC := 0;
  v_despesas_variaveis NUMERIC := 0;
  v_total_variaveis NUMERIC := 0;
  v_preco_medio NUMERIC := 0;
  v_custo_variavel_medio NUMERIC := 0;
  v_margem_contribuicao NUMERIC := 0;
  v_percentual_margem NUMERIC := 0;
  v_pe_unidades NUMERIC := 0;
  v_pe_receita NUMERIC := 0;
  v_periodo_inicio DATE;
  v_periodo_fim DATE;
BEGIN
  -- Determinar período
  IF p_periodo IS NULL THEN
    v_periodo_inicio := DATE_TRUNC('month', CURRENT_DATE)::DATE;
    v_periodo_fim := (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month - 1 day')::DATE;
  ELSE
    v_periodo_inicio := TO_DATE(p_periodo || '-01', 'YYYY-MM-DD');
    v_periodo_fim := (DATE_TRUNC('month', v_periodo_inicio) + INTERVAL '1 month - 1 day')::DATE;
  END IF;
  
  -- Calcular custos fixos (do período)
  SELECT COALESCE(SUM(valor), 0) INTO v_custos_fixos
  FROM lancamentos_previos lp
  INNER JOIN categorias_financeiras cf ON lp.categoria_id = cf.id
  WHERE cf.tipo_financeiro = 'custo_fixo'
    AND lp.realizado = true
    AND lp.data_pagamento >= v_periodo_inicio
    AND lp.data_pagamento <= v_periodo_fim;
  
  -- Calcular despesas fixas
  SELECT COALESCE(SUM(valor), 0) INTO v_despesas_fixas
  FROM lancamentos_previos lp
  INNER JOIN categorias_financeiras cf ON lp.categoria_id = cf.id
  WHERE cf.tipo_financeiro = 'despesa_fixa'
    AND lp.realizado = true
    AND lp.data_pagamento >= v_periodo_inicio
    AND lp.data_pagamento <= v_periodo_fim;
  
  v_total_fixos := v_custos_fixos + v_despesas_fixas;
  
  -- Calcular receitas totais
  SELECT COALESCE(SUM(valor), 0) INTO v_receitas_totais
  FROM lancamentos_previos lp
  INNER JOIN categorias_financeiras cf ON lp.categoria_id = cf.id
  WHERE cf.tipo_financeiro = 'faturamento'
    AND lp.realizado = true
    AND lp.data_pagamento >= v_periodo_inicio
    AND lp.data_pagamento <= v_periodo_fim;
  
  -- Calcular custos variáveis
  SELECT COALESCE(SUM(valor), 0) INTO v_custos_variaveis
  FROM lancamentos_previos lp
  INNER JOIN categorias_financeiras cf ON lp.categoria_id = cf.id
  WHERE cf.tipo_financeiro = 'custo_variavel'
    AND lp.realizado = true
    AND lp.data_pagamento >= v_periodo_inicio
    AND lp.data_pagamento <= v_periodo_fim;
  
  -- Calcular despesas variáveis
  SELECT COALESCE(SUM(valor), 0) INTO v_despesas_variaveis
  FROM lancamentos_previos lp
  INNER JOIN categorias_financeiras cf ON lp.categoria_id = cf.id
  WHERE cf.tipo_financeiro = 'despesa_variavel'
    AND lp.realizado = true
    AND lp.data_pagamento >= v_periodo_inicio
    AND lp.data_pagamento <= v_periodo_fim;
  
  v_total_variaveis := v_custos_variaveis + v_despesas_variaveis;
  
  -- Calcular preço médio de venda (assumindo número de vendas baseado em contratos)
  DECLARE
    v_num_vendas INTEGER := 0;
  BEGIN
    SELECT COUNT(*) INTO v_num_vendas
    FROM contratos
    WHERE status = 'ativo'
      AND data_inicio >= v_periodo_inicio
      AND data_inicio <= v_periodo_fim;
    
    IF v_num_vendas > 0 AND v_receitas_totais > 0 THEN
      v_preco_medio := v_receitas_totais / v_num_vendas;
      v_custo_variavel_medio := v_total_variaveis / v_num_vendas;
    ELSE
      -- Se não há vendas, usar valores padrão ou calcular de outra forma
      v_preco_medio := CASE WHEN v_receitas_totais > 0 THEN v_receitas_totais ELSE 1000 END;
      v_custo_variavel_medio := CASE WHEN v_num_vendas > 0 THEN v_total_variaveis / v_num_vendas ELSE v_total_variaveis END;
    END IF;
  END;
  
  -- Calcular margem de contribuição unitária
  v_margem_contribuicao := v_preco_medio - v_custo_variavel_medio;
  
  -- Calcular percentual de margem de contribuição
  IF v_preco_medio > 0 THEN
    v_percentual_margem := (v_margem_contribuicao / v_preco_medio) * 100;
  END IF;
  
  -- Calcular ponto de equilíbrio em unidades
  IF v_margem_contribuicao > 0 THEN
    v_pe_unidades := CEIL(v_total_fixos / v_margem_contribuicao);
  ELSE
    v_pe_unidades := 0;
  END IF;
  
  -- Calcular ponto de equilíbrio em receita
  v_pe_receita := v_pe_unidades * v_preco_medio;
  
  RETURN QUERY
  SELECT
    v_total_fixos as custos_fixos_mensais,
    v_preco_medio as preco_venda_medio,
    v_custo_variavel_medio as custo_variavel_medio,
    v_margem_contribuicao as margem_contribuicao_unitaria,
    v_percentual_margem as percentual_margem_contribuicao,
    v_pe_unidades as ponto_equilibrio_unidades,
    v_pe_receita as ponto_equilibrio_receita;
END;
$$ LANGUAGE plpgsql;


-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Script 024: DFC (Demonstração de Fluxo de Caixa)
-- ============================================

-- Função para calcular DFC (Demonstração de Fluxo de Caixa)
CREATE OR REPLACE FUNCTION calcular_dfc(
  p_data_inicio DATE,
  p_data_fim DATE
)
RETURNS TABLE (
  -- Operacional
  receitas_operacionais NUMERIC,
  despesas_operacionais NUMERIC,
  fluxo_operacional NUMERIC,
  
  -- Investimento
  compras_ativos NUMERIC,
  vendas_ativos NUMERIC,
  fluxo_investimento NUMERIC,
  
  -- Financiamento
  emprestimos NUMERIC,
  pagamentos_dividas NUMERIC,
  fluxo_financiamento NUMERIC,
  
  -- Saldo
  saldo_inicial NUMERIC,
  saldo_final NUMERIC
) AS $$
DECLARE
  v_receitas NUMERIC := 0;
  v_despesas NUMERIC := 0;
  v_compras_ativos NUMERIC := 0;
  v_vendas_ativos NUMERIC := 0;
  v_emprestimos NUMERIC := 0;
  v_pagamentos_dividas NUMERIC := 0;
  v_saldo_inicial NUMERIC := 0;
BEGIN
  -- FLUXO OPERACIONAL
  -- Receitas operacionais (contas a receber realizadas)
  SELECT COALESCE(SUM(valor), 0) INTO v_receitas
  FROM lancamentos_previos
  WHERE tipo_lancamento = 'conta_receber'
    AND realizado = true
    AND data_pagamento >= p_data_inicio
    AND data_pagamento <= p_data_fim;
  
  -- Despesas operacionais (contas a pagar realizadas)
  SELECT COALESCE(SUM(valor), 0) INTO v_despesas
  FROM lancamentos_previos
  WHERE tipo_lancamento = 'conta_pagar'
    AND realizado = true
    AND data_pagamento >= p_data_inicio
    AND data_pagamento <= p_data_fim;
  
  -- FLUXO DE INVESTIMENTO
  -- Compras de ativos (categoria específica ou pedidos de compra de produtos)
  SELECT COALESCE(SUM(valor_total), 0) INTO v_compras_ativos
  FROM pedidos_compra
  WHERE tipo_pedido = 'produto'
    AND status IN ('aprovado', 'recebido')
    AND data_pedido >= p_data_inicio
    AND data_pedido <= p_data_fim;
  
  -- Vendas de ativos (será implementado quando houver sistema de ativos)
  v_vendas_ativos := 0;
  
  -- FLUXO DE FINANCIAMENTO
  -- Empréstimos (categoria 'aporte_financeiro')
  SELECT COALESCE(SUM(valor), 0) INTO v_emprestimos
  FROM lancamentos_previos lp
  INNER JOIN categorias_financeiras cf ON lp.categoria_id = cf.id
  WHERE lp.tipo_lancamento = 'conta_receber'
    AND cf.tipo_financeiro = 'aporte_financeiro'
    AND lp.realizado = true
    AND lp.data_pagamento >= p_data_inicio
    AND lp.data_pagamento <= p_data_fim;
  
  -- Pagamentos de dívidas (categoria específica ou retiradas de sócios)
  SELECT COALESCE(SUM(valor), 0) INTO v_pagamentos_dividas
  FROM lancamentos_previos lp
  INNER JOIN categorias_financeiras cf ON lp.categoria_id = cf.id
  WHERE lp.tipo_lancamento = 'conta_pagar'
    AND (cf.tipo_financeiro = 'retirada_socios' OR cf.tipo_financeiro = 'aporte_financeiro')
    AND lp.realizado = true
    AND lp.data_pagamento >= p_data_inicio
    AND lp.data_pagamento <= p_data_fim;
  
  -- Saldo inicial (soma de todas as contas bancárias no início do período)
  SELECT COALESCE(SUM(saldo_inicial), 0) INTO v_saldo_inicial
  FROM contas_bancarias
  WHERE ativo = true;
  
  RETURN QUERY
  SELECT
    v_receitas as receitas_operacionais,
    v_despesas as despesas_operacionais,
    v_receitas - v_despesas as fluxo_operacional,
    v_compras_ativos as compras_ativos,
    v_vendas_ativos as vendas_ativos,
    v_vendas_ativos - v_compras_ativos as fluxo_investimento,
    v_emprestimos as emprestimos,
    v_pagamentos_dividas as pagamentos_dividas,
    v_emprestimos - v_pagamentos_dividas as fluxo_financiamento,
    v_saldo_inicial as saldo_inicial,
    v_saldo_inicial + (v_receitas - v_despesas) + (v_vendas_ativos - v_compras_ativos) + (v_emprestimos - v_pagamentos_dividas) as saldo_final;
END;
$$ LANGUAGE plpgsql;


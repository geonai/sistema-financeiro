-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Script 023: Saldos Projetados
-- ============================================

-- Função para calcular saldo projetado de vendas (contas a receber não realizadas)
CREATE OR REPLACE FUNCTION calcular_saldo_projetado_vendas()
RETURNS NUMERIC AS $$
DECLARE
  v_total NUMERIC := 0;
BEGIN
  SELECT COALESCE(SUM(valor), 0) INTO v_total
  FROM lancamentos_previos
  WHERE tipo_lancamento = 'conta_receber'
    AND realizado = false
    AND data_vencimento >= CURRENT_DATE;
  
  RETURN v_total;
END;
$$ LANGUAGE plpgsql;

-- Função para calcular saldo projetado de compras (contas a pagar não realizadas)
CREATE OR REPLACE FUNCTION calcular_saldo_projetado_compras()
RETURNS NUMERIC AS $$
DECLARE
  v_total NUMERIC := 0;
BEGIN
  SELECT COALESCE(SUM(valor), 0) INTO v_total
  FROM lancamentos_previos
  WHERE tipo_lancamento = 'conta_pagar'
    AND realizado = false
    AND data_vencimento >= CURRENT_DATE;
  
  RETURN v_total;
END;
$$ LANGUAGE plpgsql;

-- Função consolidada para calcular saldos projetados
CREATE OR REPLACE FUNCTION calcular_saldo_projetado()
RETURNS TABLE (
  saldo_venda_projetado NUMERIC,
  saldo_compra_projetado NUMERIC,
  saldo_projetado NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    calcular_saldo_projetado_vendas() as saldo_venda_projetado,
    calcular_saldo_projetado_compras() as saldo_compra_projetado,
    calcular_saldo_projetado_vendas() - calcular_saldo_projetado_compras() as saldo_projetado;
END;
$$ LANGUAGE plpgsql;


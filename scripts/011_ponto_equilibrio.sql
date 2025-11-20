-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Script 11: Ponto de Equilíbrio
-- ============================================

-- Tabela para armazenar cálculos de ponto de equilíbrio
CREATE TABLE IF NOT EXISTS ponto_equilibrio (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  preco_venda_unitario NUMERIC(15,2) NOT NULL,
  custo_variavel_unitario NUMERIC(15,2) NOT NULL,
  gastos_fixos_mensais NUMERIC(15,2) NOT NULL,
  margem_contribuicao_unitaria NUMERIC(15,2) GENERATED ALWAYS AS (preco_venda_unitario - custo_variavel_unitario) STORED,
  percentual_margem_contribuicao NUMERIC(5,2) GENERATED ALWAYS AS (
    CASE 
      WHEN preco_venda_unitario > 0 
      THEN ((preco_venda_unitario - custo_variavel_unitario) / preco_venda_unitario) * 100
      ELSE 0
    END
  ) STORED,
  ponto_equilibrio_receita NUMERIC(15,2) GENERATED ALWAYS AS (
    CASE 
      WHEN preco_venda_unitario > custo_variavel_unitario
      THEN gastos_fixos_mensais / ((preco_venda_unitario - custo_variavel_unitario) / preco_venda_unitario)
      ELSE 0
    END
  ) STORED,
  ponto_equilibrio_unidades NUMERIC(15,2) GENERATED ALWAYS AS (
    CASE 
      WHEN (preco_venda_unitario - custo_variavel_unitario) > 0
      THEN gastos_fixos_mensais / (preco_venda_unitario - custo_variavel_unitario)
      ELSE 0
    END
  ) STORED,
  descricao TEXT,
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ponto_equilibrio_user ON ponto_equilibrio(user_id);
CREATE INDEX IF NOT EXISTS idx_ponto_equilibrio_data ON ponto_equilibrio(data_criacao DESC);

-- Função para calcular gastos fixos mensais automaticamente
CREATE OR REPLACE FUNCTION calcular_gastos_fixos_mensais(p_user_id UUID, p_periodo TEXT DEFAULT NULL)
RETURNS NUMERIC(15,2) AS $$
DECLARE
  v_total NUMERIC(15,2) := 0;
  v_periodo_inicio DATE;
  v_periodo_fim DATE;
BEGIN
  -- Se período não especificado, usar mês atual
  IF p_periodo IS NULL THEN
    v_periodo_inicio := DATE_TRUNC('month', CURRENT_DATE)::DATE;
    v_periodo_fim := (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month - 1 day')::DATE;
  ELSE
    v_periodo_inicio := TO_DATE(p_periodo || '-01', 'YYYY-MM-DD');
    v_periodo_fim := (DATE_TRUNC('month', v_periodo_inicio) + INTERVAL '1 month - 1 day')::DATE;
  END IF;

  -- Somar custos fixos e despesas fixas das transações realizadas
  SELECT COALESCE(SUM(valor), 0) INTO v_total
  FROM transacoes_realizadas tr
  JOIN categorias_financeiras cf ON tr.categoria_id = cf.id
  WHERE tr.user_id = p_user_id
    AND tr.data_transacao >= v_periodo_inicio
    AND tr.data_transacao <= v_periodo_fim
    AND cf.tipo_financeiro IN ('custo_fixo', 'despesa_fixa');

  RETURN v_total;
END;
$$ LANGUAGE plpgsql;

-- Row Level Security
ALTER TABLE ponto_equilibrio ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "ponto_equilibrio_own" ON ponto_equilibrio;
CREATE POLICY "ponto_equilibrio_own" ON ponto_equilibrio
  FOR ALL USING (auth.uid() = user_id);


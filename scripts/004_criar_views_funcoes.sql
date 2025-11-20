-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Parte 4: Views e Funções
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

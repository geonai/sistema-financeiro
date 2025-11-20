-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Script 15: Recorrência de Despesas Fixas com Data de Término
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


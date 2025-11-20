-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Script 12: Parcelamento de Contratos
-- ============================================

-- Adicionar campos de parcelamento na tabela contratos
ALTER TABLE contratos 
ADD COLUMN IF NOT EXISTS parcelado BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS numero_parcelas INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS periodicidade TEXT DEFAULT 'mensal' CHECK (periodicidade IN ('diaria', 'semanal', 'quinzenal', 'mensal', 'bimestral', 'trimestral', 'semestral', 'anual')),
ADD COLUMN IF NOT EXISTS dia_vencimento INTEGER DEFAULT 10 CHECK (dia_vencimento >= 1 AND dia_vencimento <= 31);

-- Adicionar campo para rastrear qual parcela é cada lançamento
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

-- Função para gerar parcelas automaticamente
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
  v_lancamento_id UUID;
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


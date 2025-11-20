-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Script 021: Renovação Automática de Contratos
-- ============================================

-- Função para renovar um contrato
CREATE OR REPLACE FUNCTION renovar_contrato(
  p_contrato_id UUID
)
RETURNS UUID AS $$
DECLARE
  v_contrato_antigo RECORD;
  v_novo_contrato_id UUID;
  v_duracao_dias INTEGER;
  v_nova_data_inicio DATE;
  v_nova_data_fim DATE;
BEGIN
  -- Buscar dados do contrato atual
  SELECT * INTO v_contrato_antigo
  FROM contratos
  WHERE id = p_contrato_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Contrato não encontrado';
  END IF;
  
  -- Calcular duração do contrato original
  IF v_contrato_antigo.data_fim IS NOT NULL AND v_contrato_antigo.data_inicio IS NOT NULL THEN
    v_duracao_dias := v_contrato_antigo.data_fim - v_contrato_antigo.data_inicio;
  ELSE
    -- Se não tem data fim, assumir 1 ano (365 dias)
    v_duracao_dias := 365;
  END IF;
  
  -- Nova data de início = data fim do contrato anterior (ou hoje se não tiver data fim)
  IF v_contrato_antigo.data_fim IS NOT NULL THEN
    v_nova_data_inicio := v_contrato_antigo.data_fim;
  ELSE
    v_nova_data_inicio := CURRENT_DATE;
  END IF;
  
  -- Nova data fim = nova data início + duração
  v_nova_data_fim := v_nova_data_inicio + (v_duracao_dias || ' days')::INTERVAL;
  
  -- Criar novo contrato baseado no anterior
  INSERT INTO contratos (
    user_id,
    numero_contrato,
    empresa_id,
    centro_custo_id,
    tipo_contrato,
    descricao,
    valor_total,
    valor_pago,
    data_inicio,
    data_fim,
    status,
    observacoes,
    tipo_documento,
    dias_aviso_vencimento,
    parcelado,
    numero_parcelas,
    periodicidade,
    dia_vencimento,
    metodo_pagamento
  )
  VALUES (
    v_contrato_antigo.user_id,
    v_contrato_antigo.numero_contrato || '-REN-' || TO_CHAR(CURRENT_DATE, 'YYYYMMDD'),
    v_contrato_antigo.empresa_id,
    v_contrato_antigo.centro_custo_id,
    v_contrato_antigo.tipo_contrato,
    'RENOVAÇÃO: ' || v_contrato_antigo.descricao,
    v_contrato_antigo.valor_total,
    0,
    v_nova_data_inicio,
    v_nova_data_fim,
    'ativo',
    'Contrato renovado automaticamente em ' || CURRENT_DATE,
    v_contrato_antigo.tipo_documento,
    v_contrato_antigo.dias_aviso_vencimento,
    v_contrato_antigo.parcelado,
    v_contrato_antigo.numero_parcelas,
    v_contrato_antigo.periodicidade,
    v_contrato_antigo.dia_vencimento,
    v_contrato_antigo.metodo_pagamento
  )
  RETURNING id INTO v_novo_contrato_id;
  
  -- Se o contrato era parcelado, gerar parcelas para o novo contrato
  IF v_contrato_antigo.parcelado = true AND v_contrato_antigo.numero_parcelas IS NOT NULL THEN
    -- Buscar categoria de faturamento
    DECLARE
      v_categoria_id UUID;
    BEGIN
      SELECT id INTO v_categoria_id
      FROM categorias_financeiras
      WHERE user_id = v_contrato_antigo.user_id
        AND tipo_financeiro = 'faturamento'
        AND ativo = true
      LIMIT 1;
      
      -- Gerar parcelas
      PERFORM gerar_parcelas_contrato(
        v_novo_contrato_id,
        v_contrato_antigo.valor_total,
        v_contrato_antigo.numero_parcelas,
        v_contrato_antigo.periodicidade,
        v_nova_data_inicio,
        v_contrato_antigo.dia_vencimento,
        v_contrato_antigo.empresa_id,
        v_contrato_antigo.centro_custo_id,
        v_categoria_id,
        v_contrato_antigo.user_id
      );
    END;
  END IF;
  
  -- Atualizar status do contrato antigo para encerrado
  UPDATE contratos
  SET status = 'encerrado',
      observacoes = COALESCE(observacoes || E'\n', '') || 'Renovado em ' || CURRENT_DATE || '. Novo contrato: ' || v_novo_contrato_id
  WHERE id = p_contrato_id;
  
  RETURN v_novo_contrato_id;
END;
$$ LANGUAGE plpgsql;

-- Função para verificar contratos próximos ao vencimento e criar notificações
CREATE OR REPLACE FUNCTION verificar_renovacoes_contratos()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER := 0;
  r RECORD;
  v_dias_restantes INTEGER;
BEGIN
  FOR r IN 
    SELECT 
      c.id,
      c.user_id,
      c.numero_contrato,
      c.descricao,
      c.data_fim,
      c.empresa_id,
      e.nome_razao_social as empresa_nome
    FROM contratos c
    LEFT JOIN empresas e ON c.empresa_id = e.id
    WHERE c.status = 'ativo'
      AND c.data_fim IS NOT NULL
      AND c.data_fim >= CURRENT_DATE
      AND c.data_fim <= CURRENT_DATE + INTERVAL '30 days'
      AND NOT EXISTS (
        SELECT 1 FROM notificacoes n
        WHERE n.user_id = c.user_id
          AND n.tipo = 'renovacao'
          AND n.link LIKE '%' || c.id::TEXT || '%'
          AND n.data_criacao::DATE >= CURRENT_DATE - INTERVAL '1 day'
      )
  LOOP
    v_dias_restantes := r.data_fim - CURRENT_DATE;
    
    -- Criar notificação para 30, 15, 7 dias antes
    IF v_dias_restantes IN (30, 15, 7) THEN
      INSERT INTO notificacoes (user_id, tipo, titulo, mensagem, link)
      VALUES (
        r.user_id,
        'renovacao',
        'Contrato Próximo ao Vencimento',
        'O contrato ' || r.numero_contrato || ' (' || r.empresa_nome || ') vence em ' || v_dias_restantes || ' dia(s). Considere renovar.',
        '/dashboard/financeiro/contratos?contrato=' || r.id
      );
      v_count := v_count + 1;
    END IF;
  END LOOP;
  
  RETURN v_count;
END;
$$ LANGUAGE plpgsql;


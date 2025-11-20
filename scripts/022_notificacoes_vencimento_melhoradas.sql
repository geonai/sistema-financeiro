-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Script 022: Melhorias em Notificações de Vencimento
-- ============================================

-- Atualizar tipo de notificação para incluir 'renovacao'
ALTER TABLE notificacoes
DROP CONSTRAINT IF EXISTS notificacoes_tipo_check;

ALTER TABLE notificacoes
ADD CONSTRAINT notificacoes_tipo_check 
CHECK (tipo IN ('vencimento', 'alerta', 'meta', 'aprovacao', 'geral', 'renovacao'));

-- Função melhorada: Criar notificação de vencimento (3 dias antes)
CREATE OR REPLACE FUNCTION criar_notificacao_vencimento()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER := 0;
  r RECORD;
  v_dias_restantes INTEGER;
  v_titulo TEXT;
  v_mensagem TEXT;
BEGIN
  FOR r IN 
    SELECT DISTINCT ON (lp.user_id, lp.id)
      lp.user_id,
      lp.id,
      lp.descricao,
      lp.valor,
      lp.data_vencimento,
      lp.tipo_lancamento,
      lp.contrato_id,
      lp.boleto_url,
      lp.pix_qrcode,
      lp.link_pagamento,
      c.metodo_pagamento,
      c.numero_contrato,
      e.nome_razao_social as empresa_nome
    FROM lancamentos_previos lp
    LEFT JOIN contratos c ON lp.contrato_id = c.id
    LEFT JOIN empresas e ON lp.empresa_id = e.id
    WHERE lp.realizado = false
      AND lp.data_vencimento >= CURRENT_DATE
      AND lp.data_vencimento <= CURRENT_DATE + INTERVAL '3 days'
      AND NOT EXISTS (
        SELECT 1 FROM notificacoes n
        WHERE n.user_id = lp.user_id
          AND n.tipo = 'vencimento'
          AND n.link LIKE '%' || lp.id::TEXT || '%'
          AND n.data_criacao::DATE = CURRENT_DATE
      )
  LOOP
    v_dias_restantes := r.data_vencimento - CURRENT_DATE;
    
    -- Definir título e mensagem baseado nos dias restantes
    IF v_dias_restantes = 0 THEN
      v_titulo := 'Vencimento Hoje';
      v_mensagem := r.descricao || ' - R$ ' || TO_CHAR(r.valor, 'FM999G999G990D00') || ' vence hoje!';
    ELSIF v_dias_restantes = 1 THEN
      v_titulo := 'Vencimento Amanhã';
      v_mensagem := r.descricao || ' - R$ ' || TO_CHAR(r.valor, 'FM999G999G990D00') || ' vence amanhã';
    ELSIF v_dias_restantes = 2 THEN
      v_titulo := 'Vencimento em 2 Dias';
      v_mensagem := r.descricao || ' - R$ ' || TO_CHAR(r.valor, 'FM999G999G990D00') || ' vence em 2 dias';
    ELSE
      v_titulo := 'Vencimento em 3 Dias';
      v_mensagem := r.descricao || ' - R$ ' || TO_CHAR(r.valor, 'FM999G999G990D00') || ' vence em 3 dias';
    END IF;
    
    -- Adicionar informações de método de pagamento se disponível
    IF r.metodo_pagamento IS NOT NULL THEN
      v_mensagem := v_mensagem || E'\nMétodo de pagamento: ' || 
        CASE r.metodo_pagamento
          WHEN 'boleto' THEN 'Boleto'
          WHEN 'pix' THEN 'Pix'
          WHEN 'cartao_credito' THEN 'Cartão de Crédito'
          WHEN 'link_pagamento' THEN 'Link de Pagamento'
          ELSE r.metodo_pagamento
        END;
      
      -- Adicionar links se disponíveis
      IF r.boleto_url IS NOT NULL THEN
        v_mensagem := v_mensagem || E'\nBoleto: ' || r.boleto_url;
      END IF;
      
      IF r.pix_qrcode IS NOT NULL THEN
        v_mensagem := v_mensagem || E'\nPix QR Code disponível';
      END IF;
      
      IF r.link_pagamento IS NOT NULL THEN
        v_mensagem := v_mensagem || E'\nLink: ' || r.link_pagamento;
      END IF;
    END IF;
    
    INSERT INTO notificacoes (user_id, tipo, titulo, mensagem, link)
    VALUES (
      r.user_id,
      'vencimento',
      v_titulo,
      v_mensagem,
      '/dashboard/financeiro/contas-' || 
        CASE WHEN r.tipo_lancamento = 'conta_pagar' THEN 'pagar' ELSE 'receber' END ||
        '?lancamento=' || r.id
    );
    v_count := v_count + 1;
  END LOOP;
  
  RETURN v_count;
END;
$$ LANGUAGE plpgsql;


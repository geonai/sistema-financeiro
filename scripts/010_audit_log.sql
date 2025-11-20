-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Parte 10: Auditoria e Histórico
-- ============================================

-- Tabela de Auditoria (Audit Log)
CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  tabela TEXT NOT NULL,
  registro_id UUID NOT NULL,
  acao TEXT NOT NULL CHECK (acao IN ('INSERT', 'UPDATE', 'DELETE')),
  dados_antigos JSONB,
  dados_novos JSONB,
  ip_address INET,
  user_agent TEXT,
  data_criacao TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_user ON audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_tabela ON audit_log(tabela);
CREATE INDEX IF NOT EXISTS idx_audit_registro ON audit_log(registro_id);
CREATE INDEX IF NOT EXISTS idx_audit_data ON audit_log(data_criacao);

-- RLS
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "audit_log_own" ON audit_log;
CREATE POLICY "audit_log_own" ON audit_log FOR SELECT USING (auth.uid() = user_id);

-- Função genérica de auditoria
CREATE OR REPLACE FUNCTION audit_trigger_func()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO audit_log (user_id, tabela, registro_id, acao, dados_novos)
    VALUES (NEW.user_id, TG_TABLE_NAME, NEW.id, 'INSERT', row_to_json(NEW)::JSONB);
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO audit_log (user_id, tabela, registro_id, acao, dados_antigos, dados_novos)
    VALUES (NEW.user_id, TG_TABLE_NAME, NEW.id, 'UPDATE', row_to_json(OLD)::JSONB, row_to_json(NEW)::JSONB);
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO audit_log (user_id, tabela, registro_id, acao, dados_antigos)
    VALUES (OLD.user_id, TG_TABLE_NAME, OLD.id, 'DELETE', row_to_json(OLD)::JSONB);
    RETURN OLD;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Aplicar trigger de auditoria nas tabelas principais
DROP TRIGGER IF EXISTS audit_transacoes_realizadas ON transacoes_realizadas;
CREATE TRIGGER audit_transacoes_realizadas
AFTER INSERT OR UPDATE OR DELETE ON transacoes_realizadas
FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();

DROP TRIGGER IF EXISTS audit_lancamentos_previos ON lancamentos_previos;
CREATE TRIGGER audit_lancamentos_previos
AFTER INSERT OR UPDATE OR DELETE ON lancamentos_previos
FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();

DROP TRIGGER IF EXISTS audit_contratos ON contratos;
CREATE TRIGGER audit_contratos
AFTER INSERT OR UPDATE OR DELETE ON contratos
FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();

DROP TRIGGER IF EXISTS audit_contas_bancarias ON contas_bancarias;
CREATE TRIGGER audit_contas_bancarias
AFTER INSERT OR UPDATE OR DELETE ON contas_bancarias
FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();

-- Tabela de Notificações
CREATE TABLE IF NOT EXISTS notificacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('vencimento', 'alerta', 'meta', 'aprovacao', 'geral')),
  titulo TEXT NOT NULL,
  mensagem TEXT NOT NULL,
  link TEXT,
  lida BOOLEAN DEFAULT false,
  data_criacao TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notificacoes_user ON notificacoes(user_id);
CREATE INDEX IF NOT EXISTS idx_notificacoes_lida ON notificacoes(lida) WHERE lida = false;

-- RLS
ALTER TABLE notificacoes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "notificacoes_own" ON notificacoes;
CREATE POLICY "notificacoes_own" ON notificacoes FOR ALL USING (auth.uid() = user_id);

-- Função: Criar notificação de vencimento
CREATE OR REPLACE FUNCTION criar_notificacao_vencimento()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER := 0;
  r RECORD;
BEGIN
  FOR r IN 
    SELECT DISTINCT ON (lp.user_id, lp.id)
      lp.user_id,
      lp.id,
      lp.descricao,
      lp.valor,
      lp.data_vencimento,
      lp.tipo_lancamento
    FROM lancamentos_previos lp
    WHERE lp.realizado = false
      AND lp.data_vencimento = CURRENT_DATE + INTERVAL '1 day'
      AND NOT EXISTS (
        SELECT 1 FROM notificacoes n
        WHERE n.user_id = lp.user_id
          AND n.tipo = 'vencimento'
          AND n.link LIKE '%' || lp.id::TEXT || '%'
          AND n.data_criacao::DATE = CURRENT_DATE
      )
  LOOP
    INSERT INTO notificacoes (user_id, tipo, titulo, mensagem, link)
    VALUES (
      r.user_id,
      'vencimento',
      'Vencimento Amanhã',
      r.descricao || ' - R$ ' || r.valor || ' vence amanhã',
      '/dashboard/financeiro/contas-' || 
        CASE WHEN r.tipo_lancamento = 'conta_pagar' THEN 'pagar' ELSE 'receber' END
    );
    v_count := v_count + 1;
  END LOOP;
  
  RETURN v_count;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Script 020: Alterar validade de propostas para usar parcelas
-- ============================================

-- Adicionar coluna validade_parcelas
ALTER TABLE propostas_comerciais
ADD COLUMN IF NOT EXISTS validade_parcelas INTEGER;

-- Migrar dados existentes: se validade_dias existe, converter para parcelas (assumindo 1 mês = 1 parcela)
-- Se validade_dias = 15, então validade_parcelas = 1 (aproximadamente)
UPDATE propostas_comerciais
SET validade_parcelas = CASE
  WHEN validade_dias <= 15 THEN 1
  WHEN validade_dias <= 30 THEN 1
  WHEN validade_dias <= 60 THEN 2
  WHEN validade_dias <= 90 THEN 3
  WHEN validade_dias <= 120 THEN 4
  WHEN validade_dias <= 150 THEN 5
  WHEN validade_dias <= 180 THEN 6
  ELSE CEIL(validade_dias / 30.0)::INTEGER
END
WHERE validade_parcelas IS NULL;

-- Definir padrão para validade_parcelas
ALTER TABLE propostas_comerciais
ALTER COLUMN validade_parcelas SET DEFAULT 1;

-- Manter validade_dias por enquanto para compatibilidade (será removido depois)
-- ALTER TABLE propostas_comerciais DROP COLUMN IF EXISTS validade_dias;


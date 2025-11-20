-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Script 10: Atualizações em Metas e Contratos
-- ============================================

-- Adicionar campo quinzena nas metas (1 ou 2 para metas quinzenais)
ALTER TABLE metas_financeiras
ADD COLUMN IF NOT EXISTS quinzena INTEGER CHECK (quinzena IS NULL OR quinzena IN (1, 2));

-- Adicionar campos de documento em contratos
ALTER TABLE contratos
ADD COLUMN IF NOT EXISTS tipo_documento TEXT CHECK (tipo_documento IS NULL OR tipo_documento IN ('nota_fiscal', 'recibo_pagamento', 'nenhum')) DEFAULT 'nenhum',
ADD COLUMN IF NOT EXISTS documento_url TEXT,
ADD COLUMN IF NOT EXISTS dias_aviso_vencimento INTEGER DEFAULT 10,
ADD COLUMN IF NOT EXISTS data_ultimo_envio_documento TIMESTAMPTZ;

-- Criar índice para buscar contratos próximos do vencimento
CREATE INDEX IF NOT EXISTS idx_contratos_data_fim ON contratos(data_fim) WHERE data_fim IS NOT NULL AND status = 'ativo';


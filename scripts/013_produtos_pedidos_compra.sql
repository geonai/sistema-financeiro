-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Script 13: Produtos e Pedidos de Compra
-- ============================================

-- Tabela de Produtos
CREATE TABLE IF NOT EXISTS produtos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  codigo TEXT,
  nome TEXT NOT NULL,
  descricao TEXT,
  unidade_medida TEXT DEFAULT 'UN' CHECK (unidade_medida IN ('UN', 'KG', 'LT', 'MT', 'M2', 'M3', 'CX', 'PC')),
  categoria_produto TEXT,
  fornecedor_id UUID REFERENCES empresas(id) ON DELETE SET NULL,
  preco_compra NUMERIC(15,2) DEFAULT 0,
  preco_venda NUMERIC(15,2) DEFAULT 0,
  estoque_atual NUMERIC(15,3) DEFAULT 0,
  estoque_minimo NUMERIC(15,3) DEFAULT 0,
  ativo BOOLEAN DEFAULT true,
  observacoes TEXT,
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, codigo) WHERE codigo IS NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_produtos_user ON produtos(user_id);
CREATE INDEX IF NOT EXISTS idx_produtos_ativo ON produtos(ativo) WHERE ativo = true;
CREATE INDEX IF NOT EXISTS idx_produtos_fornecedor ON produtos(fornecedor_id);

-- Tabela de Pedidos de Compra
CREATE TABLE IF NOT EXISTS pedidos_compra (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  numero_pedido TEXT NOT NULL,
  fornecedor_id UUID REFERENCES empresas(id) ON DELETE SET NULL,
  centro_custo_id UUID REFERENCES centros_custo(id) ON DELETE SET NULL,
  tipo_pedido TEXT DEFAULT 'produto' CHECK (tipo_pedido IN ('produto', 'servico')),
  descricao TEXT NOT NULL,
  valor_total NUMERIC(15,2) NOT NULL DEFAULT 0,
  data_pedido DATE NOT NULL,
  data_vencimento DATE,
  prazo_entrega TEXT,
  status TEXT DEFAULT 'pendente' CHECK (status IN ('pendente', 'aprovado', 'recebido', 'cancelado', 'parcial')),
  parcelado BOOLEAN DEFAULT false,
  numero_parcelas INTEGER DEFAULT 1,
  periodicidade TEXT DEFAULT 'mensal' CHECK (periodicidade IN ('diaria', 'semanal', 'quinzenal', 'mensal', 'bimestral', 'trimestral', 'semestral', 'anual')),
  dia_vencimento INTEGER DEFAULT 10 CHECK (dia_vencimento >= 1 AND dia_vencimento <= 31),
  observacoes TEXT,
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, numero_pedido)
);

CREATE INDEX IF NOT EXISTS idx_pedidos_user ON pedidos_compra(user_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_fornecedor ON pedidos_compra(fornecedor_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_status ON pedidos_compra(status);

-- Tabela de Itens do Pedido de Compra
CREATE TABLE IF NOT EXISTS pedidos_compra_itens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id UUID NOT NULL REFERENCES pedidos_compra(id) ON DELETE CASCADE,
  produto_id UUID REFERENCES produtos(id) ON DELETE SET NULL,
  nome_produto TEXT NOT NULL,
  quantidade NUMERIC(15,3) NOT NULL,
  valor_unitario NUMERIC(15,2) NOT NULL,
  valor_total NUMERIC(15,2) NOT NULL,
  descricao TEXT,
  data_criacao TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pedidos_itens_pedido ON pedidos_compra_itens(pedido_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_itens_produto ON pedidos_compra_itens(produto_id);

-- Tabela de Notas Fiscais (base para Sefaz)
CREATE TABLE IF NOT EXISTS notas_fiscais (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  pedido_compra_id UUID REFERENCES pedidos_compra(id) ON DELETE SET NULL,
  numero_nf TEXT NOT NULL,
  serie_nf TEXT,
  chave_acesso TEXT,
  fornecedor_id UUID REFERENCES empresas(id) ON DELETE SET NULL,
  tipo_nf TEXT DEFAULT 'entrada' CHECK (tipo_nf IN ('entrada', 'saida')),
  valor_total NUMERIC(15,2) NOT NULL,
  data_emissao DATE NOT NULL,
  data_vencimento DATE,
  status_sefaz TEXT DEFAULT 'pendente' CHECK (status_sefaz IN ('pendente', 'validada', 'rejeitada', 'cancelada')),
  xml_url TEXT,
  pdf_url TEXT,
  observacoes TEXT,
  data_criacao TIMESTAMPTZ DEFAULT NOW(),
  data_atualizacao TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, numero_nf, serie_nf)
);

CREATE INDEX IF NOT EXISTS idx_notas_user ON notas_fiscais(user_id);
CREATE INDEX IF NOT EXISTS idx_notas_pedido ON notas_fiscais(pedido_compra_id);
CREATE INDEX IF NOT EXISTS idx_notas_sefaz ON notas_fiscais(status_sefaz);

-- Função para gerar parcelas de pedido de compra
CREATE OR REPLACE FUNCTION gerar_parcelas_pedido_compra(
  p_pedido_id UUID,
  p_valor_total NUMERIC,
  p_numero_parcelas INTEGER,
  p_periodicidade TEXT,
  p_data_pedido DATE,
  p_dia_vencimento INTEGER,
  p_fornecedor_id UUID,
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
BEGIN
  -- Calcular valor da parcela
  v_valor_parcela := p_valor_total / p_numero_parcelas;
  
  -- Determinar intervalo em dias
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
    v_data_vencimento := p_data_pedido + (v_intervalo_dias * (v_parcela_atual - 1))::INTERVAL;
    
    -- Ajustar para o dia de vencimento especificado
    IF p_dia_vencimento IS NOT NULL THEN
      v_data_vencimento := DATE_TRUNC('month', v_data_vencimento) + (p_dia_vencimento - 1)::INTERVAL;
    END IF;
    
    -- Criar descrição da parcela
    v_descricao := 'Parcela ' || v_parcela_atual || '/' || p_numero_parcelas || ' - Pedido de Compra';
    
    -- Inserir lançamento prévio (conta a pagar)
    INSERT INTO lancamentos_previos (
      user_id,
      tipo_lancamento,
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
      'conta_pagar',
      p_fornecedor_id,
      p_centro_custo_id,
      p_categoria_id,
      v_descricao,
      v_valor_parcela,
      v_data_vencimento,
      v_parcela_atual,
      p_numero_parcelas,
      false,
      true,
      'Parcela gerada automaticamente do pedido de compra'
    );
  END LOOP;
  
  RETURN p_numero_parcelas;
END;
$$ LANGUAGE plpgsql;

-- Row Level Security
ALTER TABLE produtos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "produtos_own" ON produtos;
CREATE POLICY "produtos_own" ON produtos
  FOR ALL USING (auth.uid() = user_id);

ALTER TABLE pedidos_compra ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pedidos_compra_own" ON pedidos_compra;
CREATE POLICY "pedidos_compra_own" ON pedidos_compra
  FOR ALL USING (auth.uid() = user_id);

ALTER TABLE pedidos_compra_itens ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pedidos_compra_itens_own" ON pedidos_compra_itens;
CREATE POLICY "pedidos_compra_itens_own" ON pedidos_compra_itens
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM pedidos_compra pc
      WHERE pc.id = pedidos_compra_itens.pedido_id
      AND pc.user_id = auth.uid()
    )
  );

ALTER TABLE notas_fiscais ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "notas_fiscais_own" ON notas_fiscais;
CREATE POLICY "notas_fiscais_own" ON notas_fiscais
  FOR ALL USING (auth.uid() = user_id);


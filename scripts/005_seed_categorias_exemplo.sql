-- ============================================
-- SISTEMA FINANCEIRO EMPRESARIAL (PJ)
-- Parte 5: Dados de Exemplo - Categorias
-- ============================================

-- Inserir categorias empresariais padrão
-- Nota: user_id será substituído pelo ID do usuário atual na aplicação

-- CUSTOS FIXOS
INSERT INTO categorias_financeiras (user_id, nome, icone, cor, tipo_financeiro, descricao, padrao)
VALUES 
  (auth.uid(), 'Salários', '💼', '#8b5cf6', 'custo_fixo', 'Pagamento de salários fixos', true),
  (auth.uid(), 'Aluguel', '🏢', '#8b5cf6', 'custo_fixo', 'Aluguel de escritório ou espaço', true),
  (auth.uid(), 'Contabilidade', '📊', '#8b5cf6', 'custo_fixo', 'Serviços contábeis', true);

-- CUSTOS VARIÁVEIS
INSERT INTO categorias_financeiras (user_id, nome, icone, cor, tipo_financeiro, descricao, padrao)
VALUES 
  (auth.uid(), 'Fornecedor de Equipamento', '🔧', '#f59e0b', 'custo_variavel', 'Compra de equipamentos e materiais', true),
  (auth.uid(), 'Logística', '🚚', '#f59e0b', 'custo_variavel', 'Transporte e entrega', true),
  (auth.uid(), 'Desenvolvimento', '💻', '#f59e0b', 'custo_variavel', 'Custos de desenvolvimento', true);

-- DESPESAS FIXAS
INSERT INTO categorias_financeiras (user_id, nome, icone, cor, tipo_financeiro, descricao, padrao)
VALUES 
  (auth.uid(), 'Tecnologia', '⚡', '#ef4444', 'despesa_fixa', 'Software e infraestrutura', true),
  (auth.uid(), 'Internet', '🌐', '#ef4444', 'despesa_fixa', 'Serviços de internet', true),
  (auth.uid(), 'Telefonia', '📞', '#ef4444', 'despesa_fixa', 'Serviços de telefonia', true);

-- DESPESAS VARIÁVEIS
INSERT INTO categorias_financeiras (user_id, nome, icone, cor, tipo_financeiro, descricao, padrao)
VALUES 
  (auth.uid(), 'Alimentação', '🍽️', '#f97316', 'despesa_variavel', 'Alimentação e refeições', true),
  (auth.uid(), 'Combustível', '⛽', '#f97316', 'despesa_variavel', 'Combustível de veículos', true),
  (auth.uid(), 'Ferramentas', '🛠️', '#f97316', 'despesa_variavel', 'Ferramentas e utensílios', true);

-- FATURAMENTO
INSERT INTO categorias_financeiras (user_id, nome, icone, cor, tipo_financeiro, grupo_despesa, descricao, padrao)
VALUES 
  (auth.uid(), 'Faturamento G1', '💰', '#10b981', 'faturamento', 'G1', 'Faturamento do grupo G1', true),
  (auth.uid(), 'Faturamento Diagonal', '💵', '#10b981', 'faturamento', 'Diagonal', 'Faturamento da Diagonal', true),
  (auth.uid(), 'Outros Faturamentos', '💳', '#10b981', 'faturamento', 'outros', 'Outros faturamentos', true);

-- APORTE E RETIRADA
INSERT INTO categorias_financeiras (user_id, nome, icone, cor, tipo_financeiro, descricao, padrao)
VALUES 
  (auth.uid(), 'Aporte Financeiro', '📈', '#3b82f6', 'aporte_financeiro', 'Aporte de capital', true),
  (auth.uid(), 'Retirada Sócios', '💸', '#6366f1', 'retirada_socios', 'Retirada de lucros', true);

# Plano de Implementação - Sistema Financeiro Completo

## 1. Estrutura de Banco de Dados

### 1.1 Tabela de Parcelas de Contratos
- Criar tabela `parcelas_contrato` com campos:
  - id, contrato_id, numero_parcela, valor, data_vencimento, data_pagamento, status, observacoes
- Arquivo: `scripts/012_parcelas_contratos.sql`

### 1.2 Tabela de Produtos
- Criar tabela `produtos` com campos:
  - id, user_id, codigo, nome, descricao, unidade_medida, categoria, ativo, custo_medio, preco_venda
- Arquivo: `scripts/013_produtos.sql`

### 1.3 Tabela de Pedidos de Compra
- Criar tabela `pedidos_compra` com campos:
  - id, user_id, numero_pedido, fornecedor_id, data_pedido, data_vencimento, status, valor_total, observacoes
- Arquivo: `scripts/014_pedidos_compra.sql`

### 1.4 Tabela de Itens de Pedido de Compra
- Criar tabela `itens_pedido_compra` com campos:
  - id, pedido_id, produto_id, quantidade, valor_unitario, valor_total, prazo_entrega
- Arquivo: `scripts/014_pedidos_compra.sql`

### 1.5 Tabela de Provisionamentos
- Criar tabela `provisionamentos` com campos:
  - id, pedido_id, parcela_numero, valor, data_vencimento, data_pagamento, status
- Arquivo: `scripts/014_pedidos_compra.sql`

### 1.6 Tabela de Notas Fiscais (Base)
- Criar tabela `notas_fiscais` com campos:
  - id, user_id, numero_nf, chave_acesso, tipo, status_sefaz, data_emissao, valor_total
- Arquivo: `scripts/015_notas_fiscais_base.sql`

### 1.7 Atualizar Tabela de Contratos
- Adicionar campos: `numero_parcelas`, `periodicidade_parcelas`, `proposta_id`
- Arquivo: `scripts/012_parcelas_contratos.sql`

### 1.8 Atualizar Tabela de Categorias Financeiras
- Adicionar campos: `recorrente`, `data_fim_recorrencia`
- Arquivo: `scripts/016_despesas_recorrentes.sql`

## 2. Parcelamento de Contratos

### 2.1 Atualizar Modal de Contrato
- Arquivo: `components/financeiro/modal-contrato.tsx`
- Adicionar campos:
  - Número de parcelas (input numérico)
  - Periodicidade (select: mensal, quinzenal, semanal)
  - Data da primeira parcela
- Ao salvar contrato parcelado, gerar automaticamente as parcelas

### 2.2 Função de Geração de Parcelas
- Arquivo: `lib/supabase-queries.ts`
- Função `gerarParcelasContrato(contratoId, numeroParcelas, periodicidade)`
- Criar lançamentos prévios para cada parcela
- Vincular cada lançamento à parcela correspondente

### 2.3 Página de Calendário de Pagamentos
- Arquivo: `app/dashboard/financeiro/calendario/page.tsx`
- Exibir todas as parcelas em formato de calendário
- Filtros por mês, empresa, status
- Ações: enviar nota fiscal, boleto, link de pagamento, PIX

### 2.4 Componente de Envio de Documentos
- Arquivo: `components/financeiro/modal-envio-documentos.tsx`
- Modal para enviar: nota fiscal, boleto, link de pagamento, PIX
- Integração com WhatsApp/Email

## 3. Sistema de Produtos

### 3.1 Página de Produtos
- Arquivo: `app/dashboard/produtos/page.tsx`
- Lista de produtos com busca e filtros
- CRUD completo de produtos

### 3.2 Modal de Produto
- Arquivo: `components/produtos/modal-produto.tsx`
- Formulário com: código, nome, descrição, unidade, categoria, custo, preço

### 3.3 Importação de Produtos
- Arquivo: `app/dashboard/produtos/importar/page.tsx`
- Importar CSV/Excel com produtos
- Validação e preview antes de importar

### 3.4 Hook de Produtos
- Arquivo: `hooks/use-produtos.ts`
- Funções: getProdutos, createProduto, updateProduto, deleteProduto, importarProdutos

## 4. Pedidos de Compra

### 4.1 Página de Pedidos de Compra
- Arquivo: `app/dashboard/compras/pedidos/page.tsx`
- Lista de pedidos com status, fornecedor, valor, prazo
- Filtros e busca

### 4.2 Modal de Pedido de Compra
- Arquivo: `components/compras/modal-pedido-compra.tsx`
- Formulário com:
  - Fornecedor
  - Itens (busca de produtos com autocomplete)
  - Prazo de vencimento
  - Período de pagamento (número de parcelas)
  - Data de cobrança
- Validação: verificar se produtos existem

### 4.3 Busca de Produtos com Autocomplete
- Arquivo: `components/compras/busca-produtos.tsx`
- Componente de busca que mostra produtos disponíveis ao digitar
- Exibir: código, nome, preço atual

### 4.4 Simulação de Compra
- Arquivo: `components/compras/simulacao-compra.tsx`
- Calcular totais, margens, provisionamentos antes de salvar

### 4.5 Provisionamento Automático
- Arquivo: `lib/supabase-queries.ts`
- Função `criarProvisionamentosPedido(pedidoId, numeroParcelas)`
- Criar lançamentos prévios baseados nas parcelas do pedido

### 4.6 Validação de Nota Fiscal com Pedido
- Arquivo: `lib/supabase-queries.ts`
- Função `validarNotaComPedido(notaId, pedidoId)`
- Comparar itens e valores

## 5. Análise de Adimplência/Inadimplência

### 5.1 Função de Cálculo de Adimplência
- Arquivo: `lib/supabase-queries.ts`
- Função `calcularAdimplencia(empresaId, periodo)`
- Retornar: total a receber, total recebido, percentual adimplência, dias médios de atraso

### 5.2 Página de Análise de Adimplência
- Arquivo: `app/dashboard/relatorios/adimplencia/page.tsx`
- Tabela com empresas, status (adimplente/inadimplente), valores, percentuais
- Gráficos de adimplência por período

### 5.3 Componente de Status de Adimplência
- Arquivo: `components/relatorios/status-adimplencia.tsx`
- Badge visual: verde (adimplente), amarelo (atraso), vermelho (inadimplente)

## 6. Despesas Fixas Recorrentes

### 6.1 Atualizar Modal de Categoria
- Arquivo: `components/entidades/categorias-list.tsx`
- Adicionar campos:
  - Checkbox "Recorrente"
  - Data de fim da recorrência (opcional)

### 6.2 Atualizar Formulário de Lançamento
- Arquivo: `components/financeiro/modal-novo-lancamento.tsx`
- Se categoria for recorrente, mostrar opção de data fim
- Gerar lançamentos futuros automaticamente

## 7. Rastreamento de Pagamentos por Empresa

### 7.1 Função de Relatório por Empresa
- Arquivo: `lib/supabase-queries.ts`
- Função `getPagamentosPorEmpresa(empresaId, periodo)`
- Retornar: custos pagos, despesas, total

### 7.2 Página de Relatório por Empresa
- Arquivo: `app/dashboard/relatorios/empresas/page.tsx`
- Detalhamento do que cada empresa pagou
- Filtros por período e tipo de custo

## 8. Cálculo de Margem (Compra vs Venda)

### 8.1 Função de Cálculo de Margem
- Arquivo: `lib/supabase-queries.ts`
- Função `calcularMargemProduto(produtoId, pedidoCompraId, vendaId)`
- Comparar custo de compra com preço de venda
- Retornar: margem bruta, margem percentual, lucro

### 8.2 Integração Comercial-Financeiro
- Arquivo: `lib/supabase-queries.ts`
- Ao criar venda, buscar pedido de compra relacionado
- Calcular margem automaticamente
- Sincronizar dados entre módulos

### 8.3 Relatório de Margens
- Arquivo: `app/dashboard/relatorios/margens/page.tsx`
- Tabela com produtos, custo, venda, margem
- Gráficos de margem por produto/categoria

## 9. DRE Gerencial vs Fiscal

### 9.1 Atualizar Função de DRE
- Arquivo: `scripts/009_funcoes_avancadas.sql`
- Criar função `calcular_dre_gerencial` e `calcular_dre_fiscal`
- Gerencial: não inclui notas declaradas
- Fiscal: inclui todas as notas com impostos

### 9.2 Atualizar Página de DRE
- Arquivo: `app/dashboard/relatorios/dre/page.tsx`
- Adicionar toggle/seletor: Gerencial | Fiscal
- Mostrar DRE conforme seleção

### 9.3 Atualizar Tipos
- Arquivo: `lib/supabase-types.ts`
- Adicionar campo `tipo_dre` nas transações

## 10. Base para Integração Sefaz

### 10.1 Estrutura de Notas Fiscais
- Arquivo: `scripts/015_notas_fiscais_base.sql`
- Tabela com campos para chave de acesso, status Sefaz, XML

### 10.2 Página Base de Notas Fiscais
- Arquivo: `app/dashboard/notas-fiscais/page.tsx`
- Estrutura básica (sem integração ainda)
- Lista de notas, filtros, busca

### 10.3 Tipos e Interfaces
- Arquivo: `lib/supabase-types.ts`
- Tipo `NotaFiscal` com campos preparados para Sefaz

## Ordem de Implementação Sugerida

1. Estrutura de banco de dados (tabelas)
2. Sistema de produtos e importação
3. Parcelamento de contratos
4. Pedidos de compra com provisionamento
5. Análise de adimplência
6. Despesas recorrentes
7. Rastreamento por empresa
8. Cálculo de margem
9. DRE Gerencial vs Fiscal
10. Base Sefaz


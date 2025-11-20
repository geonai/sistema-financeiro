# Plano de Implementação - Funcionalidades Faltantes (Fase Final)

## Resumo do Status Atual

### ✅ Já Implementado:
- Sistema de autenticação completo (login, registro, OTP)
- Integração básica com Supabase
- Hooks de fetching criados (use-empresas, use-lancamentos, use-contas-bancarias, etc.)
- Área comercial parcialmente integrada:
  - ✅ Solicitações de Campo
  - ✅ Contatos
  - ✅ Cotações
- Conversão lançamento prévio → transação realizada
- Dashboard usando dados reais
- Relatórios usando dados reais (DRE, Movimentações)
- Contratos integrados
- Indicadores financeiros calculados

### ❌ Ainda Faltam:

## FASE 1: Completar Área Comercial (CRÍTICA)

### 1.1 Precificação (`app/dashboard/comercial/precificacao/page.tsx`)
**Status:** Usa dados mock estáticos

**Tarefas:**
- Integrar com hook `usePrecificacoes` e `useCotacoes`
- Carregar cotações disponíveis para precificar
- Implementar cálculos reais de margem e preços finais
- Salvar precificações no banco de dados
- Atualizar itens com cálculos corretos (taxa vendedor, imposto, lucro)
- Implementar formulário funcional com validação Zod

**Arquivos:**
- `app/dashboard/comercial/precificacao/page.tsx` - atualizar
- Usar hooks: `usePrecificacoes`, `useCotacoes`

### 1.2 Propostas Comerciais (`app/dashboard/comercial/propostas/page.tsx`)
**Status:** Usa dados mock estáticos

**Tarefas:**
- Integrar com hook `usePropostasComerciais` e `usePrecificacoes`
- Carregar precificações disponíveis para gerar propostas
- Implementar geração de número de proposta sequencial
- Criar formulário funcional para criar/editar propostas
- Integrar com contatos para seleção de cliente
- Implementar atualização de status (rascunho, aprovada, enviada, etc.)
- Adicionar botão de compartilhamento WhatsApp (link direto)

**Arquivos:**
- `app/dashboard/comercial/propostas/page.tsx` - atualizar
- Usar hooks: `usePropostasComerciais`, `usePrecificacoes`, `useContatos`

## FASE 2: Upload e Gerenciamento de Arquivos (IMPORTANTE)

### 2.1 Configurar Supabase Storage
**Tarefas:**
- Criar bucket `anexos` no Supabase Storage (via dashboard do Supabase)
- Configurar políticas RLS para o bucket
- Criar função helper em `lib/storage.ts` para uploads

**Arquivos:**
- `lib/storage.ts` - criar novo arquivo
- Configurar no dashboard do Supabase

### 2.2 Componente de Upload Reutilizável
**Tarefas:**
- Criar `components/ui/file-upload.tsx`
- Suportar múltiplos formatos (PDF, imagens, planilhas)
- Preview de arquivos enviados
- Validação de tamanho e tipo
- Indicador de progresso

**Arquivos:**
- `components/ui/file-upload.tsx` - criar novo arquivo

### 2.3 Integrar Upload em:
- Modal de novo lançamento (`components/financeiro/modal-novo-lancamento.tsx`)
- Página de cotações (upload de PDF)
- Página de contratos (upload de documentos)

## FASE 3: Alertas e Notificações (IMPORTANTE)

### 3.1 Widget de Alertas no Dashboard
**Tarefas:**
- Criar componente `components/dashboard/alertas-vencimento.tsx`
- Usar `getLancamentosVencendo()` para buscar vencimentos próximos
- Exibir cards com contas a vencer (próximos 7 dias)
- Indicadores visuais de urgência (cores diferenciadas)
- Links diretos para as contas

**Arquivos:**
- `components/dashboard/alertas-vencimento.tsx` - criar novo arquivo
- `app/dashboard/page.tsx` - adicionar widget

### 3.2 Página de Notificações
**Tarefas:**
- Criar `app/dashboard/notificacoes/page.tsx`
- Listar todos os alertas de vencimento
- Filtros por período e tipo
- Marcar como visualizado
- Integrar com toast notifications para alertas críticos

**Arquivos:**
- `app/dashboard/notificacoes/page.tsx` - criar novo arquivo

## FASE 4: Exportação de Relatórios (IMPORTANTE)

### 4.1 Instalar Bibliotecas de Exportação
**Tarefas:**
- Instalar `jspdf` para PDFs
- Instalar `xlsx` para Excel
- Instalar `@react-pdf/renderer` para PDFs mais complexos

**Comando:**
```bash
npm install jspdf xlsx @react-pdf/renderer
```

### 4.2 Criar Funções de Exportação
**Tarefas:**
- Criar `lib/export-utils.ts` com:
  - `exportDREToPDF()` - exportar DRE em PDF
  - `exportMovimentacoesToExcel()` - exportar movimentações em Excel
  - `exportPropostaToPDF()` - exportar proposta comercial em PDF
- Formatação adequada para documentos comerciais

**Arquivos:**
- `lib/export-utils.ts` - criar novo arquivo

### 4.3 Adicionar Botões de Exportação
- DRE (`app/dashboard/relatorios/dre/page.tsx`) - botão "Exportar PDF"
- Movimentações (`app/dashboard/relatorios/movimentacoes/page.tsx`) - botão "Exportar Excel"
- Propostas - botão "Exportar PDF" em cada proposta

## FASE 5: Melhorias UX/UI (IMPORTANTE)

### 5.1 Breadcrumbs
**Tarefas:**
- Verificar se componente já existe (`components/ui/breadcrumb.tsx`)
- Se não existir, criar componente reutilizável
- Adicionar breadcrumbs em todas as páginas do dashboard
- Navegação hierárquica funcional

**Arquivos:**
- `components/ui/breadcrumb.tsx` - verificar/criar
- Todas as páginas do dashboard - adicionar breadcrumbs

### 5.2 Paginação
**Tarefas:**
- Verificar se componente já existe (`components/ui/pagination.tsx`)
- Se não existir, criar componente reutilizável
- Implementar paginação em:
  - Movimentações (máx 50 por página)
  - Lançamentos prévios
  - Transações realizadas
  - Lista de contratos (se houver muitos)

**Arquivos:**
- `components/ui/pagination.tsx` - verificar/criar
- `app/dashboard/relatorios/movimentacoes/page.tsx` - adicionar paginação
- `components/financeiro/contas-pagar-receber.tsx` - adicionar paginação

### 5.3 Filtros Avançados
**Tarefas:**
- Melhorar filtros em `app/dashboard/relatorios/movimentacoes/page.tsx`
- Adicionar filtros combinados (período + empresa + categoria + tipo)
- Salvar preferências de filtro no localStorage
- Botão "Limpar filtros"

**Arquivos:**
- `app/dashboard/relatorios/movimentacoes/page.tsx` - melhorar filtros

### 5.4 Empty States Melhorados
**Tarefas:**
- Verificar se componente já existe (`components/ui/empty-state.tsx`)
- Se não existir, criar componente reutilizável com:
  - Ícone personalizado
  - Título e descrição
  - Ação sugerida (botão)
- Aplicar em todas as listas vazias

**Arquivos:**
- `components/ui/empty-state.tsx` - verificar/criar
- Aplicar em todas as páginas com listas

## FASE 6: Melhorias Técnicas (OPCIONAL)

### 6.1 Gráficos Históricos
**Tarefas:**
- Criar função para buscar dados históricos por período
- Atualizar gráficos de rentabilidade e margens para usar dados reais
- Adicionar seletor de período nos gráficos
- Comparação mês a mês

**Arquivos:**
- `components/indicadores/grafico-rentabilidade.tsx` - atualizar
- `components/indicadores/grafico-margens.tsx` - atualizar

### 6.2 Validações Robustas
**Tarefas:**
- Revisar todos os formulários
- Adicionar máscaras de input (CNPJ, telefone, CEP)
- Melhorar mensagens de erro
- Indicadores visuais de campos obrigatórios

### 6.3 Performance
**Tarefas:**
- Adicionar `React.memo` em componentes pesados
- Implementar `useMemo` e `useCallback` onde necessário
- Lazy loading de páginas não críticas

## Priorização

### 🔴 CRÍTICA (Fazer primeiro):
1. Fase 1.1 - Precificação
2. Fase 1.2 - Propostas

### 🟡 IMPORTANTE (Fazer em seguida):
3. Fase 3 - Alertas e Notificações
4. Fase 4 - Exportação de Relatórios
5. Fase 5 - Melhorias UX/UI (breadcrumbs, paginação, empty states)

### 🟢 OPCIONAL (Fazer depois):
6. Fase 2 - Upload de Arquivos
7. Fase 6 - Melhorias Técnicas

## Arquivos Principais a Criar/Modificar

**Novos Arquivos:**
- `lib/storage.ts` - funções de upload para Supabase Storage
- `components/ui/file-upload.tsx` - componente de upload reutilizável
- `components/ui/empty-state.tsx` - componente de empty state
- `components/ui/breadcrumb.tsx` - componente de breadcrumbs (se não existir)
- `components/ui/pagination.tsx` - componente de paginação (se não existir)
- `components/dashboard/alertas-vencimento.tsx` - widget de alertas
- `app/dashboard/notificacoes/page.tsx` - página de notificações
- `lib/export-utils.ts` - funções de exportação

**Arquivos a Modificar:**
- `app/dashboard/comercial/precificacao/page.tsx` - integrar com banco
- `app/dashboard/comercial/propostas/page.tsx` - integrar com banco
- `components/financeiro/modal-novo-lancamento.tsx` - adicionar upload
- `app/dashboard/comercial/cotacoes/page.tsx` - adicionar upload de PDF
- `app/dashboard/page.tsx` - adicionar widget de alertas
- `app/dashboard/relatorios/dre/page.tsx` - adicionar exportação
- `app/dashboard/relatorios/movimentacoes/page.tsx` - adicionar paginação e exportação
- Todas as páginas - adicionar breadcrumbs e empty states


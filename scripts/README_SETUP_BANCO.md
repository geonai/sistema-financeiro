# Guia de Configuração do Banco de Dados - Supabase

Este documento descreve como configurar o schema completo do banco de dados no Supabase.

## 📋 Ordem de Execução dos Scripts

Execute os scripts SQL na seguinte ordem no Supabase SQL Editor:

### 1. **001_criar_tabelas_empresariais.sql**
- Cria tabelas base: `empresas`, `centros_custo`, `categorias_financeiras`
- Configura RLS (Row Level Security)
- **Ordem: 1ª**

### 2. **002_criar_contratos_lancamentos.sql**
- Cria: `contratos`, `lancamentos_previos`, `projetos_obras`
- Depende de: `empresas`, `centros_custo`, `categorias_financeiras`
- **Ordem: 2ª**

### 3. **003_criar_indicadores_metas.sql**
- Cria: `metas_financeiras`, `indicadores_financeiros`
- **⚠️ ATENÇÃO:** Esta tabela será modificada pelo script 006
- **Ordem: 3ª**

### 4. **004_criar_views_funcoes.sql**
- Cria views, funções e triggers importantes
- Depende de todas as tabelas anteriores
- **⚠️ IMPORTANTE:** Cria a função `update_updated_at()` usada por outros scripts
- **Ordem: 4ª**

### 5. **005_seed_categorias_exemplo.sql** (OPCIONAL)
- Popula categorias financeiras de exemplo
- Pode ser executado após criar um usuário de teste
- **⚠️ NOTA:** Usa `auth.uid()` - só funciona se houver usuário autenticado
- **Ordem: 5ª (Opcional)**

### 6. **006_criar_contas_bancarias_metas.sql**
- Cria: `contas_bancarias`, `transferencias`
- **⚠️ CONFLITO:** Tenta criar `metas_financeiras` novamente (já existe no 003)
- **AÇÃO NECESSÁRIA:** Este script precisa ser modificado (ver seção de conflitos abaixo)
- Adiciona campos em `lancamentos_previos`
- **Ordem: 6ª**

### 7. **007_area_comercial.sql**
- Cria: `contatos`, `solicitacoes_campo`, `cotacoes`, `precificacoes`, `propostas_comerciais`
- Depende de: `empresas`
- **Ordem: 7ª**

### 8. **008_transacoes_realizadas.sql**
- Cria: `transacoes_realizadas`, `transacoes_anexos`
- Depende de: `contas_bancarias`, `lancamentos_previos`
- **Ordem: 8ª**

### 9. **009_funcoes_avancadas.sql**
- Cria funções e views avançadas
- Depende de todas as tabelas anteriores
- **Ordem: 9ª**

### 10. **010_audit_log.sql**
- Cria: `audit_log`, `notificacoes`
- Aplica triggers de auditoria nas tabelas principais
- **Ordem: 10ª**

---

## ⚠️ CONFLITOS IDENTIFICADOS

### Problema 1: Duplicação da Tabela `metas_financeiras`

**Conflito:**
- Script `003_criar_indicadores_metas.sql` cria `metas_financeiras` com campos:
  - `tipo_meta`, `periodo_referencia`, `valor_meta`, etc.

- Script `006_criar_contas_bancarias_metas.sql` tenta criar `metas_financeiras` novamente com estrutura diferente:
  - `tipo_meta`, `periodo`, `valor_meta`, `mes_referencia`, `ano_referencia`, etc.

**Solução:**
Execute o script modificado `006_criar_contas_bancarias_metas_FIXED.sql` (veja seção abaixo) OU remova a criação da tabela do script 006 e mantenha apenas a do 003.

### Problema 2: Políticas RLS no Script 006

O script 006 cria políticas RLS individuais (SELECT, INSERT, UPDATE, DELETE) enquanto outros scripts usam uma política única com `FOR ALL`. Isso pode causar conflitos.

**Solução:** O script 006 usa `DROP POLICY IF EXISTS`, então não haverá erro, mas haverá duplicação de políticas. Recomenda-se padronizar depois.

---

## 🔧 Script Corrigido: 006_criar_contas_bancarias_metas_FIXED.sql

Crie um novo arquivo ou modifique o 006 removendo a criação duplicada de `metas_financeiras`:

```sql
-- Versão corrigida - remove criação duplicada de metas_financeiras
-- ... (resto do script mantido, apenas removendo a criação da tabela metas_financeiras)
```

---

## 📝 Como Executar no Supabase

### Opção 1: Via SQL Editor (Recomendado para desenvolvimento)

1. Acesse o Supabase Dashboard
2. Vá em **SQL Editor** → **New Query**
3. Execute cada script na ordem listada acima
4. Verifique se cada script executou sem erros antes de prosseguir

### Opção 2: Via Migrations (Recomendado para produção)

1. Instale o Supabase CLI:
   ```bash
   npm install -g supabase
   ```

2. Inicialize o projeto:
   ```bash
   supabase init
   ```

3. Copie os scripts SQL para `supabase/migrations/`:
   ```bash
   # Criar migrations numeradas
   supabase migration new 001_criar_tabelas_empresariais
   supabase migration new 002_criar_contratos_lancamentos
   # ... etc
   ```

4. Execute as migrations:
   ```bash
   supabase db push
   ```

### Opção 3: Via API/CLI (Automação)

```bash
# Exemplo: Executar script via CLI
supabase db execute --file scripts/001_criar_tabelas_empresariais.sql
```

---

## ✅ Checklist Pós-Instalação

Após executar todos os scripts, verifique:

- [ ] Todas as tabelas foram criadas
- [ ] RLS está habilitado em todas as tabelas
- [ ] Políticas RLS estão configuradas corretamente
- [ ] Funções (`calcular_indicadores_periodo`, `calcular_dre_periodo`, etc.) foram criadas
- [ ] Views (`vw_contas_dia`, `vw_faturamento_empresa`, etc.) foram criadas
- [ ] Triggers foram criados (verifique `update_updated_at` em todas as tabelas)
- [ ] Índices foram criados (performance)

### Comando de Verificação (Execute no SQL Editor):

```sql
-- Verificar tabelas criadas
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;

-- Verificar funções
SELECT routine_name 
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_type = 'FUNCTION';

-- Verificar views
SELECT table_name 
FROM information_schema.views 
WHERE table_schema = 'public';
```

---

## 🔐 Configuração de Autenticação

**IMPORTANTE:** Os scripts assumem que:

1. A autenticação do Supabase está configurada
2. Existe um usuário autenticado para testar (ao executar o script 005)
3. O RLS usa `auth.uid()` para filtrar dados por usuário

Para testar localmente:
```sql
-- Simular usuário (apenas para testes em desenvolvimento)
SET request.jwt.claim.sub = '00000000-0000-0000-0000-000000000000'::uuid;
```

---

## 📦 Estrutura Final do Banco

### Tabelas Principais (20 tabelas):
1. `empresas` - Clientes, fornecedores, funcionários
2. `centros_custo` - Centros de custo/projeto
3. `categorias_financeiras` - Categorias de receitas/despesas
4. `contratos` - Contratos e serviços
5. `lancamentos_previos` - Contas a pagar/receber
6. `projetos_obras` - Projetos e obras
7. `metas_financeiras` - Metas financeiras
8. `indicadores_financeiros` - Indicadores calculados
9. `contas_bancarias` - Contas bancárias
10. `transferencias` - Transferências entre contas
11. `contatos` - Contatos comerciais
12. `solicitacoes_campo` - Solicitações de campo
13. `cotacoes` - Cotações de fornecedores
14. `precificacoes` - Precificações
15. `propostas_comerciais` - Propostas comerciais
16. `transacoes_realizadas` - Transações realizadas (DRE real)
17. `transacoes_anexos` - Anexos de transações
18. `audit_log` - Log de auditoria
19. `notificacoes` - Notificações do sistema

### Views (6 views):
- `vw_contas_dia`
- `vw_faturamento_empresa`
- `vw_investimento_retorno_projeto`
- `vw_resumo_financeiro`
- `vw_proximos_vencimentos`

### Funções (6 funções principais):
- `calcular_indicadores_periodo()`
- `calcular_dre_periodo()`
- `obter_contas_vencidas()`
- `calcular_fluxo_caixa_projetado()`
- `gerar_lancamentos_recorrentes()`
- `criar_notificacao_vencimento()`

---

## 🚀 Próximos Passos

Após configurar o banco:

1. **Configurar variáveis de ambiente** no projeto Next.js
2. **Instalar cliente Supabase** no frontend
3. **Criar hooks/funções de acesso** aos dados
4. **Implementar autenticação** de usuários
5. **Conectar páginas ao banco** (substituir dados mock)

---

## 💡 Dicas

- Use `IF NOT EXISTS` nos scripts para evitar erros em re-execução
- Teste cada script individualmente antes de executar todos
- Mantenha backups antes de executar em produção
- Use transações para operações críticas
- Documente alterações customizadas que fizer

---

**Última atualização:** 2024
**Versão dos scripts:** 1.0


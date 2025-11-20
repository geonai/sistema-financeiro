# Configuração do Supabase para OTP de 8 Dígitos

## ⚠️ Importante: Configuração Necessária

Para que o sistema funcione corretamente com códigos OTP de 8 dígitos, é necessário configurar o Supabase no dashboard.

## Passos para Configurar

### 1. Acessar o Dashboard do Supabase
1. Acesse [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Selecione seu projeto

### 2. Configurar OTP de 8 Dígitos

#### Opção A: Via Dashboard (Recomendado)

1. Vá em **Authentication** > **Email Templates**
2. Edite o template **Confirm signup** (ou **Magic Link**)
3. Nas configurações, procure por **OTP Length** ou **Code Length**
4. Altere de 6 para **8 dígitos**
5. Salve as alterações

#### Opção B: Via Configurações do Projeto

1. Vá em **Project Settings** > **Auth**
2. Na seção **Email Auth**, procure por **OTP Settings**
3. Altere **OTP Length** para **8**
4. Salve as alterações

### 3. Configurar Templates de Email

Certifique-se de que os templates de email estão configurados para enviar códigos OTP ao invés de magic links:

1. Vá em **Authentication** > **Email Templates**
2. Para cada template (Confirm signup, Reset Password, etc.):
   - Use a variável `{{ .Token }}` ou `{{ .TokenHash }}` para exibir o código OTP
   - Configure o comprimento do código para 8 dígitos

### 4. Verificar Configurações de Email

1. Vá em **Authentication** > **Email Templates**
2. Certifique-se de que:
   - **Enable email confirmations** está ativado
   - **Enable email OTP** está ativado (se disponível)

## Verificação

Após configurar:

1. Tente fazer um novo cadastro
2. Verifique o email recebido
3. O código OTP deve ter exatamente **8 dígitos**

## Notas Importantes

- Por padrão, o Supabase envia códigos OTP de 6 dígitos
- Se não configurar para 8 dígitos, o sistema pode não funcionar corretamente
- O sistema está preparado para aceitar códigos de diferentes tipos (`signup`, `email`, `recovery`, `magiclink`) para garantir compatibilidade

## Solução de Problemas

### Código inválido ao verificar
- Verifique se o código tem exatamente 8 dígitos
- Verifique se o código não expirou (geralmente válido por 1 hora)
- Certifique-se de que a configuração do Supabase está correta

### Email não recebido
- Verifique a pasta de spam
- Verifique se o email está configurado corretamente no Supabase
- Verifique os logs do Supabase em **Logs** > **Auth Logs**

## Suporte

Se ainda tiver problemas após seguir estes passos, consulte a [documentação oficial do Supabase sobre OTP](https://supabase.com/docs/guides/auth/auth-otp).


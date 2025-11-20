// Tipos TypeScript para as tabelas do Supabase
export type TipoEntidade = 'cliente' | 'fornecedor' | 'funcionario' | 'empresa_propria'

export type Empresa = {
  id: string
  user_id: string
  nome_razao_social: string
  nome_fantasia?: string
  cnpj?: string
  tipo_entidade: TipoEntidade
  email?: string
  telefone?: string
  endereco?: Record<string, any>
  observacoes?: string
  ativo: boolean
  data_criacao: string
  data_atualizacao: string
}

export type TipoCentroCusto = 'cliente' | 'fornecedor' | 'funcionario' | 'empresa' | 'projeto' | 'obra'

export type CentroCusto = {
  id: string
  user_id: string
  nome: string
  codigo?: string
  tipo: TipoCentroCusto
  empresa_id?: string
  descricao?: string
  ativo: boolean
  data_criacao: string
  data_atualizacao: string
}

export type TipoFinanceiro = 
  | 'custo_fixo'
  | 'custo_variavel'
  | 'despesa_fixa'
  | 'despesa_variavel'
  | 'faturamento'
  | 'aporte_financeiro'
  | 'retirada_socios'

export type GrupoDespesa = 'G1' | 'Diagonal' | 'outros'

export type CategoriaFinanceira = {
  id: string
  user_id: string
  nome: string
  icone: string
  cor: string
  tipo_financeiro: TipoFinanceiro
  grupo_despesa?: GrupoDespesa
  descricao?: string
  ativo: boolean
  padrao: boolean
  data_criacao: string
  data_atualizacao: string
}

export type TipoLancamento = 'conta_pagar' | 'conta_receber'
export type StatusContrato = 'ativo' | 'pausado' | 'encerrado' | 'cancelado'
export type TipoContrato = 'servico' | 'venda' | 'locacao' | 'outros'

export type PeriodicidadeParcela = 'diaria' | 'semanal' | 'quinzenal' | 'mensal' | 'bimestral' | 'trimestral' | 'semestral' | 'anual'

export type Contrato = {
  id: string
  user_id: string
  numero_contrato: string
  empresa_id: string
  centro_custo_id?: string
  tipo_contrato: TipoContrato
  descricao: string
  valor_total: number
  valor_pago: number
  data_inicio: string
  data_fim?: string
  status: StatusContrato
  observacoes?: string
  tipo_documento?: 'nota_fiscal' | 'recibo_pagamento' | 'nenhum'
  documento_url?: string
  dias_aviso_vencimento?: number
  data_ultimo_envio_documento?: string
  parcelado?: boolean
  numero_parcelas?: number
  periodicidade?: PeriodicidadeParcela
  dia_vencimento?: number
  data_criacao: string
  data_atualizacao: string
}

export type LancamentoPrevio = {
  id: string
  user_id: string
  tipo_lancamento: TipoLancamento
  contrato_id?: string
  empresa_id?: string
  centro_custo_id?: string
  categoria_id?: string
  descricao: string
  valor: number
  data_vencimento: string
  data_pagamento?: string
  realizado: boolean
  pagamento_empresa_propria: boolean
  empresa_pagadora_id?: string
  observacoes?: string
  recorrente: boolean
  recorrente_id?: string
  data_termino_recorrencia?: string
  numero_parcela?: number
  total_parcelas?: number
  link_pagamento?: string
  boleto_url?: string
  pix_qrcode?: string
  documento_enviado?: boolean
  data_envio_documento?: string
  data_criacao: string
  data_atualizacao: string
}

// Tipos para Área Comercial
export type StatusSolicitacao = 'pendente' | 'em_cotacao' | 'cotado' | 'cancelado'
export type StatusCotacao = 'pendente' | 'aprovada' | 'rejeitada'
export type StatusProposta = 'rascunho' | 'enviada_aprovacao' | 'aprovada' | 'enviada_cliente' | 'aceita' | 'rejeitada' | 'cancelada'

export type Contato = {
  id: string
  user_id: string
  nome: string
  empresa?: string
  cargo?: string
  email?: string
  telefone?: string
  whatsapp?: string
  endereco?: Record<string, any>
  observacoes?: string
  tags?: string[]
  ativo: boolean
  data_criacao: string
  data_atualizacao: string
}

export type SolicitacaoCampo = {
  id: string
  user_id: string
  contato_id?: string
  empresa_nome: string
  descricao: string
  audio_url?: string
  transcricao?: string
  status: StatusSolicitacao
  data_criacao: string
  data_atualizacao: string
}

export type Cotacao = {
  id: string
  user_id: string
  solicitacao_id?: string
  fornecedor_id?: string
  arquivo_url?: string
  itens: any[]
  valor_total: number
  prazo_entrega?: string
  condicoes_pagamento?: string
  observacoes?: string
  status: StatusCotacao
  data_criacao: string
  data_atualizacao: string
  solicitacao?: any
  fornecedor?: any
}

export type Precificacao = {
  id: string
  user_id: string
  cotacao_id?: string
  itens: any[]
  taxa_vendedor: number
  taxa_imposto: number
  margem_lucro: number
  valor_custo_total: number
  valor_venda_total: number
  margem_contribuicao: number
  observacoes?: string
  data_criacao: string
  data_atualizacao: string
  cotacao?: Cotacao
}

export type PropostaComercial = {
  id: string
  user_id: string
  precificacao_id?: string
  contato_id?: string
  numero_proposta: string
  titulo: string
  descricao?: string
  itens: any[]
  valor_total: number
  validade_dias?: number // Mantido para compatibilidade, mas deprecated
  validade_parcelas?: number // Novo campo: validade baseada em número de parcelas
  condicoes_pagamento?: string
  observacoes?: string
  status: StatusProposta
  pdf_url?: string
  data_envio?: string
  data_resposta?: string
  data_criacao: string
  data_atualizacao: string
}

export type TipoContaBancaria = 'corrente' | 'poupanca' | 'investimento' | 'carteira_digital'

export type ContaBancaria = {
  id: string
  user_id: string
  nome: string
  banco?: string
  agencia?: string
  conta?: string
  tipo_conta: TipoContaBancaria
  empresa_id?: string
  saldo_inicial: number
  saldo_atual: number
  ativo: boolean
  data_criacao: string
  data_atualizacao: string
}

export type Transferencia = {
  id: string
  user_id: string
  conta_origem_id?: string
  conta_destino_id?: string
  valor: number
  descricao?: string
  data_transferencia: string
  realizado: boolean
  data_realizacao?: string
  data_criacao: string
}

export type TipoMeta = 'diaria' | 'mensal' | 'quinzenal' | 'anual'

export type MetaFinanceira = {
  id: string
  user_id: string
  tipo_meta: TipoMeta
  periodo_referencia: string
  valor_meta: number
  categoria_id?: string
  centro_custo_id?: string
  descricao?: string
  ativo: boolean
  quinzena?: number // 1 ou 2 para metas quinzenais
  data_criacao: string
  data_atualizacao: string
}

export type PontoEquilibrio = {
  id: string
  user_id: string
  preco_venda_unitario: number
  custo_variavel_unitario: number
  gastos_fixos_mensais: number
  margem_contribuicao_unitaria: number
  percentual_margem_contribuicao: number
  ponto_equilibrio_receita: number
  ponto_equilibrio_unidades: number
  descricao?: string
  data_criacao: string
  data_atualizacao: string
}

export type UnidadeMedida = 'UN' | 'KG' | 'LT' | 'MT' | 'M2' | 'M3' | 'CX' | 'PC'

export type Produto = {
  id: string
  user_id: string
  codigo?: string
  nome: string
  descricao?: string
  unidade_medida: UnidadeMedida
  categoria_produto?: string
  fornecedor_id?: string
  preco_compra: number
  preco_venda: number
  estoque_atual: number
  estoque_minimo: number
  ativo: boolean
  observacoes?: string
  data_criacao: string
  data_atualizacao: string
}

export type TipoPedidoCompra = 'produto' | 'servico'
export type StatusPedidoCompra = 'pendente' | 'aprovado' | 'recebido' | 'cancelado' | 'parcial'

export type PedidoCompra = {
  id: string
  user_id: string
  numero_pedido: string
  fornecedor_id?: string
  centro_custo_id?: string
  tipo_pedido: TipoPedidoCompra
  descricao: string
  valor_total: number
  data_pedido: string
  data_vencimento?: string
  prazo_entrega?: string
  status: StatusPedidoCompra
  parcelado?: boolean
  numero_parcelas?: number
  periodicidade?: PeriodicidadeParcela
  dia_vencimento?: number
  observacoes?: string
  data_criacao: string
  data_atualizacao: string
}

export type PedidoCompraItem = {
  id: string
  pedido_id: string
  produto_id?: string
  nome_produto: string
  quantidade: number
  valor_unitario: number
  valor_total: number
  descricao?: string
  data_criacao: string
}

export type TipoNotaFiscal = 'entrada' | 'saida'
export type StatusSefaz = 'pendente' | 'validada' | 'rejeitada' | 'cancelada'

export type NotaFiscal = {
  id: string
  user_id: string
  pedido_compra_id?: string
  numero_nf: string
  serie_nf?: string
  chave_acesso?: string
  fornecedor_id?: string
  tipo_nf: TipoNotaFiscal
  valor_total: number
  data_emissao: string
  data_vencimento?: string
  status_sefaz: StatusSefaz
  xml_url?: string
  pdf_url?: string
  observacoes?: string
  data_criacao: string
  data_atualizacao: string
}

// Tipos para Sistema de Roles e Aprovações
export type UserRole = 'admin' | 'comprador' | 'vendedor' | 'financeiro' | 'visualizador'

export type PerfilUsuario = {
  id: string
  user_id: string
  role: UserRole
  is_socio: boolean
  ativo: boolean
  data_criacao: string
  data_atualizacao: string
}

export type AprovacaoCompra = {
  id: string
  pedido_compra_id: string
  usuario_id: string
  aprovado: boolean
  data_aprovacao: string
  observacoes?: string
  data_criacao: string
}

export type AprovacaoCotacao = {
  id: string
  cotacao_id: string
  usuario_id: string
  aprovado: boolean
  data_aprovacao: string
  observacoes?: string
  data_criacao: string
}

export type ConfiguracaoSistema = {
  id: string
  user_id: string
  chave: string
  valor: any
  descricao?: string
  data_criacao: string
  data_atualizacao: string
}

// Tipos para Integração Asaas
export type TipoPagamentoAsaas = 'boleto' | 'pix' | 'cartao_credito' | 'link_pagamento'
export type StatusCobrancaAsaas = 'pendente' | 'confirmado' | 'vencido' | 'cancelado'

export type CobrancaAsaas = {
  id: string
  user_id: string
  lancamento_id?: string
  asaas_id: string
  tipo_pagamento: TipoPagamentoAsaas
  url_boleto?: string
  qr_code_pix?: string
  link_pagamento?: string
  status: StatusCobrancaAsaas
  data_vencimento: string
  valor: number
  observacoes?: string
  data_criacao: string
  data_atualizacao: string
}

import { supabase } from './supabase'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import type {
  Empresa,
  CentroCusto,
  CategoriaFinanceira,
  LancamentoPrevio,
  Contrato,
  ContaBancaria,
  MetaFinanceira,
  Contato,
  SolicitacaoCampo,
  Cotacao,
  Precificacao,
  PropostaComercial,
  PontoEquilibrio,
  Produto,
  PedidoCompra,
  PedidoCompraItem,
  NotaFiscal,
  StatusPedidoCompra,
  TipoNotaFiscal,
  StatusSefaz,
  PerfilUsuario,
  AprovacaoCompra,
  AprovacaoCotacao,
  ConfiguracaoSistema,
  CobrancaAsaas,
} from './supabase-types'

// ============================================
// EMPRESAS
// ============================================

export async function getEmpresas(tipo?: Empresa['tipo_entidade']) {
  let query = supabase
    .from('empresas')
    .select('*')
    .eq('ativo', true)
    .order('nome_razao_social')

  if (tipo) {
    query = query.eq('tipo_entidade', tipo)
  }

  const { data, error } = await query

  if (error) throw error
  return data as Empresa[]
}

export async function getEmpresaById(id: string) {
  const { data, error } = await supabase
    .from('empresas')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error
  return data as Empresa
}

export async function createEmpresa(empresa: Omit<Empresa, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('empresas')
    .insert({ ...empresa, user_id: user.id })
    .select()
    .single()

  if (error) throw error
  return data as Empresa
}

export async function updateEmpresa(id: string, empresa: Partial<Empresa>) {
  const { data, error } = await supabase
    .from('empresas')
    .update(empresa)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as Empresa
}

export async function deleteEmpresa(id: string) {
  const { error } = await supabase
    .from('empresas')
    .update({ ativo: false })
    .eq('id', id)

  if (error) throw error
}

// ============================================
// CENTROS DE CUSTO
// ============================================

export async function getCentrosCusto() {
  const { data, error } = await supabase
    .from('centros_custo')
    .select('*')
    .eq('ativo', true)
    .order('nome')

  if (error) throw error
  return data as CentroCusto[]
}

export async function getCentroCustoById(id: string) {
  const { data, error } = await supabase
    .from('centros_custo')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error
  return data as CentroCusto
}

export async function createCentroCusto(centroCusto: Omit<CentroCusto, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('centros_custo')
    .insert({ ...centroCusto, user_id: user.id })
    .select()
    .single()

  if (error) throw error
  return data as CentroCusto
}

export async function updateCentroCusto(id: string, centroCusto: Partial<CentroCusto>) {
  const { data, error } = await supabase
    .from('centros_custo')
    .update(centroCusto)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as CentroCusto
}

export async function deleteCentroCusto(id: string) {
  const { error } = await supabase
    .from('centros_custo')
    .update({ ativo: false })
    .eq('id', id)

  if (error) throw error
}

// ============================================
// CATEGORIAS FINANCEIRAS
// ============================================

export async function getCategoriasFinanceiras(tipo?: CategoriaFinanceira['tipo_financeiro']) {
  let query = supabase
    .from('categorias_financeiras')
    .select('*')
    .eq('ativo', true)
    .order('nome')

  if (tipo) {
    query = query.eq('tipo_financeiro', tipo)
  }

  const { data, error } = await query

  if (error) throw error
  return data as CategoriaFinanceira[]
}

export async function getCategoriaFinanceiraById(id: string) {
  const { data, error } = await supabase
    .from('categorias_financeiras')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error
  return data as CategoriaFinanceira
}

export async function createCategoriaFinanceira(categoria: Omit<CategoriaFinanceira, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('categorias_financeiras')
    .insert({ ...categoria, user_id: user.id })
    .select()
    .single()

  if (error) throw error
  return data as CategoriaFinanceira
}

export async function updateCategoriaFinanceira(id: string, categoria: Partial<CategoriaFinanceira>) {
  const { data, error } = await supabase
    .from('categorias_financeiras')
    .update(categoria)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as CategoriaFinanceira
}

export async function deleteCategoriaFinanceira(id: string) {
  const { error } = await supabase
    .from('categorias_financeiras')
    .update({ ativo: false })
    .eq('id', id)

  if (error) throw error
}

// ============================================
// LANÇAMENTOS PRÉVIOS (Contas a Pagar/Receber)
// ============================================

export async function getLancamentosPrevios(tipo?: LancamentoPrevio['tipo_lancamento'], realizado?: boolean) {
  let query = supabase
    .from('lancamentos_previos')
    .select(`
      *,
      empresa:empresas!lancamentos_previos_empresa_id_fkey(*),
      empresa_pagadora:empresas!lancamentos_previos_empresa_pagadora_id_fkey(*),
      categoria:categorias_financeiras(*),
      centro_custo:centros_custo(*),
      contrato:contratos(
        id,
        numero_contrato,
        empresa:empresas(*)
      )
    `)
    .order('data_vencimento', { ascending: true })

  if (tipo) {
    query = query.eq('tipo_lancamento', tipo)
  }

  if (realizado !== undefined) {
    query = query.eq('realizado', realizado)
  }

  const { data, error } = await query

  if (error) throw error
  return data as any[]
}

export async function getLancamentosVencendo(dias: number = 7) {
  const hoje = new Date().toISOString().split('T')[0]
  const dataLimite = new Date()
  dataLimite.setDate(dataLimite.getDate() + dias)
  const dataLimiteStr = dataLimite.toISOString().split('T')[0]

  const { data, error } = await supabase
    .from('lancamentos_previos')
    .select(`
      *,
      empresa:empresas!lancamentos_previos_empresa_id_fkey(*),
      empresa_pagadora:empresas!lancamentos_previos_empresa_pagadora_id_fkey(*),
      categoria:categorias_financeiras(*)
    `)
    .eq('realizado', false)
    .gte('data_vencimento', hoje)
    .lte('data_vencimento', dataLimiteStr)
    .order('data_vencimento', { ascending: true })

  if (error) throw error
  return data as any[]
}

export async function createLancamentoPrevio(lancamento: Omit<LancamentoPrevio, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao' | 'realizado'>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('lancamentos_previos')
    .insert({ ...lancamento, user_id: user.id, realizado: false })
    .select()
    .single()

  if (error) throw error
  return data as LancamentoPrevio
}

export async function updateLancamentoPrevio(id: string, lancamento: Partial<LancamentoPrevio>) {
  const { data, error } = await supabase
    .from('lancamentos_previos')
    .update(lancamento)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as LancamentoPrevio
}

// ============================================
// CONTRATOS
// ============================================

export async function getContratos(status?: Contrato['status']) {
  let query = supabase
    .from('contratos')
    .select(`
      *,
      empresa:empresas(*),
      centro_custo:centros_custo(*)
    `)
    .order('data_criacao', { ascending: false })

  if (status) {
    query = query.eq('status', status)
  }

  const { data, error } = await query

  if (error) throw error
  return data as any[]
}

export async function createContrato(contrato: Omit<Contrato, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao' | 'valor_pago'>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('contratos')
    .insert({ ...contrato, user_id: user.id, valor_pago: 0 })
    .select()
    .single()

  if (error) throw error
  return data as Contrato
}

export async function updateContrato(id: string, contrato: Partial<Contrato>) {
  const { data, error } = await supabase
    .from('contratos')
    .update(contrato)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as Contrato
}

export async function gerarParcelasContrato(
  contratoId: string,
  contratoData: any
) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  // Buscar categoria padrão de faturamento
  const { data: categoriaFaturamento } = await supabase
    .from('categorias_financeiras')
    .select('id')
    .eq('user_id', user.id)
    .eq('tipo_financeiro', 'faturamento')
    .eq('ativo', true)
    .limit(1)
    .single()

  const { data, error } = await supabase.rpc('gerar_parcelas_contrato', {
    p_contrato_id: contratoId,
    p_valor_total: contratoData.valor_total,
    p_numero_parcelas: contratoData.numero_parcelas || 1,
    p_periodicidade: contratoData.periodicidade || 'mensal',
    p_data_inicio: contratoData.data_inicio,
    p_dia_vencimento: contratoData.dia_vencimento || 10,
    p_empresa_id: contratoData.empresa_id,
    p_centro_custo_id: contratoData.centro_custo_id || null,
    p_categoria_id: categoriaFaturamento?.id || null,
    p_user_id: user.id,
  })

  if (error) throw error
  return data
}

export async function renovarContrato(contratoId: string) {
  const { data, error } = await supabase.rpc('renovar_contrato', {
    p_contrato_id: contratoId,
  })

  if (error) throw error
  return data as string // Retorna o ID do novo contrato
}

// ============================================
// CONTAS BANCÁRIAS
// ============================================

export async function getContasBancarias() {
  const { data, error } = await supabase
    .from('contas_bancarias')
    .select('*')
    .eq('ativo', true)
    .order('nome')

  if (error) throw error
  return data as ContaBancaria[]
}

export async function createContaBancaria(conta: Omit<ContaBancaria, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao' | 'saldo_atual'>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('contas_bancarias')
    .insert({ ...conta, user_id: user.id, saldo_atual: conta.saldo_inicial })
    .select()
    .single()

  if (error) throw error
  return data as ContaBancaria
}

// ============================================
// METAS FINANCEIRAS
// ============================================

export async function getMetasFinanceiras(periodo?: string) {
  let query = supabase
    .from('metas_financeiras')
    .select('*')
    .eq('ativo', true)
    .order('periodo_referencia', { ascending: false })

  if (periodo) {
    query = query.eq('periodo_referencia', periodo)
  }

  const { data, error } = await query

  if (error) throw error
  return data as MetaFinanceira[]
}

export async function createMetaFinanceira(meta: Omit<MetaFinanceira, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('metas_financeiras')
    .insert({ ...meta, user_id: user.id })
    .select()
    .single()

  if (error) throw error
  return data as MetaFinanceira
}

export async function updateMetaFinanceira(id: string, meta: Partial<MetaFinanceira>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('metas_financeiras')
    .update({ ...meta, data_atualizacao: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) throw error
  return data as MetaFinanceira
}

export async function deleteMetaFinanceira(id: string) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { error } = await supabase
    .from('metas_financeiras')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw error
}

export async function calcularRealizacaoMeta(meta: MetaFinanceira): Promise<number> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  let dataInicio: Date
  let dataFim: Date
  const periodo = meta.periodo_referencia

  // Determinar período baseado no tipo de meta
  switch (meta.tipo_meta) {
    case 'diaria':
      // Meta diária - usar o próprio período (formato YYYY-MM-DD)
      dataInicio = new Date(periodo)
      dataFim = new Date(periodo)
      dataFim.setHours(23, 59, 59, 999)
      break

    case 'quinzenal':
      // Meta quinzenal - calcular período baseado no mês e quinzena
      const [ano, mes] = periodo.split('-')
      const mesNum = parseInt(mes) - 1 // JavaScript meses são 0-indexed
      dataInicio = new Date(parseInt(ano), mesNum, meta.quinzena === 1 ? 1 : 16)
      dataFim = new Date(parseInt(ano), mesNum, meta.quinzena === 1 ? 15 : 31)
      dataFim.setHours(23, 59, 59, 999)
      break

    case 'mensal':
      // Meta mensal - usar o período completo (formato YYYY-MM)
      const [anoMensal, mesMensal] = periodo.split('-')
      const mesNumMensal = parseInt(mesMensal) - 1
      dataInicio = new Date(parseInt(anoMensal), mesNumMensal, 1)
      dataFim = new Date(parseInt(anoMensal), mesNumMensal + 1, 0)
      dataFim.setHours(23, 59, 59, 999)
      break

    case 'anual':
      // Meta anual - usar o período completo (formato YYYY)
      dataInicio = new Date(parseInt(periodo), 0, 1)
      dataFim = new Date(parseInt(periodo), 11, 31)
      dataFim.setHours(23, 59, 59, 999)
      break

    default:
      return 0
  }

  // Buscar transações realizadas no período
  // Considerar apenas receitas (faturamento) para comparar com a meta
  let query = supabase
    .from('transacoes_realizadas')
    .select('valor')
    .eq('user_id', user.id)
    .eq('tipo_transacao', 'receita')
    .gte('data_transacao', dataInicio.toISOString().split('T')[0])
    .lte('data_transacao', dataFim.toISOString().split('T')[0])

  // Aplicar filtros de categoria e centro de custo se especificados
  if (meta.categoria_id) {
    query = query.eq('categoria_id', meta.categoria_id)
  }

  if (meta.centro_custo_id) {
    query = query.eq('centro_custo_id', meta.centro_custo_id)
  }

  const { data, error } = await query

  if (error) throw error

  // Somar todas as receitas do período
  const valorRealizado = (data || []).reduce(
    (acc: number, item: any) => acc + (parseFloat(item.valor?.toString() || '0') || 0),
    0
  )

  return valorRealizado
}

// ============================================
// TRANSAÇÕES REALIZADAS
// ============================================

export async function getTransacoesRealizadas(filtros?: {
  dataInicio?: string
  dataFim?: string
  tipo?: string
  categoriaId?: string
  empresaId?: string
}) {
  let query = supabase
    .from('transacoes_realizadas')
    .select(`
      *,
      empresa:empresas(*),
      categoria:categorias_financeiras(*),
      centro_custo:centros_custo(*),
      conta_bancaria:contas_bancarias(*)
    `)
    .order('data_transacao', { ascending: false })

  if (filtros?.dataInicio && filtros?.dataFim) {
    query = query.gte('data_transacao', filtros.dataInicio)
    query = query.lte('data_transacao', filtros.dataFim)
  }

  if (filtros?.tipo) {
    query = query.eq('tipo_transacao', filtros.tipo)
  }

  if (filtros?.categoriaId) {
    query = query.eq('categoria_id', filtros.categoriaId)
  }

  if (filtros?.empresaId) {
    query = query.eq('empresa_id', filtros.empresaId)
  }

  const { data, error } = await query

  if (error) throw error
  return data as any[]
}

export async function createTransacaoRealizada(transacao: {
  tipo_transacao: string
  descricao: string
  valor: number
  data_transacao: string
  categoria_id: string
  empresa_id?: string
  centro_custo_id?: string
  conta_bancaria_id?: string
  forma_pagamento?: string
  lancamento_previo_id?: string
  observacoes?: string
}) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('transacoes_realizadas')
    .insert({ ...transacao, user_id: user.id })
    .select()
    .single()

  if (error) throw error
  return data
}

// ============================================
// VIEWS E FUNÇÕES
// ============================================

export async function getContasDia() {
  const { data, error } = await supabase
    .from('vw_contas_dia')
    .select('*')
    .order('data_vencimento')

  if (error) throw error
  return data || []
}

export async function getFaturamentoPorEmpresa(periodo?: string) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  let query = supabase
    .from('transacoes_realizadas')
    .select(`
      valor,
      empresa:empresas(nome_razao_social),
      categoria:categorias_financeiras(grupo_despesa)
    `)
    .eq('user_id', user.id)
    .eq('tipo_transacao', 'receita')

  if (periodo) {
    query = query.gte('data_transacao', `${periodo}-01`).lt('data_transacao', `${periodo}-32`)
  }

  const { data, error } = await query

  if (error) throw error

  // Agrupar por empresa e grupo de despesa
  const grouped = (data || []).reduce((acc: any, item: any) => {
    const empresaNome = item.empresa?.nome_razao_social || 'Sem empresa'
    const grupo = item.categoria?.grupo_despesa || 'outros'
    const valor = parseFloat(item.valor?.toString() || '0')

    if (!acc[empresaNome]) {
      acc[empresaNome] = {
        empresa: empresaNome,
        diagonal: 0,
        g1: 0,
        outros: 0,
        total: 0,
      }
    }

    acc[empresaNome].total += valor
    if (grupo === 'Diagonal') {
      acc[empresaNome].diagonal += valor
    } else if (grupo === 'G1') {
      acc[empresaNome].g1 += valor
    } else {
      acc[empresaNome].outros += valor
    }

    return acc
  }, {})

  return Object.values(grouped)
}

export async function getDespesasPorTipo(periodo?: string) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  let query = supabase
    .from('transacoes_realizadas')
    .select(`
      valor,
      tipo_transacao,
      categoria:categorias_financeiras(tipo_financeiro)
    `)
    .eq('user_id', user.id)
    .in('tipo_transacao', ['custo_fixo', 'custo_variavel', 'despesa_fixa', 'despesa_variavel', 'retirada_socios'])

  if (periodo) {
    query = query.gte('data_transacao', `${periodo}-01`).lt('data_transacao', `${periodo}-32`)
  }

  const { data, error } = await query

  if (error) throw error

  // Agrupar por tipo financeiro
  const grouped = (data || []).reduce((acc: any, item: any) => {
    const tipo = item.tipo_transacao || item.categoria?.tipo_financeiro || 'outros'
    const valor = parseFloat(item.valor?.toString() || '0')

    if (!acc[tipo]) {
      acc[tipo] = {
        tipo,
        valor: 0,
        quantidade: 0,
      }
    }

    acc[tipo].valor += valor
    acc[tipo].quantidade += 1

    return acc
  }, {})

  return Object.values(grouped)
}

export async function calcularGastosFixosMensais(periodo?: string) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase.rpc('calcular_gastos_fixos_mensais', {
    p_user_id: user.id,
    p_periodo: periodo || null,
  })

  if (error) throw error
  return parseFloat(data?.toString() || '0')
}

export async function createPontoEquilibrio(dados: Omit<PontoEquilibrio, 'id' | 'user_id' | 'margem_contribuicao_unitaria' | 'percentual_margem_contribuicao' | 'ponto_equilibrio_receita' | 'ponto_equilibrio_unidades' | 'data_criacao' | 'data_atualizacao'>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('ponto_equilibrio')
    .insert({
      ...dados,
      user_id: user.id,
    })
    .select()
    .single()

  if (error) throw error
  return data as PontoEquilibrio
}

export async function getPontoEquilibrio() {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('ponto_equilibrio')
    .select('*')
    .eq('user_id', user.id)
    .order('data_criacao', { ascending: false })
    .limit(10)

  if (error) throw error
  return data as PontoEquilibrio[]
}

export async function deletePontoEquilibrio(id: string) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { error } = await supabase
    .from('ponto_equilibrio')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw error
}

export async function getContratosProximosVencimento(dias: number = 10) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const hoje = new Date()
  const dataLimite = new Date()
  dataLimite.setDate(hoje.getDate() + dias)

  const { data, error } = await supabase
    .from('contratos')
    .select(`
      *,
      empresa:empresas(*)
    `)
    .eq('user_id', user.id)
    .eq('status', 'ativo')
    .not('data_fim', 'is', null)
    .gte('data_fim', hoje.toISOString().split('T')[0])
    .lte('data_fim', dataLimite.toISOString().split('T')[0])
    .order('data_fim', { ascending: true })

  if (error) throw error

  // Filtrar apenas contratos que precisam de notificação
  const contratosComAviso = (data || []).filter((contrato: any) => {
    if (!contrato.data_fim || !contrato.dias_aviso_vencimento) return true
    
    const dataFim = new Date(contrato.data_fim)
    const diasRestantes = Math.ceil((dataFim.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24))
    
    // Verificar se já foi enviado o documento recentemente
    if (contrato.data_ultimo_envio_documento) {
      const ultimoEnvio = new Date(contrato.data_ultimo_envio_documento)
      const diasDesdeEnvio = Math.ceil((hoje.getTime() - ultimoEnvio.getTime()) / (1000 * 60 * 60 * 24))
      
      // Se já foi enviado nos últimos dias, não precisa de notificação
      if (diasDesdeEnvio < contrato.dias_aviso_vencimento) {
        return false
      }
    }
    
    return diasRestantes <= (contrato.dias_aviso_vencimento || 10)
  })

  return contratosComAviso
}

export async function marcarDocumentoEnviado(contratoId: string) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('contratos')
    .update({ data_ultimo_envio_documento: new Date().toISOString() })
    .eq('id', contratoId)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) throw error
  return data as Contrato
}

export async function getROIPorProjeto() {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('projetos_obras')
    .select(`
      id,
      nome,
      valor_orcado,
      valor_realizado
    `)
    .eq('user_id', user.id)
    .eq('status', 'concluido')

  if (error) throw error

  return (data || []).map((projeto: any) => {
    const investimento = parseFloat(projeto.valor_orcado?.toString() || '0')
    const retorno = parseFloat(projeto.valor_realizado?.toString() || '0')
    const lucro = retorno - investimento
    const roi = investimento > 0 ? (lucro / investimento) * 100 : 0

    return {
      projeto: projeto.nome || 'Projeto sem nome',
      investimento,
      retorno,
      roi,
    }
  })
}

export async function calcularIndicadoresPeriodo(periodo: string) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase.rpc('calcular_indicadores_periodo', {
    p_user_id: user.id,
    p_periodo: periodo,
  })

  if (error) throw error
  return data
}

export async function getHistoricoIndicadores(meses: number = 6) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const historico: any[] = []
  const hoje = new Date()

  // Buscar indicadores dos últimos N meses
  for (let i = meses - 1; i >= 0; i--) {
    const data = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1)
    const periodo = format(data, 'yyyy-MM')

    try {
      const resultado = await calcularIndicadoresPeriodo(periodo)
      if (resultado && resultado.length > 0) {
        const ind = resultado[0]
        const mesNome = format(data, 'MMM', { locale: ptBR })
        
        historico.push({
          mes: mesNome,
          receita: parseFloat(ind.receita_total?.toString() || '0'),
          custos: parseFloat(ind.custo_fixo_total?.toString() || '0') + parseFloat(ind.custo_variavel_total?.toString() || '0'),
          despesas: parseFloat(ind.despesa_fixa_total?.toString() || '0') + parseFloat(ind.despesa_variavel_total?.toString() || '0'),
          lucro: parseFloat(ind.lucro_liquido?.toString() || '0'),
        })
      } else {
        // Mes sem dados
        const mesNome = format(data, 'MMM', { locale: ptBR })
        historico.push({
          mes: mesNome,
          receita: 0,
          custos: 0,
          despesas: 0,
          lucro: 0,
        })
      }
    } catch (error) {
      console.error(`Erro ao buscar indicadores do período ${periodo}:`, error)
      // Adicionar mês com dados zerados em caso de erro
      const mesNome = format(data, 'MMM', { locale: ptBR })
      historico.push({
        mes: mesNome,
        receita: 0,
        custos: 0,
        despesas: 0,
        lucro: 0,
      })
    }
  }

  return historico
}

export async function calcularDrePeriodo(dataInicio: string, dataFim: string) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase.rpc('calcular_dre_periodo', {
    p_user_id: user.id,
    p_data_inicio: dataInicio,
    p_data_fim: dataFim,
  })

  if (error) throw error
  return data
}

export async function calcularDreGerencial(dataInicio: string, dataFim: string) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase.rpc('calcular_dre_gerencial', {
    p_user_id: user.id,
    p_data_inicio: dataInicio,
    p_data_fim: dataFim,
  })

  if (error) throw error
  return data
}

export async function calcularDreFiscal(dataInicio: string, dataFim: string) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase.rpc('calcular_dre_fiscal', {
    p_user_id: user.id,
    p_data_inicio: dataInicio,
    p_data_fim: dataFim,
  })

  if (error) throw error
  return data
}

// ============================================
// ÁREA COMERCIAL - CONTATOS
// ============================================

export async function getContatos() {
  const { data, error } = await supabase
    .from('contatos')
    .select('*')
    .eq('ativo', true)
    .order('nome')

  if (error) throw error
  return data as Contato[]
}

export async function getContatoById(id: string) {
  const { data, error } = await supabase
    .from('contatos')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error
  return data as Contato
}

export async function createContato(contato: Omit<Contato, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('contatos')
    .insert({ ...contato, user_id: user.id })
    .select()
    .single()

  if (error) throw error
  return data as Contato
}

export async function updateContato(id: string, contato: Partial<Contato>) {
  const { data, error } = await supabase
    .from('contatos')
    .update(contato)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as Contato
}

export async function deleteContato(id: string) {
  const { error } = await supabase
    .from('contatos')
    .update({ ativo: false })
    .eq('id', id)

  if (error) throw error
}

// ============================================
// ÁREA COMERCIAL - SOLICITAÇÕES DE CAMPO
// ============================================

export async function getSolicitacoesCampo(status?: SolicitacaoCampo['status']) {
  let query = supabase
    .from('solicitacoes_campo')
    .select(`
      *,
      contato:contatos(*)
    `)
    .order('data_criacao', { ascending: false })

  if (status) {
    query = query.eq('status', status)
  }

  const { data, error } = await query

  if (error) throw error
  return data as any[]
}

export async function getSolicitacaoCampoById(id: string) {
  const { data, error } = await supabase
    .from('solicitacoes_campo')
    .select(`
      *,
      contato:contatos(*)
    `)
    .eq('id', id)
    .single()

  if (error) throw error
  return data as any
}

export async function createSolicitacaoCampo(solicitacao: Omit<SolicitacaoCampo, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('solicitacoes_campo')
    .insert({ ...solicitacao, user_id: user.id })
    .select()
    .single()

  if (error) throw error
  return data as SolicitacaoCampo
}

export async function updateSolicitacaoCampo(id: string, solicitacao: Partial<SolicitacaoCampo>) {
  const { data, error } = await supabase
    .from('solicitacoes_campo')
    .update(solicitacao)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as SolicitacaoCampo
}

export async function deleteSolicitacaoCampo(id: string) {
  const { error } = await supabase
    .from('solicitacoes_campo')
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ============================================
// ÁREA COMERCIAL - COTAÇÕES
// ============================================

export async function getCotacoes(solicitacaoId?: string, status?: Cotacao['status']) {
  let query = supabase
    .from('cotacoes')
    .select(`
      *,
      solicitacao:solicitacoes_campo(*),
      fornecedor:empresas(*)
    `)
    .order('data_criacao', { ascending: false })

  if (solicitacaoId) {
    query = query.eq('solicitacao_id', solicitacaoId)
  }

  if (status) {
    query = query.eq('status', status)
  }

  const { data, error } = await query

  if (error) throw error
  return data as any[]
}

export async function getCotacaoById(id: string) {
  const { data, error } = await supabase
    .from('cotacoes')
    .select(`
      *,
      solicitacao:solicitacoes_campo(*),
      fornecedor:empresas(*)
    `)
    .eq('id', id)
    .single()

  if (error) throw error
  return data as any
}

export async function createCotacao(cotacao: Omit<Cotacao, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('cotacoes')
    .insert({ ...cotacao, user_id: user.id })
    .select()
    .single()

  if (error) throw error
  return data as Cotacao
}

export async function updateCotacao(id: string, cotacao: Partial<Cotacao>) {
  const { data, error } = await supabase
    .from('cotacoes')
    .update(cotacao)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as Cotacao
}

export async function deleteCotacao(id: string) {
  const { error } = await supabase
    .from('cotacoes')
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ============================================
// ÁREA COMERCIAL - PRECIFICAÇÕES
// ============================================

export async function getPrecificacoes(cotacaoId?: string) {
  let query = supabase
    .from('precificacoes')
    .select(`
      *,
      cotacao:cotacoes(*)
    `)
    .order('data_criacao', { ascending: false })

  if (cotacaoId) {
    query = query.eq('cotacao_id', cotacaoId)
  }

  const { data, error } = await query

  if (error) throw error
  return data as any[]
}

export async function getPrecificacaoById(id: string) {
  const { data, error } = await supabase
    .from('precificacoes')
    .select(`
      *,
      cotacao:cotacoes(*)
    `)
    .eq('id', id)
    .single()

  if (error) throw error
  return data as any
}

export async function createPrecificacao(precificacao: Omit<Precificacao, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('precificacoes')
    .insert({ ...precificacao, user_id: user.id })
    .select()
    .single()

  if (error) throw error
  return data as Precificacao
}

export async function updatePrecificacao(id: string, precificacao: Partial<Precificacao>) {
  const { data, error } = await supabase
    .from('precificacoes')
    .update(precificacao)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as Precificacao
}

export async function deletePrecificacao(id: string) {
  const { error } = await supabase
    .from('precificacoes')
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ============================================
// ÁREA COMERCIAL - PROPOSTAS COMERCIAIS
// ============================================

export async function getPropostasComerciais(status?: PropostaComercial['status']) {
  let query = supabase
    .from('propostas_comerciais')
    .select(`
      *,
      precificacao:precificacoes(*),
      contato:contatos(*)
    `)
    .order('data_criacao', { ascending: false })

  if (status) {
    query = query.eq('status', status)
  }

  const { data, error } = await query

  if (error) throw error
  return data as any[]
}

export async function getPropostaComercialById(id: string) {
  const { data, error } = await supabase
    .from('propostas_comerciais')
    .select(`
      *,
      precificacao:precificacoes(*),
      contato:contatos(*)
    `)
    .eq('id', id)
    .single()

  if (error) throw error
  return data as any
}

export async function createPropostaComercial(proposta: Omit<PropostaComercial, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('propostas_comerciais')
    .insert({ ...proposta, user_id: user.id })
    .select()
    .single()

  if (error) throw error
  return data as PropostaComercial
}

export async function updatePropostaComercial(id: string, proposta: Partial<PropostaComercial>) {
  const { data, error } = await supabase
    .from('propostas_comerciais')
    .update(proposta)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  
  // Se o status foi atualizado para 'aceita', criar lançamento prévio automaticamente
  if (proposta.status === 'aceita' && data) {
    try {
      await criarLancamentoDeProposta(data)
    } catch (lancamentoError) {
      console.error('Erro ao criar lançamento da proposta:', lancamentoError)
      // Não falhar a atualização da proposta se o lançamento falhar
    }
  }
  
  return data as PropostaComercial
}

export async function criarLancamentoDeProposta(proposta: PropostaComercial) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  // Verificar se já existe um lançamento para esta proposta
  const { data: lancamentoExistente } = await supabase
    .from('lancamentos_previos')
    .select('id')
    .eq('user_id', user.id)
    .ilike('observacoes', `%proposta ${proposta.numero_proposta}%`)
    .single()

  if (lancamentoExistente) {
    // Lançamento já existe, não criar duplicado
    return lancamentoExistente
  }

  // Buscar categoria padrão de faturamento
  const { data: categoriaFaturamento } = await supabase
    .from('categorias_financeiras')
    .select('id')
    .eq('user_id', user.id)
    .eq('tipo_financeiro', 'faturamento')
    .eq('ativo', true)
    .limit(1)
    .single()

  // Calcular data de vencimento (30 dias a partir de hoje)
  const dataVencimento = new Date()
  dataVencimento.setDate(dataVencimento.getDate() + 30)

  // Criar lançamento prévio (conta a receber)
  const lancamento = {
    tipo_lancamento: 'conta_receber' as const,
    descricao: `Proposta ${proposta.numero_proposta}: ${proposta.titulo}`,
    valor: parseFloat(proposta.valor_total?.toString() || '0'),
    data_vencimento: dataVencimento.toISOString().split('T')[0],
    empresa_id: null,
    categoria_id: categoriaFaturamento?.id || null,
    realizado: false,
    recorrente: false,
    pagamento_empresa_propria: true,
    observacoes: `Lançamento criado automaticamente da proposta ${proposta.numero_proposta}`,
    user_id: user.id,
  }

  const { data: lancamentoCriado, error: lancamentoError } = await supabase
    .from('lancamentos_previos')
    .insert(lancamento)
    .select()
    .single()

  if (lancamentoError) throw lancamentoError
  
  return lancamentoCriado
}

export async function deletePropostaComercial(id: string) {
  const { error } = await supabase
    .from('propostas_comerciais')
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ============================================
// FUNÇÃO PARA CONVERTER LANÇAMENTO EM TRANSAÇÃO
// ============================================

export async function convertLancamentoToTransacao(lancamentoId: string, dadosAdicionais?: {
  data_transacao?: string
  conta_bancaria_id?: string
  forma_pagamento?: string
}) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  // Buscar lançamento
  const { data: lancamento, error: lancamentoError } = await supabase
    .from('lancamentos_previos')
    .select('*')
    .eq('id', lancamentoId)
    .single()

  if (lancamentoError || !lancamento) {
    throw new Error('Lançamento não encontrado')
  }

  // Determinar tipo de transação baseado no tipo de lançamento
  let tipoTransacao: string
  if (lancamento.tipo_lancamento === 'conta_receber') {
    tipoTransacao = 'receita'
  } else {
    // Para conta_pagar, precisamos verificar a categoria
    if (lancamento.categoria_id) {
      const { data: categoria } = await supabase
        .from('categorias_financeiras')
        .select('tipo_financeiro')
        .eq('id', lancamento.categoria_id)
        .single()
      
      if (categoria) {
        tipoTransacao = categoria.tipo_financeiro
      } else {
        tipoTransacao = 'despesa_fixa'
      }
    } else {
      tipoTransacao = 'despesa_fixa'
    }
  }

  // Criar transação realizada
  const transacao = {
    tipo_transacao: tipoTransacao,
    descricao: lancamento.descricao,
    valor: lancamento.valor,
    data_transacao: dadosAdicionais?.data_transacao || lancamento.data_pagamento || new Date().toISOString().split('T')[0],
    categoria_id: lancamento.categoria_id,
    empresa_id: lancamento.empresa_id,
    centro_custo_id: lancamento.centro_custo_id,
    conta_bancaria_id: dadosAdicionais?.conta_bancaria_id || lancamento.conta_bancaria_id,
    forma_pagamento: dadosAdicionais?.forma_pagamento || 'outros',
    lancamento_previo_id: lancamento.id,
    observacoes: lancamento.observacoes,
    user_id: user.id,
  }

  const { data: transacaoCriada, error: transacaoError } = await supabase
    .from('transacoes_realizadas')
    .insert(transacao)
    .select()
    .single()

  if (transacaoError) throw transacaoError

  // Atualizar saldo da conta bancária se houver
  if (transacaoCriada.conta_bancaria_id) {
    const { data: conta, error: contaError } = await supabase
      .from('contas_bancarias')
      .select('saldo_atual')
      .eq('id', transacaoCriada.conta_bancaria_id)
      .single()

    if (!contaError && conta) {
      const novoSaldo = tipoTransacao === 'receita' || tipoTransacao === 'aporte_financeiro'
        ? parseFloat(conta.saldo_atual.toString()) + parseFloat(lancamento.valor.toString())
        : parseFloat(conta.saldo_atual.toString()) - parseFloat(lancamento.valor.toString())

      await supabase
        .from('contas_bancarias')
        .update({ saldo_atual: novoSaldo })
        .eq('id', transacaoCriada.conta_bancaria_id)
    }
  }

  // Marcar lançamento como realizado
  await supabase
    .from('lancamentos_previos')
    .update({ 
      realizado: true,
      data_pagamento: transacao.data_transacao 
    })
    .eq('id', lancamentoId)

  return transacaoCriada
}

// ============================================
// PRODUTOS
// ============================================

export async function getProdutos(busca?: string) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  let query = supabase
    .from('produtos')
    .select(`
      *,
      fornecedor:empresas(*)
    `)
    .eq('user_id', user.id)
    .eq('ativo', true)
    .order('nome')

  if (busca && busca.length > 0) {
    query = query.or(`nome.ilike.%${busca}%,codigo.ilike.%${busca}%`)
  }

  const { data, error } = await query

  if (error) throw error
  return data as any[]
}

export async function getProdutoById(id: string) {
  const { data, error } = await supabase
    .from('produtos')
    .select(`
      *,
      fornecedor:empresas(*)
    `)
    .eq('id', id)
    .single()

  if (error) throw error
  return data as any
}

export async function createProduto(produto: Omit<Produto, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('produtos')
    .insert({ ...produto, user_id: user.id })
    .select()
    .single()

  if (error) throw error
  return data as Produto
}

export async function updateProduto(id: string, produto: Partial<Produto>) {
  const { data, error } = await supabase
    .from('produtos')
    .update({ ...produto, data_atualizacao: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as Produto
}

export async function deleteProduto(id: string) {
  const { error } = await supabase
    .from('produtos')
    .update({ ativo: false, data_atualizacao: new Date().toISOString() })
    .eq('id', id)

  if (error) throw error
}

export async function importarProdutos(produtos: Array<Omit<Produto, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const produtosComUserId = produtos.map(p => ({ ...p, user_id: user.id }))
  
  const { data, error } = await supabase
    .from('produtos')
    .insert(produtosComUserId)
    .select()

  if (error) throw error
  return data as Produto[]
}

// ============================================
// PEDIDOS DE COMPRA
// ============================================

export async function getPedidosCompra(status?: StatusPedidoCompra) {
  let query = supabase
    .from('pedidos_compra')
    .select(`
      *,
      fornecedor:empresas(*),
      centro_custo:centros_custo(*),
      itens:pedidos_compra_itens(*)
    `)
    .order('data_criacao', { ascending: false })

  if (status) {
    query = query.eq('status', status)
  }

  const { data, error } = await query

  if (error) throw error
  return data as any[]
}

export async function getPedidoCompraById(id: string) {
  const { data, error } = await supabase
    .from('pedidos_compra')
    .select(`
      *,
      fornecedor:empresas(*),
      centro_custo:centros_custo(*),
      itens:pedidos_compra_itens(
        *,
        produto:produtos(*)
      )
    `)
    .eq('id', id)
    .single()

  if (error) throw error
  return data as any
}

export async function createPedidoCompra(
  pedido: Omit<PedidoCompra, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>,
  itens: Array<Omit<PedidoCompraItem, 'id' | 'pedido_id' | 'data_criacao'>>
) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  // Criar pedido
  const { data: pedidoCriado, error: pedidoError } = await supabase
    .from('pedidos_compra')
    .insert({ ...pedido, user_id: user.id })
    .select()
    .single()

  if (pedidoError) throw pedidoError

  // Criar itens
  if (itens.length > 0) {
    const itensComPedidoId = itens.map(item => ({ ...item, pedido_id: pedidoCriado.id }))
    
    const { error: itensError } = await supabase
      .from('pedidos_compra_itens')
      .insert(itensComPedidoId)

    if (itensError) throw itensError
  }

  // Se for parcelado, gerar parcelas
  if (pedido.parcelado && pedido.numero_parcelas && pedido.periodicidade) {
    try {
      // Buscar categoria padrão de custo
      const { data: categoriaCusto } = await supabase
        .from('categorias_financeiras')
        .select('id')
        .eq('user_id', user.id)
        .in('tipo_financeiro', ['custo_fixo', 'custo_variavel'])
        .eq('ativo', true)
        .limit(1)
        .single()

      await supabase.rpc('gerar_parcelas_pedido_compra', {
        p_pedido_id: pedidoCriado.id,
        p_valor_total: pedido.valor_total,
        p_numero_parcelas: pedido.numero_parcelas,
        p_periodicidade: pedido.periodicidade,
        p_data_pedido: pedido.data_pedido,
        p_dia_vencimento: pedido.dia_vencimento || 10,
        p_fornecedor_id: pedido.fornecedor_id || null,
        p_centro_custo_id: pedido.centro_custo_id || null,
        p_categoria_id: categoriaCusto?.id || null,
        p_user_id: user.id,
      })
    } catch (error) {
      console.error('Erro ao gerar parcelas do pedido:', error)
      // Não falhar a criação do pedido se as parcelas falharem
    }
  }

  return pedidoCriado as PedidoCompra
}

export async function updatePedidoCompra(id: string, pedido: Partial<PedidoCompra>) {
  const { data, error } = await supabase
    .from('pedidos_compra')
    .update({ ...pedido, data_atualizacao: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as PedidoCompra
}

export async function deletePedidoCompra(id: string) {
  const { error } = await supabase
    .from('pedidos_compra')
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ============================================
// NOTAS FISCAIS (Base para Sefaz)
// ============================================

export async function getNotasFiscais(tipo?: TipoNotaFiscal) {
  let query = supabase
    .from('notas_fiscais')
    .select(`
      *,
      fornecedor:empresas(*),
      pedido_compra:pedidos_compra(*)
    `)
    .order('data_emissao', { ascending: false })

  if (tipo) {
    query = query.eq('tipo_nf', tipo)
  }

  const { data, error } = await query

  if (error) throw error
  return data as any[]
}

export async function createNotaFiscal(nota: Omit<NotaFiscal, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('notas_fiscais')
    .insert({ ...nota, user_id: user.id })
    .select()
    .single()

  if (error) throw error
  return data as NotaFiscal
}

export async function validarNotaSefaz(chaveAcesso: string) {
  // Base para integração Sefaz - por enquanto retorna estrutura
  // TODO: Implementar integração real com API Sefaz
  return {
    chave_acesso: chaveAcesso,
    status: 'pendente' as StatusSefaz,
    mensagem: 'Validação Sefaz será implementada em breve',
  }
}

// ============================================
// ANÁLISE DE ADIMPLÊNCIA/INADIMPLÊNCIA
// ============================================

export async function calcularAdimplencia(empresaId?: string, periodo?: string) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  let query = supabase
    .from('lancamentos_previos')
    .select(`
      *,
      empresa:empresas(*)
    `)
    .eq('user_id', user.id)
    .eq('tipo_lancamento', 'conta_receber')
    .eq('realizado', false)

  if (empresaId) {
    query = query.eq('empresa_id', empresaId)
  }

  if (periodo) {
    const [ano, mes] = periodo.split('-')
    const dataInicio = `${ano}-${mes}-01`
    const dataFim = `${ano}-${mes}-31`
    query = query.gte('data_vencimento', dataInicio).lte('data_vencimento', dataFim)
  }

  const { data: lancamentos, error } = await query

  if (error) throw error

  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)

  let totalAReceber = 0
  let totalRecebido = 0
  let totalVencido = 0
  let totalAVencer = 0
  let diasMediosAtraso = 0
  let contasVencidas = 0

  lancamentos?.forEach((lancamento: any) => {
    const valor = parseFloat(lancamento.valor?.toString() || '0')
    const dataVencimento = new Date(lancamento.data_vencimento)
    dataVencimento.setHours(0, 0, 0, 0)

    totalAReceber += valor

    if (lancamento.realizado) {
      totalRecebido += valor
    } else {
      if (dataVencimento < hoje) {
        totalVencido += valor
        contasVencidas++
        const diasAtraso = Math.floor((hoje.getTime() - dataVencimento.getTime()) / (1000 * 60 * 60 * 24))
        diasMediosAtraso += diasAtraso
      } else {
        totalAVencer += valor
      }
    }
  })

  if (contasVencidas > 0) {
    diasMediosAtraso = diasMediosAtraso / contasVencidas
  }

  const percentualAdimplencia = totalAReceber > 0 
    ? ((totalRecebido / totalAReceber) * 100) 
    : 100

  const percentualInadimplencia = totalAReceber > 0
    ? ((totalVencido / totalAReceber) * 100)
    : 0

  return {
    totalAReceber,
    totalRecebido,
    totalVencido,
    totalAVencer,
    percentualAdimplencia,
    percentualInadimplencia,
    diasMediosAtraso: Math.round(diasMediosAtraso),
    contasVencidas,
    lancamentos: lancamentos || [],
  }
}

export async function getAdimplenciaPorEmpresa(periodo?: string) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  // Buscar todas as empresas clientes
  const { data: empresas, error: empresasError } = await supabase
    .from('empresas')
    .select('*')
    .eq('user_id', user.id)
    .eq('tipo_entidade', 'cliente')
    .eq('ativo', true)

  if (empresasError) throw empresasError

  const resultados = await Promise.all(
    (empresas || []).map(async (empresa) => {
      const adimplencia = await calcularAdimplencia(empresa.id, periodo)
      return {
        empresa,
        ...adimplencia,
      }
    })
  )

  return resultados
}

// ============================================
// RASTREAMENTO DE PAGAMENTOS POR EMPRESA
// ============================================

export async function getPagamentosPorEmpresa(empresaId: string, periodo?: string) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  let query = supabase
    .from('transacoes_realizadas')
    .select(`
      *,
      categoria:categorias_financeiras(*)
    `)
    .eq('user_id', user.id)
    .eq('tipo_transacao', 'despesa')
    .eq('empresa_id', empresaId)

  if (periodo) {
    const [ano, mes] = periodo.split('-')
    const dataInicio = `${ano}-${mes}-01`
    const dataFim = `${ano}-${mes}-31`
    query = query.gte('data_transacao', dataInicio).lte('data_transacao', dataFim)
  }

  const { data: transacoes, error } = await query

  if (error) throw error

  const custosFixos = transacoes
    ?.filter((t: any) => t.categoria?.tipo_financeiro === 'custo_fixo')
    .reduce((sum: number, t: any) => sum + parseFloat(t.valor?.toString() || '0'), 0) || 0

  const custosVariaveis = transacoes
    ?.filter((t: any) => t.categoria?.tipo_financeiro === 'custo_variavel')
    .reduce((sum: number, t: any) => sum + parseFloat(t.valor?.toString() || '0'), 0) || 0

  const despesasFixas = transacoes
    ?.filter((t: any) => t.categoria?.tipo_financeiro === 'despesa_fixa')
    .reduce((sum: number, t: any) => sum + parseFloat(t.valor?.toString() || '0'), 0) || 0

  const despesasVariaveis = transacoes
    ?.filter((t: any) => t.categoria?.tipo_financeiro === 'despesa_variavel')
    .reduce((sum: number, t: any) => sum + parseFloat(t.valor?.toString() || '0'), 0) || 0

  const total = custosFixos + custosVariaveis + despesasFixas + despesasVariaveis

  return {
    empresa_id: empresaId,
    periodo,
    custos_fixos: custosFixos,
    custos_variaveis: custosVariaveis,
    despesas_fixas: despesasFixas,
    despesas_variaveis: despesasVariaveis,
    total,
    transacoes: transacoes || [],
  }
}

// ============================================
// CÁLCULO DE MARGEM (COMPRA VS VENDA)
// ============================================

export async function calcularMargemProduto(
  produtoId: string,
  pedidoCompraId?: string,
  vendaId?: string
) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  // Buscar produto
  const produto = await getProdutoById(produtoId)
  if (!produto) throw new Error('Produto não encontrado')

  let custoCompra = produto.preco_compra || 0
  let precoVenda = produto.preco_venda || 0

  // Se houver pedido de compra, usar o custo do pedido
  if (pedidoCompraId) {
    const pedido = await getPedidoCompraById(pedidoCompraId)
    const itemPedido = pedido.itens?.find((item: any) => item.produto_id === produtoId)
    if (itemPedido) {
      custoCompra = parseFloat(itemPedido.valor_unitario?.toString() || '0')
    }
  }

  // Se houver venda (proposta/comercial), usar o preço da venda
  if (vendaId) {
    // TODO: Buscar preço da venda quando houver integração comercial
  }

  const margemBruta = precoVenda - custoCompra
  const margemPercentual = custoCompra > 0 
    ? ((margemBruta / custoCompra) * 100)
    : 0

  return {
    produto_id: produtoId,
    produto,
    custo_compra: custoCompra,
    preco_venda: precoVenda,
    margem_bruta: margemBruta,
    margem_percentual: margemPercentual,
    lucro: margemBruta,
  }
}

// ============================================
// PERFIS DE USUÁRIO E ROLES
// ============================================

export async function getPerfisUsuarios() {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  // Verificar se é admin
  const { data: perfil } = await supabase
    .from('perfis_usuario')
    .select('*')
    .eq('user_id', user.id)
    .eq('ativo', true)
    .single()

  if (!perfil || perfil.role !== 'admin') {
    throw new Error('Acesso negado: apenas administradores podem ver perfis')
  }

  // Buscar todos os perfis (admin pode ver todos)
  const { data, error } = await supabase
    .from('perfis_usuario')
    .select(`
      *,
      auth_users:user_id (
        id,
        email
      )
    `)
    .order('data_criacao', { ascending: false })

  if (error) throw error
  return data
}

export async function getPerfilUsuarioById(userId: string) {
  const { data, error } = await supabase
    .from('perfis_usuario')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null
    throw error
  }
  return data
}

// ============================================
// CONFIGURAÇÕES DO SISTEMA
// ============================================

export async function getConfiguracaoSistema(chave: string) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('configuracoes_sistema')
    .select('*')
    .eq('user_id', user.id)
    .eq('chave', chave)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null
    throw error
  }
  return data
}

export async function setConfiguracaoSistema(
  chave: string,
  valor: {
    valor?: string
    valor_numerico?: number
    valor_booleano?: boolean
    descricao?: string
  }
) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  // Verificar se já existe
  const existing = await getConfiguracaoSistema(chave)

  if (existing) {
    const { data, error } = await supabase
      .from('configuracoes_sistema')
      .update(valor)
      .eq('id', existing.id)
      .select()
      .single()

    if (error) throw error
    return data
  } else {
    const { data, error } = await supabase
      .from('configuracoes_sistema')
      .insert({
        user_id: user.id,
        chave,
        ...valor,
      })
      .select()
      .single()

    if (error) throw error
    return data
  }
}

// ============================================
// APROVAÇÕES DE COTAÇÕES
// ============================================

export async function criarAprovacaoCotacao(
  cotacaoId: string,
  aprovado: boolean,
  observacoes?: string
) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  // Verificar se é admin
  const { data: perfil } = await supabase
    .from('perfis_usuario')
    .select('*')
    .eq('user_id', user.id)
    .eq('ativo', true)
    .single()

  if (!perfil || perfil.role !== 'admin') {
    throw new Error('Acesso negado: apenas administradores podem aprovar cotações')
  }

  const { data, error } = await supabase
    .from('aprovacoes_cotacao')
    .insert({
      cotacao_id: cotacaoId,
      usuario_id: user.id,
      aprovado,
      observacoes,
    })
    .select()
    .single()

  if (error) {
    // Se já existe, atualizar
    if (error.code === '23505') {
      const { data: updated, error: updateError } = await supabase
        .from('aprovacoes_cotacao')
        .update({ aprovado, observacoes, data_aprovacao: new Date().toISOString() })
        .eq('cotacao_id', cotacaoId)
        .eq('usuario_id', user.id)
        .select()
        .single()

      if (updateError) throw updateError
      return updated
    }
    throw error
  }
  return data
}

export async function verificarAprovacaoCotacao(cotacaoId: string) {
  const { data, error } = await supabase.rpc('verificar_aprovacao_cotacao', {
    p_cotacao_id: cotacaoId,
  })

  if (error) throw error
  return data as boolean
}

export async function getAprovacoesCotacao(cotacaoId: string) {
  const { data, error } = await supabase
    .from('aprovacoes_cotacao')
    .select(`
      *,
      usuario:usuario_id (
        id,
        email
      )
    `)
    .eq('cotacao_id', cotacaoId)

  if (error) throw error
  return data
}

// ============================================
// PERFIS DE USUÁRIO E ROLES
// ============================================

export async function getPerfilUsuario(userId?: string) {
  const { data: { user } } = await supabase.auth.getUser()
  const targetUserId = userId || user?.id
  
  if (!targetUserId) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('perfis_usuario')
    .select('*')
    .eq('user_id', targetUserId)
    .eq('ativo', true)
    .single()

  if (error && error.code !== 'PGRST116') throw error
  return data as PerfilUsuario | null
}

export async function getAllPerfis() {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  // Verificar se é admin
  const perfil = await getPerfilUsuario()
  if (!perfil || perfil.role !== 'admin') {
    throw new Error('Acesso negado: apenas administradores podem ver todos os perfis')
  }

  const { data, error } = await supabase
    .from('perfis_usuario')
    .select('*')
    .order('data_criacao', { ascending: false })

  if (error) throw error
  return data as PerfilUsuario[]
}

export async function createPerfilUsuario(perfil: Omit<PerfilUsuario, 'id' | 'data_criacao' | 'data_atualizacao'>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  // Verificar se é admin
  const perfilAtual = await getPerfilUsuario()
  if (!perfilAtual || perfilAtual.role !== 'admin') {
    throw new Error('Acesso negado: apenas administradores podem criar perfis')
  }

  const { data, error } = await supabase
    .from('perfis_usuario')
    .insert(perfil)
    .select()
    .single()

  if (error) throw error
  return data as PerfilUsuario
}

export async function updatePerfilUsuario(userId: string, perfil: Partial<PerfilUsuario>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  // Verificar se é admin ou se está atualizando seu próprio perfil
  const perfilAtual = await getPerfilUsuario()
  if (!perfilAtual) throw new Error('Perfil não encontrado')
  
  if (perfilAtual.role !== 'admin' && userId !== user.id) {
    throw new Error('Acesso negado: você só pode atualizar seu próprio perfil')
  }

  const { data, error } = await supabase
    .from('perfis_usuario')
    .update(perfil)
    .eq('user_id', userId)
    .select()
    .single()

  if (error) throw error
  return data as PerfilUsuario
}

// ============================================
// APROVAÇÕES DE COMPRA
// ============================================

export async function criarAprovacaoCompra(
  pedidoCompraId: string,
  aprovado: boolean,
  observacoes?: string
) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  // Verificar se é sócio
  const perfil = await getPerfilUsuario()
  if (!perfil || !perfil.is_socio) {
    throw new Error('Acesso negado: apenas sócios podem aprovar compras')
  }

  const { data, error } = await supabase
    .from('aprovacoes_compra')
    .insert({
      pedido_compra_id: pedidoCompraId,
      usuario_id: user.id,
      aprovado,
      observacoes,
    })
    .select()
    .single()

  if (error) {
    // Se já existe, atualizar
    if (error.code === '23505') {
      const { data: updated, error: updateError } = await supabase
        .from('aprovacoes_compra')
        .update({ aprovado, observacoes, data_aprovacao: new Date().toISOString() })
        .eq('pedido_compra_id', pedidoCompraId)
        .eq('usuario_id', user.id)
        .select()
        .single()

      if (updateError) throw updateError
      return updated
    }
    throw error
  }
  return data
}

export async function verificarAprovacaoCompra(pedidoCompraId: string) {
  const { data, error } = await supabase.rpc('verificar_aprovacao_compra', {
    p_pedido_id: pedidoCompraId,
  })

  if (error) throw error
  return data as boolean
}

export async function getAprovacoesCompra(pedidoCompraId: string) {
  const { data, error } = await supabase
    .from('aprovacoes_compra')
    .select(`
      *,
      usuario:usuario_id (
        id,
        email
      )
    `)
    .eq('pedido_compra_id', pedidoCompraId)

  if (error) throw error
  return data
}

// ============================================
// CONFIGURAÇÕES DO SISTEMA
// ============================================

export async function getConfiguracao(chave: string) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('configuracoes_sistema')
    .select('*')
    .eq('user_id', user.id)
    .eq('chave', chave)
    .single()

  if (error && error.code !== 'PGRST116') throw error
  return data as ConfiguracaoSistema | null
}

export async function setConfiguracao(
  chave: string,
  valor: any,
  descricao?: string
) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  // Verificar se é admin
  const perfil = await getPerfilUsuario()
  if (!perfil || perfil.role !== 'admin') {
    throw new Error('Acesso negado: apenas administradores podem alterar configurações')
  }

  const { data, error } = await supabase
    .from('configuracoes_sistema')
    .upsert({
      user_id: user.id,
      chave,
      valor,
      descricao,
    }, {
      onConflict: 'user_id,chave'
    })
    .select()
    .single()

  if (error) throw error
  return data as ConfiguracaoSistema
}

// ============================================
// COBRANÇAS ASAAS
// ============================================

export async function criarCobrancaAsaas(
  cobranca: Omit<CobrancaAsaas, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>
) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  const { data, error } = await supabase
    .from('cobrancas_asaas')
    .insert({
      ...cobranca,
      user_id: user.id,
    })
    .select()
    .single()

  if (error) throw error
  return data as CobrancaAsaas
}

export async function getCobrancasAsaas(lancamentoId?: string) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  let query = supabase
    .from('cobrancas_asaas')
    .select('*')
    .eq('user_id', user.id)
    .order('data_vencimento', { ascending: true })

  if (lancamentoId) {
    query = query.eq('lancamento_id', lancamentoId)
  }

  const { data, error } = await query

  if (error) throw error
  return data as CobrancaAsaas[]
}

export async function getCobrancaAsaasById(id: string) {
  const { data, error } = await supabase
    .from('cobrancas_asaas')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error
  return data as CobrancaAsaas
}

export async function updateCobrancaAsaas(
  id: string,
  cobranca: Partial<CobrancaAsaas>
) {
  const { data, error } = await supabase
    .from('cobrancas_asaas')
    .update(cobranca)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as CobrancaAsaas
}

export async function gerarCobrancaAsaas(
  lancamentoId: string,
  metodoPagamento: 'boleto' | 'pix' | 'cartao_credito' | 'link_pagamento',
  empresaId?: string
) {
  // Esta função será implementada no lado do servidor (API route)
  // para evitar expor a API key do Asaas no cliente
  // Por enquanto, retorna uma estrutura básica
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado')

  // Buscar dados do lançamento
  const { data: lancamento, error: lancamentoError } = await supabase
    .from('lancamentos_previos')
    .select('*, empresa:empresa_id(*)')
    .eq('id', lancamentoId)
    .single()

  if (lancamentoError || !lancamento) {
    throw new Error('Lançamento não encontrado')
  }

  // Buscar dados da empresa se disponível
  let empresa: Empresa | null = null
  if (empresaId || lancamento.empresa_id) {
    const emp = await getEmpresaById(empresaId || lancamento.empresa_id!)
    empresa = emp
  }

  // Retornar estrutura para criação (será processada em API route)
  return {
    lancamentoId,
    metodoPagamento,
    valor: lancamento.valor,
    dataVencimento: lancamento.data_vencimento,
    descricao: lancamento.descricao,
    empresa,
  }
}

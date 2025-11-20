/**
 * Cliente API Asaas
 * Documentação: https://docs.asaas.com/
 */

export type TipoPagamentoAsaas = 'boleto' | 'pix' | 'cartao_credito' | 'link_pagamento'

export interface CobrancaAsaasRequest {
  customer: string // ID do cliente no Asaas (CPF/CNPJ ou ID interno)
  billingType: TipoPagamentoAsaas
  value: number
  dueDate: string // Formato: YYYY-MM-DD
  description?: string
  externalReference?: string
  installments?: number
  installmentValue?: number
  totalValue?: number
}

export interface CobrancaAsaasResponse {
  id: string
  customer: string
  subscription?: string
  installment?: string
  paymentLink?: string
  value: number
  netValue: number
  originalValue?: number
  interestValue?: number
  description?: string
  billingType: TipoPagamentoAsaas
  status: string
  dueDate: string
  originalDueDate: string
  paymentDate?: string
  clientPaymentDate?: string
  invoiceUrl?: string
  bankSlipUrl?: string
  transactionReceiptUrl?: string
  invoiceNumber?: string
  externalReference?: string
  deleted: boolean
  anticipated: boolean
  anticipable: boolean
  refunds?: any
  pixTransaction?: {
    id: string
    qrCode: string
    qrCodeBase64: string
    endToEndId?: string
    value: number
    status: string
  }
}

class AsaasClient {
  private apiKey: string
  private baseUrl: string
  private environment: 'sandbox' | 'production'

  constructor() {
    this.apiKey = process.env.ASAAS_API_KEY || ''
    this.environment = (process.env.ASAAS_ENVIRONMENT as 'sandbox' | 'production') || 'sandbox'
    this.baseUrl =
      this.environment === 'production'
        ? 'https://www.asaas.com/api/v3'
        : 'https://sandbox.asaas.com/api/v3'
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    if (!this.apiKey) {
      throw new Error('ASAAS_API_KEY não configurada')
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        access_token: this.apiKey,
        ...options.headers,
      },
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Erro desconhecido' }))
      throw new Error(error.message || `Erro na API Asaas: ${response.statusText}`)
    }

    return response.json()
  }

  /**
   * Criar uma nova cobrança
   */
  async criarCobranca(data: CobrancaAsaasRequest): Promise<CobrancaAsaasResponse> {
    return this.request<CobrancaAsaasResponse>('/payments', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  /**
   * Consultar status de uma cobrança
   */
  async consultarCobranca(asaasId: string): Promise<CobrancaAsaasResponse> {
    return this.request<CobrancaAsaasResponse>(`/payments/${asaasId}`)
  }

  /**
   * Cancelar uma cobrança
   */
  async cancelarCobranca(asaasId: string): Promise<CobrancaAsaasResponse> {
    return this.request<CobrancaAsaasResponse>(`/payments/${asaasId}`, {
      method: 'DELETE',
    })
  }

  /**
   * Gerar QR Code Pix para uma cobrança
   */
  async gerarQrCodePix(asaasId: string): Promise<{
    encodedImage: string
    payload: string
    expirationDate: string
  }> {
    return this.request(`/payments/${asaasId}/pixQrCode`)
  }

  /**
   * Criar ou atualizar cliente no Asaas
   */
  async criarCliente(data: {
    name: string
    email?: string
    phone?: string
    mobilePhone?: string
    cpfCnpj?: string
    postalCode?: string
    address?: string
    addressNumber?: string
    complement?: string
    province?: string
    city?: string
    state?: string
  }): Promise<{ id: string }> {
    return this.request('/customers', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  /**
   * Buscar cliente por CPF/CNPJ
   */
  async buscarCliente(cpfCnpj: string): Promise<{ id: string } | null> {
    try {
      const response = await this.request<{ data: Array<{ id: string }> }>(
        `/customers?cpfCnpj=${cpfCnpj}`
      )
      return response.data && response.data.length > 0 ? response.data[0] : null
    } catch {
      return null
    }
  }
}

export const asaasClient = new AsaasClient()


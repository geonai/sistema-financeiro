/**
 * Utilitários para máscaras de input
 */

/**
 * Aplica máscara de CNPJ
 */
export function maskCNPJ(value: string): string {
  const cleaned = value.replace(/\D/g, '')
  if (cleaned.length <= 14) {
    return cleaned
      .replace(/^(\d{2})(\d)/, '$1.$2')
      .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1/$2')
      .replace(/(\d{4})(\d)/, '$1-$2')
  }
  return value
}

/**
 * Aplica máscara de CPF
 */
export function maskCPF(value: string): string {
  const cleaned = value.replace(/\D/g, '')
  if (cleaned.length <= 11) {
    return cleaned
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
  }
  return value
}

/**
 * Aplica máscara de telefone
 */
export function maskPhone(value: string): string {
  const cleaned = value.replace(/\D/g, '')
  if (cleaned.length <= 10) {
    return cleaned
      .replace(/(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{4})(\d)/, '$1-$2')
  } else {
    return cleaned
      .replace(/(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{5})(\d)/, '$1-$2')
  }
}

/**
 * Aplica máscara de CEP
 */
export function maskCEP(value: string): string {
  const cleaned = value.replace(/\D/g, '')
  if (cleaned.length <= 8) {
    return cleaned.replace(/(\d{5})(\d)/, '$1-$2')
  }
  return value
}

/**
 * Aplica máscara de valor monetário
 */
export function maskCurrency(value: string): string {
  const cleaned = value.replace(/\D/g, '')
  const number = parseFloat(cleaned) / 100
  if (isNaN(number)) return ''
  
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(number)
}

/**
 * Remove máscaras e retorna apenas números
 */
export function unmask(value: string): string {
  return value.replace(/\D/g, '')
}

/**
 * Formata valor para exibição monetária
 */
export function formatCurrency(value: number | string): string {
  const num = typeof value === 'string' ? parseFloat(value) : value
  if (isNaN(num)) return 'R$ 0,00'
  
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(num)
}


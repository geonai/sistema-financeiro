import jsPDF from 'jspdf'
import * as XLSX from 'xlsx'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

// Função para exportar DRE em PDF
export function exportDREToPDF(dreData: any[], dataInicio: string, dataFim: string) {
  const doc = new jsPDF()
  
  // Configurações
  const pageWidth = doc.internal.pageSize.width
  const margin = 20
  let yPos = margin

  // Cabeçalho
  doc.setFontSize(18)
  doc.text('Demonstração do Resultado do Exercício', pageWidth / 2, yPos, { align: 'center' })
  yPos += 10

  doc.setFontSize(12)
  doc.text(
    `Período: ${format(new Date(dataInicio), 'dd/MM/yyyy', { locale: ptBR })} a ${format(new Date(dataFim), 'dd/MM/yyyy', { locale: ptBR })}`,
    pageWidth / 2,
    yPos,
    { align: 'center' }
  )
  yPos += 15

  // Tabela
  doc.setFontSize(10)
  let totalReceitas = 0
  let totalCustos = 0
  let totalDespesas = 0

  dreData.forEach((item: any) => {
    const descricao = item.descricao || item.conta || ''
    const valor = parseFloat(item.valor?.toString() || '0')

    if (yPos > 260) {
      doc.addPage()
      yPos = margin
    }

    doc.setFont('helvetica', 'normal')
    doc.text(descricao.substring(0, 50), margin, yPos)
    doc.setFont('helvetica', 'bold')
    doc.text(
      new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      }).format(valor),
      pageWidth - margin,
      yPos,
      { align: 'right' }
    )
    yPos += 7

    // Acumular totais
    if (descricao.toLowerCase().includes('receita') || descricao.toLowerCase().includes('faturamento')) {
      totalReceitas += valor
    } else if (descricao.toLowerCase().includes('custo')) {
      totalCustos += valor
    } else {
      totalDespesas += valor
    }
  })

  // Linha total
  yPos += 3
  doc.setLineWidth(0.5)
  doc.line(margin, yPos, pageWidth - margin, yPos)
  yPos += 5

  doc.setFont('helvetica', 'bold')
  const lucroLiquido = totalReceitas - totalCustos - totalDespesas
  doc.text('Lucro Líquido', margin, yPos)
  doc.text(
    new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(lucroLiquido),
    pageWidth - margin,
    yPos,
    { align: 'right' }
  )

  // Salvar PDF
  const fileName = `DRE_${format(new Date(), 'yyyy-MM-dd')}.pdf`
  doc.save(fileName)
}

// Função para exportar movimentações em Excel
export function exportMovimentacoesToExcel(movimentacoes: any[]) {
  // Preparar dados
  const dados = movimentacoes.map((mov) => ({
    Data: format(new Date(mov.data_transacao), 'dd/MM/yyyy', { locale: ptBR }),
    Tipo: mov.tipo_transacao,
    Descrição: mov.descricao,
    Empresa: mov.empresa?.nome_razao_social || '-',
    Categoria: mov.categoria?.nome || '-',
    Valor: parseFloat(mov.valor?.toString() || '0'),
    'Forma Pagamento': mov.forma_pagamento || '-',
    Conta: mov.conta_bancaria?.nome || '-',
  }))

  // Criar workbook
  const ws = XLSX.utils.json_to_sheet(dados)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Movimentações')

  // Ajustar largura das colunas
  const colWidths = [
    { wch: 12 }, // Data
    { wch: 20 }, // Tipo
    { wch: 40 }, // Descrição
    { wch: 30 }, // Empresa
    { wch: 25 }, // Categoria
    { wch: 15 }, // Valor
    { wch: 20 }, // Forma Pagamento
    { wch: 25 }, // Conta
  ]
  ws['!cols'] = colWidths

  // Salvar arquivo
  const fileName = `Movimentacoes_${format(new Date(), 'yyyy-MM-dd')}.xlsx`
  XLSX.writeFile(wb, fileName)
}

// Função para exportar proposta comercial em PDF
export function exportPropostaToPDF(proposta: any) {
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.width
  const margin = 20
  let yPos = margin

  // Cabeçalho
  doc.setFontSize(20)
  doc.setFont('helvetica', 'bold')
  doc.text('PROPOSTA COMERCIAL', pageWidth / 2, yPos, { align: 'center' })
  yPos += 10

  doc.setFontSize(12)
  doc.setFont('helvetica', 'normal')
  doc.text(`Número: ${proposta.numero_proposta}`, pageWidth / 2, yPos, { align: 'center' })
  yPos += 15

  // Dados da proposta
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text(proposta.titulo || 'Proposta Comercial', margin, yPos)
  yPos += 10

  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')

  if (proposta.contato) {
    doc.text(`Cliente: ${proposta.contato.nome || ''}`, margin, yPos)
    yPos += 7
    if (proposta.contato.empresa) {
      doc.text(`Empresa: ${proposta.contato.empresa}`, margin, yPos)
      yPos += 7
    }
  }

  doc.text(
    `Validade: ${proposta.validade_dias} dias a partir da data de envio`,
    margin,
    yPos
  )
  yPos += 10

  // Itens
  if (proposta.itens && Array.isArray(proposta.itens) && proposta.itens.length > 0) {
    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.text('Itens da Proposta', margin, yPos)
    yPos += 10

    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')

    proposta.itens.forEach((item: any, index: number) => {
      if (yPos > 260) {
        doc.addPage()
        yPos = margin
      }

      const nome = item.nome || item.nome_produto || `Item ${index + 1}`
      const quantidade = item.quantidade || 1
      const valorUnitario = parseFloat(item.valor_unitario?.toString() || item.preco_final?.toString() || '0')
      const valorTotal = parseFloat(item.valor_total?.toString() || item.preco_final?.toString() || valorUnitario)

      doc.text(`${index + 1}. ${nome}`, margin + 5, yPos)
      yPos += 5
      doc.setFontSize(9)
      doc.text(`   Quantidade: ${quantidade} | Valor Unitário: ${new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      }).format(valorUnitario)} | Total: ${new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL',
      }).format(valorTotal)}`, margin + 10, yPos)
      yPos += 7
      doc.setFontSize(10)
    })
  }

  // Total
  yPos += 5
  doc.setLineWidth(0.5)
  doc.line(margin, yPos, pageWidth - margin, yPos)
  yPos += 8

  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('Valor Total:', margin, yPos)
  doc.text(
    new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(parseFloat(proposta.valor_total?.toString() || '0')),
    pageWidth - margin,
    yPos,
    { align: 'right' }
  )

  // Condições
  if (proposta.condicoes_pagamento) {
    yPos += 15
    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.text('Condições de Pagamento', margin, yPos)
    yPos += 7
    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.text(proposta.condicoes_pagamento, margin, yPos, {
      maxWidth: pageWidth - 2 * margin,
    })
  }

  // Observações
  if (proposta.observacoes) {
    yPos += 15
    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.text('Observações', margin, yPos)
    yPos += 7
    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.text(proposta.observacoes, margin, yPos, {
      maxWidth: pageWidth - 2 * margin,
    })
  }

  // Salvar PDF
  const fileName = `${proposta.numero_proposta || 'Proposta'}_${format(new Date(), 'yyyy-MM-dd')}.pdf`
  doc.save(fileName)
}


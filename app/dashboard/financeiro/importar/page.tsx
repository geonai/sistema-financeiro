'use client'

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Upload, FileText, CheckCircle, XCircle, AlertCircle, Download, Loader2 } from 'lucide-react'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { toast } from 'sonner'
import { createLancamentoPrevio } from '@/lib/supabase-queries'
import type { LancamentoPrevio } from '@/lib/supabase-types'
import * as XLSX from 'xlsx'

interface LinhaPlanilha {
  descricao: string
  tipo: 'conta_pagar' | 'conta_receber'
  valor: number
  data_vencimento: string
  empresa?: string
  categoria?: string
  centro_custo?: string
  observacoes?: string
}

export default function ImportarPage() {
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [dadosProcessados, setDadosProcessados] = useState<LinhaPlanilha[]>([])
  const [linhasComErro, setLinhasComErro] = useState<number[]>([])
  const [importando, setImportando] = useState(false)
  const [resultado, setResultado] = useState<{ sucesso: number; erros: number } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const processarCSV = (texto: string): LinhaPlanilha[] => {
    const linhas = texto.split('\n').filter(linha => linha.trim())
    if (linhas.length < 2) {
      throw new Error('Arquivo CSV deve ter pelo menos um cabeçalho e uma linha de dados')
    }

    const cabecalho = linhas[0].split(',').map(h => h.trim().toLowerCase())
    
    // Mapear colunas esperadas
    const indices = {
      descricao: cabecalho.findIndex(h => h.includes('descrição') || h.includes('descricao') || h.includes('desc')),
      tipo: cabecalho.findIndex(h => h.includes('tipo') || h.includes('tipo_lancamento')),
      valor: cabecalho.findIndex(h => h.includes('valor') || h.includes('vlr')),
      data: cabecalho.findIndex(h => h.includes('data') || h.includes('vencimento') || h.includes('venc')),
      empresa: cabecalho.findIndex(h => h.includes('empresa') || h.includes('emp')),
      categoria: cabecalho.findIndex(h => h.includes('categoria') || h.includes('cat')),
      centro_custo: cabecalho.findIndex(h => h.includes('centro') || h.includes('custo') || h.includes('cc')),
      observacoes: cabecalho.findIndex(h => h.includes('observação') || h.includes('obs') || h.includes('observacoes')),
    }

    if (indices.descricao === -1 || indices.valor === -1 || indices.data === -1) {
      throw new Error('CSV deve conter colunas: descrição, valor e data de vencimento')
    }

    const dados: LinhaPlanilha[] = []
    const erros: number[] = []

    for (let i = 1; i < linhas.length; i++) {
      try {
        const colunas = linhas[i].split(',').map(c => c.trim().replace(/^"|"$/g, ''))
        
        const descricao = colunas[indices.descricao] || ''
        const valorStr = colunas[indices.valor]?.replace(/[^\d,.-]/g, '').replace(',', '.') || '0'
        const dataStr = colunas[indices.data] || ''
        
        if (!descricao || !valorStr || !dataStr) {
          erros.push(i + 1)
          continue
        }

        const valor = parseFloat(valorStr)
        if (isNaN(valor) || valor <= 0) {
          erros.push(i + 1)
          continue
        }

        // Processar tipo
        let tipo: 'conta_pagar' | 'conta_receber' = 'conta_pagar'
        if (indices.tipo !== -1) {
          const tipoStr = colunas[indices.tipo]?.toLowerCase() || ''
          if (tipoStr.includes('receber') || tipoStr.includes('receita') || tipoStr === 'r') {
            tipo = 'conta_receber'
          }
        }

        // Processar data
        let dataFormatada = dataStr
        // Tentar diferentes formatos de data
        if (dataStr.includes('/')) {
          const partes = dataStr.split('/')
          if (partes.length === 3) {
            dataFormatada = `${partes[2]}-${partes[1].padStart(2, '0')}-${partes[0].padStart(2, '0')}`
          }
        }

        dados.push({
          descricao,
          tipo,
          valor,
          data_vencimento: dataFormatada,
          empresa: indices.empresa !== -1 ? colunas[indices.empresa] : undefined,
          categoria: indices.categoria !== -1 ? colunas[indices.categoria] : undefined,
          centro_custo: indices.centro_custo !== -1 ? colunas[indices.centro_custo] : undefined,
          observacoes: indices.observacoes !== -1 ? colunas[indices.observacoes] : undefined,
        })
      } catch (error) {
        erros.push(i + 1)
      }
    }

    setLinhasComErro(erros)
    return dados
  }

  const processarExcel = (file: File): Promise<LinhaPlanilha[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer)
          const workbook = XLSX.read(data, { type: 'array' })
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
          const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 }) as any[][]
          
          if (jsonData.length < 2) {
            throw new Error('Planilha deve ter pelo menos um cabeçalho e uma linha de dados')
          }

          const cabecalho = jsonData[0].map((h: any) => String(h).trim().toLowerCase())
          
          const indices = {
            descricao: cabecalho.findIndex((h: string) => h.includes('descrição') || h.includes('descricao') || h.includes('desc')),
            tipo: cabecalho.findIndex((h: string) => h.includes('tipo') || h.includes('tipo_lancamento')),
            valor: cabecalho.findIndex((h: string) => h.includes('valor') || h.includes('vlr')),
            data: cabecalho.findIndex((h: string) => h.includes('data') || h.includes('vencimento') || h.includes('venc')),
            empresa: cabecalho.findIndex((h: string) => h.includes('empresa') || h.includes('emp')),
            categoria: cabecalho.findIndex((h: string) => h.includes('categoria') || h.includes('cat')),
            centro_custo: cabecalho.findIndex((h: string) => h.includes('centro') || h.includes('custo') || h.includes('cc')),
            observacoes: cabecalho.findIndex((h: string) => h.includes('observação') || h.includes('obs') || h.includes('observacoes')),
          }

          if (indices.descricao === -1 || indices.valor === -1 || indices.data === -1) {
            throw new Error('Planilha deve conter colunas: Descrição, Valor e Data de Vencimento')
          }

          const dados: LinhaPlanilha[] = []
          const erros: number[] = []

          for (let i = 1; i < jsonData.length; i++) {
            try {
              const linha = jsonData[i]
              if (!linha || linha.length === 0) continue

              const descricao = String(linha[indices.descricao] || '').trim()
              const valorStr = String(linha[indices.valor] || '0').replace(/[^\d,.-]/g, '').replace(',', '.')
              const dataStr = String(linha[indices.data] || '').trim()

              if (!descricao || !valorStr || !dataStr) {
                erros.push(i + 1)
                continue
              }

              const valor = parseFloat(valorStr)
              if (isNaN(valor) || valor <= 0) {
                erros.push(i + 1)
                continue
              }

              let tipo: 'conta_pagar' | 'conta_receber' = 'conta_pagar'
              if (indices.tipo !== -1) {
                const tipoStr = String(linha[indices.tipo] || '').toLowerCase()
                if (tipoStr.includes('receber') || tipoStr.includes('receita') || tipoStr === 'r') {
                  tipo = 'conta_receber'
                }
              }

              let dataFormatada = dataStr
              // Tentar converter data do Excel (número serial) ou formato de data
              if (typeof linha[indices.data] === 'number') {
                // Data serial do Excel - Excel conta desde 1900-01-01
                const excelEpoch = new Date(1900, 0, 1)
                const days = linha[indices.data] - 2 // Excel tem bug, começa de 1900-01-00
                const date = new Date(excelEpoch.getTime() + days * 24 * 60 * 60 * 1000)
                dataFormatada = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
              } else if (dataStr.includes('/')) {
                const partes = dataStr.split('/')
                if (partes.length === 3) {
                  dataFormatada = `${partes[2]}-${partes[1].padStart(2, '0')}-${partes[0].padStart(2, '0')}`
                }
              }

              dados.push({
                descricao,
                tipo,
                valor,
                data_vencimento: dataFormatada,
                empresa: indices.empresa !== -1 ? String(linha[indices.empresa] || '').trim() : undefined,
                categoria: indices.categoria !== -1 ? String(linha[indices.categoria] || '').trim() : undefined,
                centro_custo: indices.centro_custo !== -1 ? String(linha[indices.centro_custo] || '').trim() : undefined,
                observacoes: indices.observacoes !== -1 ? String(linha[indices.observacoes] || '').trim() : undefined,
              })
            } catch (error) {
              erros.push(i + 1)
            }
          }

          setLinhasComErro(erros)
          resolve(dados)
        } catch (error) {
          reject(error)
        }
      }

      reader.onerror = () => reject(new Error('Erro ao ler arquivo'))
      reader.readAsArrayBuffer(file)
    })
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setArquivo(file)
    setDadosProcessados([])
    setLinhasComErro([])
    setResultado(null)

    try {
      let dados: LinhaPlanilha[] = []

      if (file.name.endsWith('.csv') || file.name.endsWith('.txt')) {
        const texto = await file.text()
        dados = processarCSV(texto)
      } else if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        dados = await processarExcel(file)
      } else {
        toast.error('Formato de arquivo não suportado', {
          description: 'Use arquivos CSV ou Excel (.xlsx, .xls)',
        })
        return
      }
      
      if (dados.length === 0) {
        toast.error('Nenhum dado válido encontrado no arquivo')
        return
      }

      setDadosProcessados(dados)
      toast.success(`${dados.length} linha(s) processada(s) com sucesso`)
      
      if (linhasComErro.length > 0) {
        toast.warning(`${linhasComErro.length} linha(s) com erro`)
      }
    } catch (error: any) {
      toast.error('Erro ao processar arquivo', {
        description: error.message || 'Formato de arquivo inválido',
      })
    }
  }

  const handleImportar = async () => {
    if (dadosProcessados.length === 0) {
      toast.error('Nenhum dado para importar')
      return
    }

    setImportando(true)
    setResultado(null)

    let sucesso = 0
    let erros = 0
    const errosDetalhes: string[] = []

    try {
      // Importar em lotes para melhor performance
      const batchSize = 10
      for (let i = 0; i < dadosProcessados.length; i += batchSize) {
        const batch = dadosProcessados.slice(i, i + batchSize)
        await Promise.all(
          batch.map(async (linha, index) => {
        try {
          await createLancamentoPrevio({
            tipo_lancamento: linha.tipo,
            descricao: linha.descricao,
            valor: linha.valor,
            data_vencimento: linha.data_vencimento,
            observacoes: linha.observacoes,
            recorrente: false,
            pagamento_empresa_propria: true,
          })
          sucesso++
            } catch (error: any) {
          erros++
              const linhaNum = i + index + 2 // +2 porque linha 1 é cabeçalho
              errosDetalhes.push(`Linha ${linhaNum}: ${error.message || 'Erro desconhecido'}`)
              console.error(`Erro ao importar linha ${linhaNum}:`, linha, error)
        }
          })
        )
      }

      setResultado({ sucesso, erros })
      
      if (sucesso > 0) {
        toast.success(`${sucesso} lançamento(s) importado(s) com sucesso!`, {
          description: erros > 0 ? `${erros} falharam. Verifique os detalhes abaixo.` : undefined,
        })
      }
      
      if (erros > 0) {
        toast.error(`${erros} lançamento(s) falharam ao importar`, {
          description: 'Verifique os detalhes dos erros abaixo',
        })
      }

      // Limpar dados após importação bem-sucedida
      if (erros === 0) {
        setDadosProcessados([])
        setArquivo(null)
        if (fileInputRef.current) {
          fileInputRef.current.value = ''
        }
      }
    } catch (error: any) {
      toast.error('Erro ao importar dados', {
        description: error.message || 'Tente novamente',
      })
    } finally {
      setImportando(false)
    }
  }

  const baixarModelo = () => {
    const modelo = `Descrição,Tipo,Valor,Data Vencimento,Empresa,Categoria,Centro de Custo,Observações
Serviço de Consultoria,conta_receber,5000.00,2025-01-15,Cliente ABC,Receitas,Serviços,
Aluguel,conta_pagar,2000.00,2025-01-05,,Despesas Fixas,Administrativo,Pagamento mensal
Material de Escritório,conta_pagar,500.00,2025-01-10,,Despesas Variáveis,Administrativo,`

    const blob = new Blob([modelo], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', 'modelo_importacao.csv')
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Breadcrumbs */}
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Financeiro', href: '/dashboard/financeiro' },
          { label: 'Importar Dados' },
        ]}
      />

      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Importar Dados de Planilha</h1>
        <p className="text-muted-foreground">
          Importe suas contas a pagar e receber a partir de arquivos CSV
        </p>
      </div>

      {/* Instruções */}
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Como usar</AlertTitle>
        <AlertDescription className="mt-2">
          <ol className="list-decimal list-inside space-y-1">
            <li>Baixe o modelo CSV clicando no botão abaixo</li>
            <li>Preencha o modelo com seus dados (CSV ou Excel)</li>
            <li>Selecione o arquivo - ele será processado automaticamente</li>
            <li>Revise os dados processados e clique em "Importar Dados"</li>
          </ol>
          <p className="mt-2 text-sm">
            <strong>Colunas obrigatórias:</strong> Descrição, Tipo (conta_pagar ou conta_receber), Valor, Data Vencimento (YYYY-MM-DD ou DD/MM/YYYY)
          </p>
          <p className="mt-1 text-sm">
            <strong>Formatos suportados:</strong> CSV, Excel (.xlsx, .xls)
          </p>
        </AlertDescription>
      </Alert>

      {/* Botão de Download do Modelo */}
      <Card>
        <CardHeader>
          <CardTitle>Modelo de Importação</CardTitle>
          <CardDescription>
            Baixe o modelo CSV para preencher com seus dados. Você pode usar este modelo tanto em CSV quanto converter para Excel.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={baixarModelo} variant="outline">
            <Download className="mr-2 h-4 w-4" />
            Baixar Modelo CSV
          </Button>
        </CardContent>
      </Card>

      {/* Upload */}
      <Card>
        <CardHeader>
          <CardTitle>Selecionar Arquivo</CardTitle>
          <CardDescription>
            Selecione um arquivo CSV para importar
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="arquivo">Arquivo CSV</Label>
            <Input
              id="arquivo"
              type="file"
              accept=".csv,.txt,.xlsx,.xls"
              onChange={handleFileChange}
              ref={fileInputRef}
            />
            <p className="text-xs text-muted-foreground">
              Formatos suportados: CSV, Excel (.xlsx, .xls)
            </p>
          </div>

          {arquivo && (
            <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
              <FileText className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm font-medium">{arquivo.name}</span>
              <span className="text-xs text-muted-foreground">
                ({(arquivo.size / 1024).toFixed(2)} KB)
              </span>
            </div>
          )}

          {linhasComErro.length > 0 && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Atenção</AlertTitle>
              <AlertDescription>
                {linhasComErro.length} linha(s) tiveram erro ao processar: {linhasComErro.slice(0, 5).join(', ')}
                {linhasComErro.length > 5 && ` e mais ${linhasComErro.length - 5}...`}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Preview dos Dados */}
      {dadosProcessados.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Dados Processados</CardTitle>
                <CardDescription>
                  {dadosProcessados.length} linha(s) pronta(s) para importar
                </CardDescription>
              </div>
              <Button onClick={handleImportar} disabled={importando}>
                {importando ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Importando...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Importar Dados
                  </>
                )}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border max-h-[500px] overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Descrição</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Data Vencimento</TableHead>
                    <TableHead>Empresa</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dadosProcessados.map((linha, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        <span className={`text-xs px-2 py-1 rounded ${
                          linha.tipo === 'conta_pagar' 
                            ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-100' 
                            : 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-100'
                        }`}>
                          {linha.tipo === 'conta_pagar' ? 'A Pagar' : 'A Receber'}
                        </span>
                      </TableCell>
                      <TableCell className="font-medium">{linha.descricao}</TableCell>
                      <TableCell>
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        }).format(linha.valor)}
                      </TableCell>
                      <TableCell>{linha.data_vencimento}</TableCell>
                      <TableCell>{linha.empresa || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Resultado */}
      {resultado && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
          {resultado.erros === 0 ? (
                <CheckCircle className="h-5 w-5 text-green-600" />
          ) : (
                <XCircle className="h-5 w-5 text-red-600" />
          )}
            {resultado.erros === 0 ? 'Importação Concluída!' : 'Importação Parcial'}
            </CardTitle>
            <CardDescription>
            {resultado.sucesso} lançamento(s) importado(s) com sucesso.
            {resultado.erros > 0 && ` ${resultado.erros} lançamento(s) falharam.`}
            </CardDescription>
          </CardHeader>
          {resultado.erros > 0 && (
            <CardContent>
              <div className="rounded-md bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 p-4">
                <p className="text-sm font-medium text-red-900 dark:text-red-100 mb-2">
                  Erros encontrados:
                </p>
                <ul className="text-sm text-red-800 dark:text-red-200 space-y-1 max-h-40 overflow-y-auto">
                  {linhasComErro.map((linha, index) => (
                    <li key={index}>• Linha {linha}: Dados inválidos ou incompletos</li>
                  ))}
                </ul>
                <p className="text-xs text-red-700 dark:text-red-300 mt-2">
                  💡 Dica: Verifique se todas as colunas obrigatórias estão preenchidas e os formatos estão corretos.
                </p>
              </div>
            </CardContent>
          )}
        </Card>
      )}
    </div>
  )
}


'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { IconUpload, IconLoader2, IconCheck, IconX } from '@tabler/icons-react'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { toast } from 'sonner'
import { importarProdutos } from '@/lib/supabase-queries'
import * as XLSX from 'xlsx'
import type { Produto } from '@/lib/supabase-types'

export default function ImportarProdutosPage() {
  const [loading, setLoading] = useState(false)
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [preview, setPreview] = useState<any[]>([])
  const [resultado, setResultado] = useState<{ sucesso: number; erros: string[] } | null>(null)

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls') && !file.name.endsWith('.csv')) {
      toast.error('Formato inválido', {
        description: 'Por favor, selecione um arquivo Excel (.xlsx, .xls) ou CSV',
      })
      return
    }

    setArquivo(file)
    setResultado(null)

    // Ler arquivo para preview
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer)
        const workbook = XLSX.read(data, { type: 'array' })
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
        const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 }) as any[][]

        if (jsonData.length === 0) {
          toast.error('Arquivo vazio')
          return
        }

        // Converter para formato de preview (primeiras 5 linhas)
        const headers = jsonData[0] || []
        const rows = jsonData.slice(1, 6).map((row) => {
          const obj: any = {}
          headers.forEach((header, index) => {
            obj[header] = row[index] || ''
          })
          return obj
        })

        setPreview(rows)
      } catch (error) {
        toast.error('Erro ao ler arquivo', {
          description: 'Verifique se o arquivo está no formato correto',
        })
      }
    }

    if (file.name.endsWith('.csv')) {
      reader.readAsText(file)
    } else {
      reader.readAsArrayBuffer(file)
    }
  }

  async function handleImport() {
    if (!arquivo) {
      toast.error('Selecione um arquivo')
      return
    }

    setLoading(true)
    setResultado(null)

    try {
      const reader = new FileReader()
      reader.onload = async (e) => {
        try {
          let jsonData: any[][]

          if (arquivo.name.endsWith('.csv')) {
            const text = e.target?.result as string
            const lines = text.split('\n').filter((line) => line.trim())
            jsonData = lines.map((line) => line.split(',').map((cell) => cell.trim()))
          } else {
            const data = new Uint8Array(e.target?.result as ArrayBuffer)
            const workbook = XLSX.read(data, { type: 'array' })
            const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
            jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 }) as any[][]
          }

          if (jsonData.length < 2) {
            throw new Error('Arquivo deve ter pelo menos um cabeçalho e uma linha de dados')
          }

          const headers = jsonData[0].map((h: any) => String(h).toLowerCase().trim())
          const produtos: Array<Omit<Produto, 'id' | 'user_id' | 'data_criacao' | 'data_atualizacao'>> = []
          const erros: string[] = []

          // Mapear colunas esperadas
          const colMap: Record<string, string> = {
            'codigo': 'codigo',
            'código': 'codigo',
            'nome': 'nome',
            'descricao': 'descricao',
            'descrição': 'descricao',
            'unidade': 'unidade_medida',
            'unidade_medida': 'unidade_medida',
            'categoria': 'categoria_produto',
            'preco_compra': 'preco_compra',
            'preço_compra': 'preco_compra',
            'preco_venda': 'preco_venda',
            'preço_venda': 'preco_venda',
            'estoque': 'estoque_atual',
            'estoque_atual': 'estoque_atual',
            'estoque_minimo': 'estoque_minimo',
            'estoque_mínimo': 'estoque_minimo',
          }

          for (let i = 1; i < jsonData.length; i++) {
            const row = jsonData[i]
            if (row.every((cell) => !cell || cell === '')) continue // Linha vazia

            try {
              const produto: any = {
                nome: '',
                unidade_medida: 'UN' as const,
                preco_compra: 0,
                preco_venda: 0,
                estoque_atual: 0,
                estoque_minimo: 0,
                ativo: true,
              }

              headers.forEach((header, index) => {
                const mappedField = colMap[header]
                if (mappedField && row[index] !== undefined && row[index] !== '') {
                  const value = row[index]

                  if (mappedField === 'preco_compra' || mappedField === 'preco_venda' || 
                      mappedField === 'estoque_atual' || mappedField === 'estoque_minimo') {
                    produto[mappedField] = parseFloat(String(value).replace(',', '.')) || 0
                  } else if (mappedField === 'unidade_medida') {
                    produto[mappedField] = String(value).toUpperCase() || 'UN'
                  } else {
                    produto[mappedField] = String(value)
                  }
                }
              })

              if (!produto.nome) {
                erros.push(`Linha ${i + 1}: Nome é obrigatório`)
                continue
              }

              produtos.push(produto)
            } catch (error: any) {
              erros.push(`Linha ${i + 1}: ${error.message || 'Erro ao processar'}`)
            }
          }

          if (produtos.length === 0) {
            throw new Error('Nenhum produto válido encontrado no arquivo')
          }

          // Importar em lotes para melhor performance
          const batchSize = 50
          let sucesso = 0

          for (let i = 0; i < produtos.length; i += batchSize) {
            const batch = produtos.slice(i, i + batchSize)
            try {
              await importarProdutos(batch)
              sucesso += batch.length
            } catch (error: any) {
              erros.push(`Erro ao importar lote ${Math.floor(i / batchSize) + 1}: ${error.message}`)
            }
          }

          setResultado({ sucesso, erros })
          
          if (sucesso > 0) {
            toast.success(`${sucesso} produto(s) importado(s) com sucesso!`)
          }
          if (erros.length > 0) {
            toast.warning(`${erros.length} erro(s) encontrado(s)`, {
              description: 'Verifique os detalhes abaixo',
            })
          }
        } catch (error: any) {
          toast.error('Erro ao importar produtos', {
            description: error.message || 'Tente novamente.',
          })
          setResultado({ sucesso: 0, erros: [error.message] })
        } finally {
          setLoading(false)
        }
      }

      if (arquivo.name.endsWith('.csv')) {
        reader.readAsText(arquivo)
      } else {
        reader.readAsArrayBuffer(arquivo)
      }
    } catch (error: any) {
      toast.error('Erro ao processar arquivo', {
        description: error.message || 'Tente novamente.',
      })
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Produtos', href: '/dashboard/produtos' },
          { label: 'Importar' },
        ]}
      />

      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Importar Produtos</h1>
        <p className="text-muted-foreground">
          Importe produtos em massa a partir de um arquivo Excel ou CSV
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Upload de Arquivo</CardTitle>
          <CardDescription>
            Selecione um arquivo Excel (.xlsx, .xls) ou CSV com os produtos
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              disabled={loading}
              className="flex-1"
            />
            <Button onClick={handleImport} disabled={!arquivo || loading}>
              {loading ? (
                <>
                  <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                  Importando...
                </>
              ) : (
                <>
                  <IconUpload className="mr-2 h-4 w-4" />
                  Importar
                </>
              )}
            </Button>
          </div>

          {preview.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-semibold mb-2">Preview (primeiras 5 linhas):</h3>
              <div className="border rounded-lg overflow-auto max-h-64">
                <table className="w-full text-sm">
                  <thead className="bg-muted">
                    <tr>
                      {Object.keys(preview[0] || {}).map((key) => (
                        <th key={key} className="p-2 text-left border-b">
                          {key}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((row, i) => (
                      <tr key={i}>
                        {Object.values(row).map((value, j) => (
                          <td key={j} className="p-2 border-b">
                            {String(value || '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {resultado && (
            <div className="mt-4 space-y-2">
              <div className="flex items-center gap-2">
                {resultado.sucesso > 0 && (
                  <div className="flex items-center gap-2 text-green-600">
                    <IconCheck className="h-4 w-4" />
                    <span className="font-semibold">{resultado.sucesso} produto(s) importado(s)</span>
                  </div>
                )}
                {resultado.erros.length > 0 && (
                  <div className="flex items-center gap-2 text-red-600">
                    <IconX className="h-4 w-4" />
                    <span className="font-semibold">{resultado.erros.length} erro(s)</span>
                  </div>
                )}
              </div>

              {resultado.erros.length > 0 && (
                <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
                  <h4 className="text-sm font-semibold mb-2">Erros encontrados:</h4>
                  <ul className="text-sm space-y-1 max-h-48 overflow-y-auto">
                    {resultado.erros.map((erro, i) => (
                      <li key={i} className="text-destructive">• {erro}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div className="mt-4 p-4 bg-muted rounded-lg">
            <h4 className="text-sm font-semibold mb-2">Formato esperado:</h4>
            <p className="text-xs text-muted-foreground mb-2">
              O arquivo deve ter as seguintes colunas (nomes podem variar):
            </p>
            <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
              <li><strong>Código</strong> (opcional)</li>
              <li><strong>Nome</strong> (obrigatório)</li>
              <li><strong>Descrição</strong> (opcional)</li>
              <li><strong>Unidade</strong> (UN, KG, LT, MT, M2, M3, CX, PC)</li>
              <li><strong>Categoria</strong> (opcional)</li>
              <li><strong>Preço Compra</strong> (opcional, padrão: 0)</li>
              <li><strong>Preço Venda</strong> (opcional, padrão: 0)</li>
              <li><strong>Estoque</strong> (opcional, padrão: 0)</li>
              <li><strong>Estoque Mínimo</strong> (opcional, padrão: 0)</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}


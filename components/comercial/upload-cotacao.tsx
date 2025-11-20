'use client'

import { useState, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { IconUpload, IconX, IconFile, IconLoader2 } from '@tabler/icons-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'

interface ArquivoCotacao {
  id: string
  nome: string
  url: string
  tamanho?: number
  tipo?: string
}

interface UploadCotacaoProps {
  value?: ArquivoCotacao[]
  onChange?: (arquivos: ArquivoCotacao[]) => void
  maxFiles?: number
  folder?: string
}

export function UploadCotacao({ 
  value = [], 
  onChange, 
  maxFiles = 10,
  folder = 'cotacoes' 
}: UploadCotacaoProps) {
  const [uploading, setUploading] = useState(false)
  const [arquivos, setArquivos] = useState<ArquivoCotacao[]>(value)

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    if (arquivos.length + files.length > maxFiles) {
      toast.error(`Máximo de ${maxFiles} arquivos permitidos`)
      return
    }

    setUploading(true)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Usuário não autenticado')

      const novosArquivos: ArquivoCotacao[] = []

      for (const file of Array.from(files)) {
        // Validar tipo de arquivo
        const extensao = file.name.split('.').pop()?.toLowerCase()
        const tiposPermitidos = ['pdf', 'xlsx', 'xls', 'doc', 'docx', 'jpg', 'jpeg', 'png']
        
        if (!extensao || !tiposPermitidos.includes(extensao)) {
          toast.error(`Tipo de arquivo não permitido: ${file.name}`)
          continue
        }

        // Validar tamanho (máximo 10MB)
        if (file.size > 10 * 1024 * 1024) {
          toast.error(`Arquivo muito grande: ${file.name} (máximo 10MB)`)
          continue
        }

        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}-${file.name}`
        const filePath = `${folder}/${user.id}/${fileName}`

        // Upload para Supabase Storage
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('cotacoes')
          .upload(filePath, file, {
            cacheControl: '3600',
            upsert: false,
          })

        if (uploadError) {
          console.error('Erro no upload:', uploadError)
          toast.error(`Erro ao fazer upload de ${file.name}`)
          continue
        }

        // Obter URL pública
        const { data: urlData } = supabase.storage
          .from('cotacoes')
          .getPublicUrl(filePath)

        const novoArquivo: ArquivoCotacao = {
          id: Date.now().toString() + Math.random().toString(36).substring(7),
          nome: file.name,
          url: urlData.publicUrl,
          tamanho: file.size,
          tipo: file.type,
        }

        novosArquivos.push(novoArquivo)
      }

      const arquivosAtualizados = [...arquivos, ...novosArquivos]
      setArquivos(arquivosAtualizados)
      onChange?.(arquivosAtualizados)
      
      if (novosArquivos.length > 0) {
        toast.success(`${novosArquivos.length} arquivo(s) enviado(s) com sucesso!`)
      }
    } catch (error: any) {
      console.error('Erro ao fazer upload:', error)
      toast.error('Erro ao fazer upload dos arquivos', {
        description: error.message,
      })
    } finally {
      setUploading(false)
      // Limpar input
      e.target.value = ''
    }
  }, [arquivos, maxFiles, folder, onChange])

  const handleRemove = useCallback((id: string) => {
    const arquivosAtualizados = arquivos.filter(a => a.id !== id)
    setArquivos(arquivosAtualizados)
    onChange?.(arquivosAtualizados)
  }, [arquivos, onChange])

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return ''
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Button
          type="button"
          variant="outline"
          onClick={() => document.getElementById('file-upload')?.click()}
          disabled={uploading || arquivos.length >= maxFiles}
        >
          {uploading ? (
            <>
              <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
              Enviando...
            </>
          ) : (
            <>
              <IconUpload className="mr-2 h-4 w-4" />
              Adicionar Arquivos
            </>
          )}
        </Button>
        <input
          id="file-upload"
          type="file"
          multiple
          accept=".pdf,.xlsx,.xls,.doc,.docx,.jpg,.jpeg,.png"
          onChange={handleFileChange}
          className="hidden"
          disabled={uploading || arquivos.length >= maxFiles}
        />
        <span className="text-sm text-muted-foreground">
          {arquivos.length}/{maxFiles} arquivos
        </span>
      </div>

      {arquivos.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium">Arquivos anexados:</p>
          <div className="space-y-2">
            {arquivos.map((arquivo) => (
              <div
                key={arquivo.id}
                className="flex items-center justify-between p-3 border rounded-lg bg-muted/50"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <IconFile className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{arquivo.nome}</p>
                    {arquivo.tamanho && (
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(arquivo.tamanho)}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => window.open(arquivo.url, '_blank')}
                    title="Visualizar"
                  >
                    <IconFile className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemove(arquivo.id)}
                    title="Remover"
                  >
                    <IconX className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}


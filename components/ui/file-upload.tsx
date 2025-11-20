'use client'

import { useState, useRef, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { IconUpload, IconX, IconLoader2, IconFile, IconCheck } from '@tabler/icons-react'
import { uploadFile, validateFileType, formatFileSize, deleteFile } from '@/lib/storage'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface FileUploadProps {
  value?: string // URL do arquivo atual
  onChange?: (url: string | null) => void
  folder?: string
  accept?: string[]
  maxSize?: number // em bytes
  label?: string
  description?: string
  disabled?: boolean
  onUploadComplete?: (url: string) => void
  onDelete?: () => void
}

const DEFAULT_ACCEPT = [
  'application/pdf',
  'image/*',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]

export function FileUpload({
  value,
  onChange,
  folder = 'uploads',
  accept = DEFAULT_ACCEPT,
  maxSize = 10 * 1024 * 1024, // 10 MB padrão
  label = 'Upload de Arquivo',
  description,
  disabled = false,
  onUploadComplete,
  onDelete,
}: FileUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [preview, setPreview] = useState<string | null>(value || null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validar tipo
    if (!validateFileType(file, accept)) {
      toast.error('Tipo de arquivo não permitido', {
        description: `Apenas os seguintes tipos são permitidos: ${accept.join(', ')}`,
      })
      return
    }

    // Validar tamanho
    if (file.size > maxSize) {
      toast.error('Arquivo muito grande', {
        description: `Tamanho máximo: ${formatFileSize(maxSize)}`,
      })
      return
    }

    try {
      setUploading(true)
      setUploadProgress(0)

      // Simular progresso (o Supabase Storage não fornece progresso real ainda)
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 200)

      const { url } = await uploadFile(file, folder, {
        maxSize,
        onProgress: (progress) => setUploadProgress(progress),
      })

      clearInterval(progressInterval)
      setUploadProgress(100)

      setPreview(url)
      onChange?.(url)
      onUploadComplete?.(url)

      toast.success('Arquivo enviado com sucesso!', {
        description: `Arquivo: ${file.name}`,
      })
    } catch (error: any) {
      console.error('Erro ao fazer upload:', error)
      toast.error('Erro ao enviar arquivo', {
        description: error.message || 'Tente novamente.',
      })
    } finally {
      setUploading(false)
      setUploadProgress(0)
      // Limpar input
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }, [accept, maxSize, folder, onChange, onUploadComplete])

  const handleDelete = useCallback(async () => {
    if (!value) return

    try {
      // Extrair caminho da URL
      const urlParts = value.split('/')
      const filePathIndex = urlParts.findIndex((part) => part === 'anexos')
      if (filePathIndex === -1) {
        // Se não conseguir extrair o caminho, apenas limpar o estado
        setPreview(null)
        onChange?.(null)
        onDelete?.()
        return
      }

      const filePath = urlParts.slice(filePathIndex + 1).join('/')
      await deleteFile(filePath)

      setPreview(null)
      onChange?.(null)
      onDelete?.()

      toast.success('Arquivo excluído com sucesso!')
    } catch (error: any) {
      console.error('Erro ao deletar arquivo:', error)
      toast.error('Erro ao excluir arquivo', {
        description: error.message || 'Tente novamente.',
      })
    }
  }, [value, onChange, onDelete])

  const isImage = preview?.match(/\.(jpg|jpeg|png|gif|webp)$/i)

  return (
    <div className="space-y-2">
      {label && (
        <Label htmlFor="file-upload">{label}</Label>
      )}
      {description && (
        <p className="text-sm text-muted-foreground">{description}</p>
      )}

      {preview ? (
        <div className="border rounded-lg p-4 space-y-3">
          {isImage ? (
            <div className="relative w-full h-48 rounded-lg overflow-hidden border">
              <img
                src={preview}
                alt="Preview"
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <div className="flex items-center gap-3 p-4 bg-muted rounded-lg">
              <IconFile className="h-8 w-8 text-muted-foreground" />
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">
                  {value?.split('/').pop() || 'Arquivo anexado'}
                </p>
                <a
                  href={preview}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-primary hover:underline"
                >
                  Ver arquivo
                </a>
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading || disabled}
            >
              <IconUpload className="mr-2 h-4 w-4" />
              Substituir
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDelete}
              disabled={uploading || disabled}
            >
              <IconX className="mr-2 h-4 w-4" />
              Remover
            </Button>
          </div>
        </div>
      ) : (
        <div
          className={cn(
            'border-2 border-dashed rounded-lg p-6 transition-colors',
            uploading
              ? 'border-primary bg-primary/5'
              : 'border-muted-foreground/25 hover:border-primary/50',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
        >
          <div className="flex flex-col items-center justify-center space-y-4">
            {uploading ? (
              <>
                <IconLoader2 className="h-8 w-8 animate-spin text-primary" />
                <div className="w-full max-w-xs">
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground mt-2 text-center">
                    Enviando... {uploadProgress}%
                  </p>
                </div>
              </>
            ) : (
              <>
                <IconUpload className="h-8 w-8 text-muted-foreground" />
                <div className="text-center space-y-1">
                  <Label
                    htmlFor="file-upload"
                    className="text-sm font-medium cursor-pointer text-primary hover:underline"
                  >
                    Clique para fazer upload
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    ou arraste o arquivo aqui
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Tamanho máximo: {formatFileSize(maxSize)}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <Input
        id="file-upload"
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept={accept.join(',')}
        onChange={handleFileSelect}
        disabled={uploading || disabled}
      />
    </div>
  )
}


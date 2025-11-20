import { supabase } from './supabase'

const BUCKET_NAME = 'anexos'

/**
 * Upload de arquivo para o Supabase Storage
 */
export async function uploadFile(
  file: File,
  folder: string = 'uploads',
  options?: {
    onProgress?: (progress: number) => void
    maxSize?: number // em bytes
  }
): Promise<{ path: string; url: string }> {
  // Validar tamanho do arquivo
  if (options?.maxSize && file.size > options.maxSize) {
    throw new Error(`Arquivo muito grande. Tamanho máximo: ${(options.maxSize / 1024 / 1024).toFixed(2)} MB`)
  }

  // Gerar nome único para o arquivo
  const fileExt = file.name.split('.').pop()
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`
  const filePath = `${folder}/${fileName}`

  // Upload do arquivo
  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    })

  if (error) {
    throw new Error(`Erro ao fazer upload: ${error.message}`)
  }

  // Obter URL pública
  const { data: urlData } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath)

  return {
    path: filePath,
    url: urlData.publicUrl,
  }
}

/**
 * Deletar arquivo do Supabase Storage
 */
export async function deleteFile(filePath: string): Promise<void> {
  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .remove([filePath])

  if (error) {
    throw new Error(`Erro ao deletar arquivo: ${error.message}`)
  }
}

/**
 * Obter URL pública de um arquivo
 */
export function getPublicUrl(filePath: string): string {
  const { data } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath)

  return data.publicUrl
}

/**
 * Download de arquivo do Supabase Storage
 */
export async function downloadFile(filePath: string): Promise<Blob> {
  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .download(filePath)

  if (error) {
    throw new Error(`Erro ao fazer download: ${error.message}`)
  }

  return data
}

/**
 * Listar arquivos em uma pasta
 */
export async function listFiles(folder: string = ''): Promise<string[]> {
  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .list(folder)

  if (error) {
    throw new Error(`Erro ao listar arquivos: ${error.message}`)
  }

  return data.map((file) => `${folder}/${file.name}`).filter((path) => path !== '/')
}

/**
 * Validar tipo de arquivo permitido
 */
export function validateFileType(file: File, allowedTypes: string[]): boolean {
  const fileType = file.type || file.name.split('.').pop()?.toLowerCase()
  return allowedTypes.some((type) => {
    if (type.includes('*')) {
      const baseType = type.split('/')[0]
      return fileType?.startsWith(baseType)
    }
    return fileType === type || file.name.toLowerCase().endsWith(`.${type}`)
  })
}

/**
 * Obter tamanho formatado do arquivo
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
}


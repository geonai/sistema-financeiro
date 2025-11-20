import { useState, useMemo } from 'react'

interface UsePaginationProps<T> {
  data?: T[]
  itemsPerPage?: number
}

export function usePagination<T>({ data = [], itemsPerPage = 50 }: UsePaginationProps<T>) {
  const [currentPage, setCurrentPage] = useState(1)

  // Garantir que data seja sempre um array
  const safeData = Array.isArray(data) ? data : []
  const dataLength = safeData.length

  const totalPages = Math.max(1, Math.ceil(dataLength / itemsPerPage))

  const paginatedData = useMemo(() => {
    if (dataLength === 0) return []
    const startIndex = (currentPage - 1) * itemsPerPage
    const endIndex = startIndex + itemsPerPage
    return safeData.slice(startIndex, endIndex)
  }, [safeData, currentPage, itemsPerPage, dataLength])

  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page)
    }
  }

  const nextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage((prev) => prev + 1)
    }
  }

  const previousPage = () => {
    if (currentPage > 1) {
      setCurrentPage((prev) => prev - 1)
    }
  }

  const reset = () => {
    setCurrentPage(1)
  }

  return {
    currentPage,
    totalPages,
    itemsPerPage,
    paginatedData,
    goToPage,
    nextPage,
    previousPage,
    reset,
    hasNextPage: currentPage < totalPages,
    hasPreviousPage: currentPage > 1,
    totalItems: dataLength,
    startIndex: (currentPage - 1) * itemsPerPage,
    endIndex: Math.min(currentPage * itemsPerPage, dataLength),
  }
}


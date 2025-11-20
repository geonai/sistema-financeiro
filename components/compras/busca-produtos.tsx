"use client"

import * as React from "react"
import { useState, useEffect } from "react"
import { IconSearch, IconCheck } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { getProdutos } from "@/lib/supabase-queries"
import { cn } from "@/lib/utils"
import type { Produto } from "@/lib/supabase-types"

interface BuscaProdutosProps {
  value?: string
  onSelect: (produto: Produto | null) => void
  placeholder?: string
}

export function BuscaProdutos({ value, onSelect, placeholder = "Buscar produto..." }: BuscaProdutosProps) {
  const [open, setOpen] = useState(false)
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [busca, setBusca] = useState("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open && busca.length >= 2) {
      loadProdutos()
    } else if (busca.length < 2) {
      setProdutos([])
    }
  }, [busca, open])

  async function loadProdutos() {
    try {
      setLoading(true)
      const dados = await getProdutos(busca)
      setProdutos(dados || [])
    } catch (error) {
      console.error('Erro ao buscar produtos:', error)
      setProdutos([])
    } finally {
      setLoading(false)
    }
  }

  const produtoSelecionado = produtos.find((p) => p.id === value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
        >
          {produtoSelecionado
            ? `${produtoSelecionado.codigo ? produtoSelecionado.codigo + ' - ' : ''}${produtoSelecionado.nome}`
            : placeholder}
          <IconSearch className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0" align="start">
        <Command>
          <CommandInput
            placeholder="Digite para buscar..."
            value={busca}
            onValueChange={setBusca}
          />
          <CommandList>
            {loading ? (
              <CommandEmpty>Buscando...</CommandEmpty>
            ) : produtos.length === 0 ? (
              <CommandEmpty>Nenhum produto encontrado</CommandEmpty>
            ) : (
              <CommandGroup>
                {produtos.map((produto) => (
                  <CommandItem
                    key={produto.id}
                    value={produto.id}
                    onSelect={() => {
                      onSelect(produto)
                      setOpen(false)
                      setBusca("")
                    }}
                  >
                    <IconCheck
                      className={cn(
                        "mr-2 h-4 w-4",
                        value === produto.id ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <div className="flex flex-col">
                      <span className="font-medium">
                        {produto.codigo ? `${produto.codigo} - ` : ''}{produto.nome}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL',
                        }).format(produto.preco_venda || 0)} • Estoque: {produto.estoque_atual?.toFixed(3) || '0.000'} {produto.unidade_medida}
                      </span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}


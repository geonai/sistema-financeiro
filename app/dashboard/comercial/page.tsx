"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { IconClipboardList, IconFileInvoice, IconCalculator, IconSend, IconTrendingUp, IconUsers } from "@tabler/icons-react"
import Link from "next/link"

export default function ComercialPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Área Comercial</h1>
        <p className="text-muted-foreground mt-2">
          Gerencie solicitações de campo, cotações e propostas comerciais
        </p>
      </div>

      {/* Cards de Acesso Rápido */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <IconClipboardList className="h-8 w-8 text-blue-600 mb-2" />
            <CardTitle>Solicitações de Campo</CardTitle>
            <CardDescription>
              Visualize e gerencie solicitações dos analistas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/dashboard/comercial/solicitacoes">
              <Button className="w-full">
                Acessar Solicitações
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <IconFileInvoice className="h-8 w-8 text-purple-600 mb-2" />
            <CardTitle>Cotações</CardTitle>
            <CardDescription>
              Gerencie cotações de fornecedores
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/dashboard/comercial/cotacoes">
              <Button className="w-full">
                Acessar Cotações
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <IconCalculator className="h-8 w-8 text-green-600 mb-2" />
            <CardTitle>Precificação</CardTitle>
            <CardDescription>
              Calcule margens e preços finais
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/dashboard/comercial/precificacao">
              <Button className="w-full">
                Acessar Precificação
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <IconSend className="h-8 w-8 text-orange-600 mb-2" />
            <CardTitle>Propostas</CardTitle>
            <CardDescription>
              Gere e envie propostas comerciais
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/dashboard/comercial/propostas">
              <Button className="w-full">
                Acessar Propostas
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <IconUsers className="h-8 w-8 text-cyan-600 mb-2" />
            <CardTitle>Contatos</CardTitle>
            <CardDescription>
              Gerencie contatos de clientes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/dashboard/comercial/contatos">
              <Button className="w-full">
                Acessar Contatos
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <IconTrendingUp className="h-8 w-8 text-indigo-600 mb-2" />
            <CardTitle>Análise</CardTitle>
            <CardDescription>
              Relatórios e métricas comerciais
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full" variant="outline">
              Em breve
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Resumo Rápido */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Solicitações Pendentes</CardTitle>
            <IconClipboardList className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">8</div>
            <p className="text-xs text-muted-foreground">
              Aguardando cotação
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Propostas Este Mês</CardTitle>
            <IconFileInvoice className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">24</div>
            <p className="text-xs text-muted-foreground">
              +15% em relação ao mês anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taxa de Aprovação</CardTitle>
            <IconTrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">68%</div>
            <p className="text-xs text-muted-foreground">
              Propostas aprovadas
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

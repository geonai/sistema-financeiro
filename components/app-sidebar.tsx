"use client"

import * as React from "react"
import Link from "next/link"
import {
  IconCash,
  IconChartBar,
  IconCreditCard,
  IconFileInvoice,
  IconHelp,
  IconReceipt,
  IconReport,
  IconSearch,
  IconSettings,
  IconTrendingUp,
  IconWallet,
  IconUsers,
  IconFileText,
  IconChartLine,
  IconPlus,
  IconShoppingCart,
  IconClipboardList,
  IconCalculator,
  IconSend,
  IconPackage,
  IconShield,
} from "@tabler/icons-react"

import { NavDocuments } from '@/components/nav-documents'
import { NavMain } from '@/components/nav-main'
import { NavSecondary } from '@/components/nav-secondary'
import { NavUser } from '@/components/nav-user'
import { ModalNovoLancamento } from '@/components/financeiro/modal-novo-lancamento'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar'

const data = {
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: IconChartBar,
    },
    {
      title: "Entidades",
      url: "/dashboard/entidades",
      icon: IconUsers,
      items: [
        {
          title: "Empresas",
          url: "/dashboard/entidades",
        },
        {
          title: "Clientes Ativos",
          url: "/dashboard/clientes",
        },
        {
          title: "Centros de Custo",
          url: "/dashboard/entidades",
        },
        {
          title: "Categorias",
          url: "/dashboard/entidades",
        },
      ],
    },
    {
      title: "Comercial",
      url: "/dashboard/comercial",
      icon: IconShoppingCart,
      items: [
        {
          title: "Solicitações",
          url: "/dashboard/comercial/solicitacoes",
        },
        {
          title: "Cotações",
          url: "/dashboard/comercial/cotacoes",
        },
        {
          title: "Precificação",
          url: "/dashboard/comercial/precificacao",
        },
        {
          title: "Propostas",
          url: "/dashboard/comercial/propostas",
        },
        {
          title: "Contatos",
          url: "/dashboard/comercial/contatos",
        },
      ],
    },
    {
      title: "Fornecedores",
      url: "/dashboard/fornecedores",
      icon: IconPackage,
    },
    {
      title: "Financeiro",
      url: "/dashboard/financeiro",
      icon: IconCash,
      items: [
        {
          title: "Contratos",
          url: "/dashboard/financeiro/contratos",
        },
        {
          title: "Contas a Pagar",
          url: "/dashboard/financeiro/contas-pagar",
        },
        {
          title: "Contas a Receber",
          url: "/dashboard/financeiro/contas-receber",
        },
        {
          title: "Contas Bancárias",
          url: "/dashboard/financeiro/contas-bancarias",
        },
        {
          title: "Calendário de Parcelas",
          url: "/dashboard/financeiro/calendario",
        },
        {
          title: "Importar Dados",
          url: "/dashboard/financeiro/importar",
        },
      ],
    },
    {
      title: "Metas",
      url: "/dashboard/metas",
      icon: IconTrendingUp,
    },
    {
      title: "Ponto de Equilíbrio",
      url: "/dashboard/ponto-equilibrio",
      icon: IconCalculator,
    },
    {
      title: "Indicadores",
      url: "/dashboard/indicadores",
      icon: IconChartLine,
    },
    {
      title: "Relatórios",
      url: "/dashboard/relatorios",
      icon: IconFileText,
    },
    {
      title: "Produtos",
      url: "/dashboard/produtos",
      icon: IconPackage,
    },
    {
      title: "Compras",
      url: "/dashboard/compras/pedidos",
      icon: IconShoppingCart,
    },
    {
      title: "Notas Fiscais",
      url: "/dashboard/notas-fiscais",
      icon: IconReceipt,
    },
    {
      title: "Admin",
      url: "/dashboard/admin/usuarios",
      icon: IconShield,
      items: [
        {
          title: "Usuários",
          url: "/dashboard/admin/usuarios",
        },
      ],
    },
  ],
  navSecondary: [
    {
      title: "Configurações",
      url: "/dashboard/configuracoes",
      icon: IconSettings,
    },
    {
      title: "Ajuda",
      url: "#",
      icon: IconHelp,
    },
    {
      title: "Buscar",
      url: "#",
      icon: IconSearch,
    },
  ],
  documents: [
    {
      name: "Relatórios",
      url: "/dashboard/relatorios",
      icon: IconReport,
    },
    {
      name: "DRE",
      url: "/dashboard/relatorios/dre",
      icon: IconChartBar,
    },
    {
      name: "Movimentações",
      url: "/dashboard/relatorios/movimentacoes",
      icon: IconCash,
    },
  ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <Link href="/dashboard">
                <IconCash className="!size-5" />
                <span className="text-base font-semibold">Sistema Financeiro</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <div className="p-2">
          <ModalNovoLancamento />
        </div>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavDocuments items={data.documents} />
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  )
}

import { ContasPagarReceber } from "@/components/financeiro/contas-pagar-receber"
import { BreadcrumbWrapper } from "@/components/ui/breadcrumb-wrapper"

export default function ContasReceberPage() {
  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Breadcrumbs */}
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Financeiro', href: '/dashboard/financeiro' },
          { label: 'Contas a Receber' },
        ]}
      />

      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Contas a Receber</h1>
        <p className="text-muted-foreground">
          Gerencie recebimentos futuros e realizados
        </p>
      </div>

      <ContasPagarReceber tipo="conta_receber" />
    </div>
  )
}

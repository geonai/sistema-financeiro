'use client'

import { CalendarioParcelas } from '@/components/financeiro/calendario-parcelas'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'

export default function CalendarioPage() {
  return (
    <div className="flex flex-col gap-6 p-6">
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Financeiro', href: '/dashboard/financeiro' },
          { label: 'Calendário de Parcelas' },
        ]}
      />

      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Calendário de Parcelas</h1>
        <p className="text-muted-foreground">
          Visualize e gerencie as parcelas dos contratos parcelados
        </p>
      </div>

      <CalendarioParcelas />
    </div>
  )
}


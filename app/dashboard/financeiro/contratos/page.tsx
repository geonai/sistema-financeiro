import { ContratosList } from "@/components/financeiro/contratos-list"

export default function ContratosPage() {
  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Contratos e Serviços</h1>
        <p className="text-muted-foreground">
          Gerencie contratos, acompanhe valores e prazos
        </p>
      </div>

      <ContratosList />
    </div>
  )
}

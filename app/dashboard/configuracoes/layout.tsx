export default function ConfiguracoesLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center">
          <h2 className="text-lg font-semibold">Sistema Financeiro Empresarial</h2>
        </div>
      </header>
      {children}
    </div>
  )
}

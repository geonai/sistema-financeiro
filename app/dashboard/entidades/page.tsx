'use client'

import { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { EmpresasList } from '@/components/entidades/empresas-list'
import { CentrosCustoList } from '@/components/entidades/centros-custo-list'
import { CategoriasFinanceirasList } from '@/components/entidades/categorias-list'
import { BreadcrumbWrapper } from '@/components/ui/breadcrumb-wrapper'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { IconBuilding, IconChartPie, IconTags } from '@tabler/icons-react'

export default function EntidadesPage() {
  return (
    <div className="@container/main flex flex-1 flex-col gap-4 p-4 md:p-6 max-w-7xl mx-auto w-full">
      {/* Breadcrumbs */}
      <BreadcrumbWrapper
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Entidades' },
        ]}
      />

      <div>
        <h1 className="text-3xl font-bold">Entidades</h1>
        <p className="text-muted-foreground">
          Gerencie empresas, centros de custo e categorias financeiras
        </p>
      </div>

      <Tabs defaultValue="empresas" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="empresas" className="flex items-center gap-2">
            <IconBuilding className="h-4 w-4" />
            Empresas
          </TabsTrigger>
          <TabsTrigger value="centros-custo" className="flex items-center gap-2">
            <IconChartPie className="h-4 w-4" />
            Centros de Custo
          </TabsTrigger>
          <TabsTrigger value="categorias" className="flex items-center gap-2">
            <IconTags className="h-4 w-4" />
            Categorias
          </TabsTrigger>
        </TabsList>

        <TabsContent value="empresas" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Empresas</CardTitle>
              <CardDescription>
                Gerencie clientes, fornecedores, funcionários e empresas próprias
              </CardDescription>
            </CardHeader>
            <CardContent>
              <EmpresasList />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="centros-custo" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Centros de Custo</CardTitle>
              <CardDescription>
                Organize seus custos por projetos, obras ou departamentos
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CentrosCustoList />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="categorias" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Categorias Financeiras</CardTitle>
              <CardDescription>
                Categorize suas receitas, custos e despesas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CategoriasFinanceirasList />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

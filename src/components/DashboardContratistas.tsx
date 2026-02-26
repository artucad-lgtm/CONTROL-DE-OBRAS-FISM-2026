import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useApp } from '@/contexts/AppContext';
import { formatCurrency, formatPercentage, generarReporteContratistas } from '@/lib/pdf-generator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Wallet, Download } from 'lucide-react';

export function DashboardContratistas() {
  const { getResumenContratistas, recursosAsignados } = useApp();
  const contratistas = getResumenContratistas().sort((a, b) => b.montoTotalContratado - a.montoTotalContratado);

  const top10 = contratistas.slice(0, 10).map(c => ({
    nombre: c.nombre.substring(0, 20),
    monto: c.montoTotalContratado
  }));

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={() => generarReporteContratistas(contratistas, recursosAsignados)}>
          <Download className="w-4 h-4 mr-2" />Descargar PDF
        </Button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-primary">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <Wallet className="w-4 h-4" />
              Recursos Asignados
            </CardTitle>
          </CardHeader>
          <CardContent><p className="text-lg xl:text-xl font-bold text-primary whitespace-nowrap">{formatCurrency(recursosAsignados)}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total Contratistas</CardTitle></CardHeader>
          <CardContent><p className="text-2xl lg:text-3xl font-bold">{contratistas.length}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Monto Total Contratado</CardTitle></CardHeader>
          <CardContent><p className="text-sm sm:text-base md:text-lg xl:text-xl font-bold whitespace-nowrap">{formatCurrency(contratistas.reduce((s, c) => s + c.montoTotalContratado, 0))}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total Pagado</CardTitle></CardHeader>
          <CardContent><p className="text-sm sm:text-base md:text-lg xl:text-xl font-bold text-emerald-600 whitespace-nowrap">{formatCurrency(contratistas.reduce((s, c) => s + c.montoPagado, 0))}</p></CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Top 10 Contratistas por Monto</CardTitle></CardHeader>
          <CardContent className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={top10} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" tickFormatter={(v) => `$${(v/1000000).toFixed(1)}M`} />
                <YAxis type="category" dataKey="nombre" width={100} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Bar dataKey="monto" fill="hsl(215, 70%, 25%)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Listado de Contratistas</CardTitle></CardHeader>
          <CardContent className="max-h-[350px] overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Contratista</TableHead>
                  <TableHead className="text-right">Contratos</TableHead>
                  <TableHead className="text-right">Monto</TableHead>
                  <TableHead className="text-right">%</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {contratistas.map(c => (
                  <TableRow key={c.nombre}>
                    <TableCell className="max-w-[150px] truncate">{c.nombre}</TableCell>
                    <TableCell className="text-right">{c.contratosOtorgados}</TableCell>
                    <TableCell className="text-right">{formatCurrency(c.montoTotalContratado)}</TableCell>
                    <TableCell className="text-right">{formatPercentage(c.porcentajeAvance)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

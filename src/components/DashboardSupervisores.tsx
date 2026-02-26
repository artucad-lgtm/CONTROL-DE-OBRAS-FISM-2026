import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, ChevronDown, ChevronUp, Users, Wallet } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { formatCurrency, formatPercentage, generarReporteSupervisor, generarReporteConsolidadoSupervisores } from '@/lib/pdf-generator';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

const COLORS = ['hsl(215, 70%, 35%)', 'hsl(142, 76%, 36%)', 'hsl(38, 92%, 50%)', 'hsl(0, 84%, 60%)', 'hsl(280, 65%, 60%)'];

export function DashboardSupervisores() {
  const { getResumenSupervisores, getObrasPorSupervisor, recursosAsignados } = useApp();
  const supervisores = getResumenSupervisores();
  const [expandido, setExpandido] = useState<string | null>(null);

  const datosGrafica = supervisores.map(s => ({
    nombre: s.nombre.split(' ').slice(0, 2).join(' '),
    monto: s.montoTotalContratado,
    pagado: s.montoPagado
  }));

  const datosObras = supervisores.map((s, i) => ({
    name: s.nombre.split(' ').slice(0, 2).join(' '),
    value: s.obrasAsignadas,
    fill: COLORS[i % COLORS.length]
  }));

  const getColorAvance = (porcentaje: number) => {
    if (porcentaje >= 90) return 'bg-emerald-500';
    if (porcentaje >= 50) return 'bg-amber-500';
    if (porcentaje > 0) return 'bg-red-500';
    return 'bg-muted';
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={() => generarReporteConsolidadoSupervisores(supervisores, getObrasPorSupervisor)}>
          <Download className="w-4 h-4 mr-2" />PDF Consolidado
        </Button>
      </div>
      {/* Resumen general */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <Card className="border-l-4 border-l-primary">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <Wallet className="w-4 h-4" />
              Recursos Asignados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg xl:text-xl font-bold text-primary whitespace-nowrap">{formatCurrency(recursosAsignados)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <Users className="w-4 h-4" />
              Total Supervisores
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{supervisores.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Total Obras</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{supervisores.reduce((sum, s) => sum + s.obrasAsignadas, 0)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Monto Total</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold whitespace-nowrap">{formatCurrency(supervisores.reduce((sum, s) => sum + s.montoTotalContratado, 0))}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Avance Promedio</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">
              {formatPercentage(supervisores.length > 0 ? supervisores.reduce((sum, s) => sum + s.porcentajeAvance, 0) / supervisores.length : 0)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gráficas comparativas */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Distribución de Obras por Supervisor</CardTitle></CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={datosObras}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={100}
                  dataKey="value"
                >
                  {datosObras.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Comparativo Contratado vs Pagado</CardTitle></CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={datosGrafica}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="nombre" />
                <YAxis tickFormatter={(v) => `$${(v/1000000).toFixed(1)}M`} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Bar dataKey="monto" name="Contratado" fill="hsl(215, 70%, 35%)" />
                <Bar dataKey="pagado" name="Pagado" fill="hsl(142, 76%, 36%)" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Tabla detallada con obras expandibles */}
      <Card>
        <CardHeader>
          <CardTitle>Detalle por Supervisor</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px]"></TableHead>
                <TableHead>Supervisor</TableHead>
                <TableHead className="text-center">Obras</TableHead>
                <TableHead className="text-right">Monto Contratado</TableHead>
                <TableHead className="text-right">Pagado</TableHead>
                <TableHead className="text-right">Saldo</TableHead>
                <TableHead className="text-center">% Avance</TableHead>
                <TableHead className="w-[100px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {supervisores.map(sup => {
                const obras = getObrasPorSupervisor(sup.nombre);
                const isExpandido = expandido === sup.nombre;
                
                return (
                  <>
                    <TableRow key={sup.nombre} className="cursor-pointer hover:bg-muted/50" onClick={() => setExpandido(isExpandido ? null : sup.nombre)}>
                      <TableCell>
                        {isExpandido ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </TableCell>
                      <TableCell className="font-medium">{sup.nombre}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant="secondary">{sup.obrasAsignadas}</Badge>
                      </TableCell>
                      <TableCell className="text-right">{formatCurrency(sup.montoTotalContratado)}</TableCell>
                      <TableCell className="text-right text-emerald-600">{formatCurrency(sup.montoPagado)}</TableCell>
                      <TableCell className="text-right text-amber-600">{formatCurrency(sup.saldo)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                            <div className={`h-full ${getColorAvance(sup.porcentajeAvance)}`} style={{ width: `${Math.min(sup.porcentajeAvance, 100)}%` }} />
                          </div>
                          <span className="text-sm font-medium w-12 text-right">{formatPercentage(sup.porcentajeAvance)}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); generarReporteSupervisor(sup, obras); }}>
                          <Download className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                    
                    {isExpandido && (
                      <TableRow>
                        <TableCell colSpan={8} className="bg-muted/30 p-4">
                          <div className="space-y-2">
                            <h4 className="font-semibold text-sm mb-3">Obras asignadas a {sup.nombre}:</h4>
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>No. Obra</TableHead>
                                  <TableHead>Nombre</TableHead>
                                  <TableHead>Localidad</TableHead>
                                  <TableHead className="text-right">Contratado</TableHead>
                                  <TableHead className="text-right">Pagado</TableHead>
                                  <TableHead className="text-center">% Avance</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {obras.map(obra => (
                                  <TableRow key={obra.id}>
                                    <TableCell className="font-mono text-xs">{obra.numeroObra}</TableCell>
                                    <TableCell className="max-w-[300px] truncate">{obra.nombre}</TableCell>
                                    <TableCell>{obra.localidad}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(obra.montoContratado)}</TableCell>
                                    <TableCell className="text-right text-emerald-600">{formatCurrency(obra.totalPagado)}</TableCell>
                                    <TableCell>
                                      <div className="flex items-center gap-2 justify-center">
                                        <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                                          <div className={`h-full ${getColorAvance(obra.porcentajeFinanciero)}`} style={{ width: `${Math.min(obra.porcentajeFinanciero, 100)}%` }} />
                                        </div>
                                        <span className="text-xs font-medium">{formatPercentage(obra.porcentajeFinanciero)}</span>
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

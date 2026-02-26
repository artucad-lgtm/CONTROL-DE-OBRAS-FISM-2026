import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useApp } from '@/contexts/AppContext';
import { formatCurrency, formatPercentage, generarReporteFinanciero } from '@/lib/pdf-generator';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { DollarSign, TrendingUp, Wallet, Building2, Landmark, Users, Download } from 'lucide-react';

const COLORS = ['#1a365d', '#2563eb', '#3b82f6', '#60a5fa'];

export function DashboardFinanciero() {
  const { getResumenFinanciero, obras, recursosAsignados } = useApp();
  const resumen = getResumenFinanciero();

  // Calcular ejercido (contratado) = sum of modificadoMunicipal + ampliadoMunicipal
  const ejercido = obras.reduce((sum, obra) => 
    sum + (obra.modificadoMunicipal || 0) + (obra.ampliadoMunicipal || 0), 0
  );
  
  // Disponible = Recursos Asignados - Ejercido
  const disponible = recursosAsignados - ejercido;
  
  // Porcentaje de ejecución
  const porcentajeEjecucion = recursosAsignados > 0 ? (ejercido / recursosAsignados) * 100 : 0;

  // Recursos por fuente (estadísticas)
  const recursosFederales = obras.reduce((sum, obra) => sum + (obra.montoFederal || 0), 0);
  const recursosEstatales = obras.reduce((sum, obra) => sum + (obra.montoEstatal || 0), 0);
  const recursosBeneficiarios = obras.reduce((sum, obra) => sum + (obra.montoBeneficiario || 0), 0);

  const datosFuentes = [
    { name: 'Federal', value: resumen.porFuente.federal },
    { name: 'Estatal', value: resumen.porFuente.estatal },
    { name: 'Municipal', value: resumen.porFuente.municipal },
    { name: 'Beneficiarios', value: resumen.porFuente.beneficiario },
  ].filter(d => d.value > 0);

  const datosMensuales = [
    { mes: 'Ene', monto: resumen.porMes.enero },
    { mes: 'Feb', monto: resumen.porMes.febrero },
    { mes: 'Mar', monto: resumen.porMes.marzo },
    { mes: 'Abr', monto: resumen.porMes.abril },
    { mes: 'May', monto: resumen.porMes.mayo },
    { mes: 'Jun', monto: resumen.porMes.junio },
    { mes: 'Jul', monto: resumen.porMes.julio },
    { mes: 'Ago', monto: resumen.porMes.agosto },
    { mes: 'Sep', monto: resumen.porMes.septiembre },
    { mes: 'Oct', monto: resumen.porMes.octubre },
    { mes: 'Nov', monto: resumen.porMes.noviembre },
    { mes: 'Dic', monto: resumen.porMes.diciembre },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={() => generarReporteFinanciero(resumen, obras)}>
          <Download className="w-4 h-4 mr-2" />Descargar PDF
        </Button>
      </div>
      {/* Tarjetas principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="bg-primary text-primary-foreground">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm opacity-80 flex items-center gap-2">
              <Wallet className="h-4 w-4" />
              Presupuesto Total (Recursos Asignados)
            </CardTitle>
          </CardHeader>
          <CardContent><p className="text-sm sm:text-base md:text-lg xl:text-xl font-bold whitespace-nowrap">{formatCurrency(recursosAsignados)}</p></CardContent>
        </Card>
        <Card className="bg-emerald-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm opacity-80 flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Ejercido (Contratado)
            </CardTitle>
          </CardHeader>
          <CardContent><p className="text-sm sm:text-base md:text-lg xl:text-xl font-bold whitespace-nowrap">{formatCurrency(ejercido)}</p></CardContent>
        </Card>
        <Card className={`${disponible < 0 ? 'bg-red-600' : 'bg-amber-500'} text-white`}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm opacity-80 flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Disponible
            </CardTitle>
          </CardHeader>
          <CardContent><p className="text-sm sm:text-base md:text-lg xl:text-xl font-bold whitespace-nowrap">{formatCurrency(disponible)}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">% Ejecución</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm sm:text-base md:text-lg xl:text-xl font-bold whitespace-nowrap">{formatPercentage(porcentajeEjecucion)}</p>
            <div className="mt-2 h-2 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-primary transition-all" style={{ width: `${Math.min(porcentajeEjecucion, 100)}%` }} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recursos por fuente - Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-l-4 border-l-blue-600">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <Landmark className="h-4 w-4 text-blue-600" />
              Recursos Federales
            </CardTitle>
          </CardHeader>
          <CardContent><p className="text-sm sm:text-base md:text-lg font-bold whitespace-nowrap">{formatCurrency(recursosFederales)}</p></CardContent>
        </Card>
        <Card className="border-l-4 border-l-purple-600">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <Building2 className="h-4 w-4 text-purple-600" />
              Recursos Estatales
            </CardTitle>
          </CardHeader>
          <CardContent><p className="text-sm sm:text-base md:text-lg font-bold whitespace-nowrap">{formatCurrency(recursosEstatales)}</p></CardContent>
        </Card>
        <Card className="border-l-4 border-l-green-600">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <Users className="h-4 w-4 text-green-600" />
              Recursos Beneficiarios
            </CardTitle>
          </CardHeader>
          <CardContent><p className="text-sm sm:text-base md:text-lg font-bold whitespace-nowrap">{formatCurrency(recursosBeneficiarios)}</p></CardContent>
        </Card>
      </div>

      {/* Gráficas */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Ejecución Mensual</CardTitle></CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={datosMensuales}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="mes" />
                <YAxis tickFormatter={(v) => `$${(v/1000000).toFixed(1)}M`} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Bar dataKey="monto" fill="hsl(215, 70%, 25%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Por Fuente de Financiamiento</CardTitle></CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={datosFuentes} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}>
                  {datosFuentes.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Estadísticas de obras */}
      <Card>
        <CardHeader><CardTitle>Estadísticas Generales</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-3xl font-bold text-primary">{obras.length}</p>
              <p className="text-sm text-muted-foreground">Total de Obras</p>
            </div>
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-3xl font-bold text-emerald-600">{obras.filter(o => o.estatus === 'Terminada').length}</p>
              <p className="text-sm text-muted-foreground">Terminadas</p>
            </div>
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-3xl font-bold text-amber-600">{obras.filter(o => o.estatus === 'En proceso').length}</p>
              <p className="text-sm text-muted-foreground">En Proceso</p>
            </div>
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-3xl font-bold text-gray-500">{obras.filter(o => o.estatus === 'Sin iniciar').length}</p>
              <p className="text-sm text-muted-foreground">Sin Iniciar</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
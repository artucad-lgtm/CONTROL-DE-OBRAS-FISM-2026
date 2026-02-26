import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Droplets, Zap, Home, School, Car, Wallet, TrendingUp, PiggyBank } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { formatCurrency, formatPercentage, generarReporteTipoObra } from '@/lib/pdf-generator';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import type { TipoObra } from '@/types/obras';

const COLORS = ['#1a365d', '#2563eb', '#3b82f6', '#60a5fa', '#93c5fd', '#059669', '#d97706', '#dc2626', '#7c3aed', '#6b7280'];

const iconMap: Record<string, any> = {
  'Agua Potable': Droplets,
  'Electrificación': Zap,
  'Techados': Home,
  'Escuelas/Aulas': School,
  'Pavimentación Concreto': Car,
  'Pavimentación Asfalto': Car,
};

export function DashboardTiposObra() {
  const { getResumenTiposObra, getObrasPorTipo, recursosAsignados } = useApp();
  const tipos = getResumenTiposObra().sort((a, b) => b.montoTotal - a.montoTotal);

  const datosGrafica = tipos.map(t => ({ name: t.tipo, value: t.montoTotal }));
  const totalInvertido = tipos.reduce((sum, t) => sum + t.montoTotal, 0);
  const disponible = recursosAsignados - totalInvertido;

  return (
    <div className="space-y-6">
      {/* Resumen presupuestal */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
              <TrendingUp className="w-4 h-4" />
              Total Invertido
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg xl:text-xl font-bold whitespace-nowrap">{formatCurrency(totalInvertido)}</p>
          </CardContent>
        </Card>
        <Card className={disponible < 0 ? 'border-l-4 border-l-red-500' : ''}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <PiggyBank className="w-4 h-4" />
              Disponible
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-lg xl:text-xl font-bold whitespace-nowrap ${disponible < 0 ? 'text-red-600' : 'text-emerald-600'}`}>
              {formatCurrency(disponible)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Distribución por Tipo de Obra</CardTitle></CardHeader>
        <CardContent className="h-[350px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={datosGrafica} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={120} label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}>
                {datosGrafica.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tipos.map((tipo, i) => {
          const Icon = iconMap[tipo.tipo] || Home;
          return (
            <Card key={tipo.tipo}>
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-lg" style={{ backgroundColor: COLORS[i % COLORS.length] + '20' }}>
                    <Icon className="w-5 h-5" style={{ color: COLORS[i % COLORS.length] }} />
                  </div>
                  <CardTitle className="text-base">{tipo.tipo}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Obras:</span>
                  <span className="font-medium">{tipo.cantidad}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Monto:</span>
                  <span className="font-medium">{formatCurrency(tipo.montoTotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Pagado:</span>
                  <span className="text-emerald-600">{formatCurrency(tipo.montoPagado)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Avance:</span>
                  <span className="font-bold">{formatPercentage(tipo.porcentajeAvance)}</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div className="h-full" style={{ width: `${Math.min(tipo.porcentajeAvance, 100)}%`, backgroundColor: COLORS[i % COLORS.length] }} />
                </div>
                <Button variant="outline" size="sm" className="w-full mt-2" onClick={() => generarReporteTipoObra(tipo, getObrasPorTipo(tipo.tipo as TipoObra))}>
                  <Download className="w-4 h-4 mr-2" />PDF
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

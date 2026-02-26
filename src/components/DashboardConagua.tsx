import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Droplets, Building2, Percent, TrendingUp, Wallet, AlertCircle, CheckCircle2, XCircle, FileText, Download } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { Button } from '@/components/ui/button';
import { generarReporteConagua } from '@/lib/pdf-generator';

const formatCurrency = (value: number) => 
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(value);

const formatPercent = (value: number) => `${value.toFixed(2)}%`;

const COLORS = ['#2563eb', '#f97316']; // Azul Federal, Naranja Municipal

export function DashboardConagua() {
  const { obrasConagua } = useApp();
  
  // Totales consolidados
  const totales = useMemo(() => {
    return obrasConagua.reduce((acc, obra) => ({
      montoTotal: acc.montoTotal + obra.montoTotal,
      montoFederal: acc.montoFederal + obra.montoFederal,
      montoMunicipal: acc.montoMunicipal + obra.montoMunicipal,
      totalPagado: acc.totalPagado + obra.totalPagado,
      pagadoFederal: acc.pagadoFederal + obra.pagadoFederal,
      pagadoMunicipal: acc.pagadoMunicipal + obra.pagadoMunicipal,
      porPagar: acc.porPagar + obra.porPagar,
      porPagarFederal: acc.porPagarFederal + obra.porPagarFederal,
      porPagarMunicipal: acc.porPagarMunicipal + obra.porPagarMunicipal,
    }), {
      montoTotal: 0, montoFederal: 0, montoMunicipal: 0,
      totalPagado: 0, pagadoFederal: 0, pagadoMunicipal: 0,
      porPagar: 0, porPagarFederal: 0, porPagarMunicipal: 0,
    });
  }, [obrasConagua]);
  
  const porcentajeAvanceGeneral = totales.montoTotal > 0 
    ? (totales.totalPagado / totales.montoTotal) * 100 
    : 0;
  
  const chartData = [
    { name: 'Federal (CONAGUA)', value: totales.montoFederal },
    { name: 'Municipal', value: totales.montoMunicipal },
  ];

  if (obrasConagua.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
        <Droplets className="w-16 h-16 mb-4 opacity-50" />
        <p className="text-lg">No hay datos de obras CONAGUA cargados</p>
        <p className="text-sm">Selecciona la hoja CONAGUA al cargar el Excel</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header con información general */}
      <div className="flex items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-full bg-primary/10">
            <Droplets className="w-8 h-8 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Obras CONAGUA</h1>
            <p className="text-muted-foreground">
              {obrasConagua.length} {obrasConagua.length === 1 ? 'obra' : 'obras'} con mezcla de recursos Federal/Municipal
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => generarReporteConagua(obrasConagua)}>
          <Download className="w-4 h-4 mr-2" />Descargar PDF
        </Button>
      </div>
      
      {/* Tarjetas de resumen */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Monto Total</CardTitle>
            <Wallet className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-sm sm:text-base md:text-lg xl:text-xl font-bold whitespace-nowrap">{formatCurrency(totales.montoTotal)}</div>
            <Progress value={porcentajeAvanceGeneral} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-1">
              {formatPercent(porcentajeAvanceGeneral)} avance
            </p>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-blue-500 bg-blue-50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Aportación Federal</CardTitle>
            <Building2 className="w-4 h-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-sm sm:text-base md:text-lg xl:text-xl font-bold text-blue-700 whitespace-nowrap">{formatCurrency(totales.montoFederal)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {totales.montoTotal > 0 ? formatPercent((totales.montoFederal / totales.montoTotal) * 100) : '0%'} del total
            </p>
            <div className="mt-2 text-sm">
              <span className="text-green-600">Pagado: {formatCurrency(totales.pagadoFederal)}</span>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-orange-500 bg-orange-50">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Aportación Municipal</CardTitle>
            <Building2 className="w-4 h-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-sm sm:text-base md:text-lg xl:text-xl font-bold text-orange-700 whitespace-nowrap">{formatCurrency(totales.montoMunicipal)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {totales.montoTotal > 0 ? formatPercent((totales.montoMunicipal / totales.montoTotal) * 100) : '0%'} del total
            </p>
            <div className="mt-2 text-sm">
              <span className="text-green-600">Pagado: {formatCurrency(totales.pagadoMunicipal)}</span>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Por Pagar</CardTitle>
            <TrendingUp className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-sm sm:text-base md:text-lg xl:text-xl font-bold text-orange-600 whitespace-nowrap">{formatCurrency(totales.porPagar)}</div>
            <div className="mt-2 space-y-1 text-xs">
              <div className="flex justify-between">
                <span>Federal:</span>
                <span>{formatCurrency(totales.porPagarFederal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Municipal:</span>
                <span>{formatCurrency(totales.porPagarMunicipal)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Gráfica de distribución */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Percent className="w-5 h-5" />
            Distribución de Aportaciones
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                  labelLine={false}
                >
                  {chartData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => formatCurrency(value)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
      
      {/* Lista de obras con nuevo diseño */}
      {obrasConagua.map((obra) => {
        // ============ FILTRO DE SEGURIDAD: Solo estimaciones 1-5 ============
        const estimacionesFiltradas = obra.estimaciones
          .filter(e => e.numero >= 1 && e.numero <= 5)
          .sort((a, b) => a.numero - b.numero);
        
        // Calcular sumas de estimaciones (usando las filtradas)
        // Importe Estimación (bruto con IVA)
        const sumaImporteEstimacion = estimacionesFiltradas.reduce((s, e) => s + (e.importeEstimacion || 0), 0);
        const sumaImporteEstimacionFed = estimacionesFiltradas.reduce((s, e) => s + (e.importeEstimacionFederal || 0), 0);
        const sumaImporteEstimacionMun = estimacionesFiltradas.reduce((s, e) => s + (e.importeEstimacionMunicipal || 0), 0);
        
        // Importe Factura
        const sumaImporteFactura = estimacionesFiltradas.reduce((s, e) => s + (e.importeFactura || 0), 0);
        const sumaImporteFacturaFed = estimacionesFiltradas.reduce((s, e) => s + (e.importeFacturaFederal || 0), 0);
        const sumaImporteFacturaMun = estimacionesFiltradas.reduce((s, e) => s + (e.importeFacturaMunicipal || 0), 0);
        
        // Sumas de deducciones
        const sumaCinco = estimacionesFiltradas.reduce((s, e) => s + (e.cincoPorMillar || 0), 0);
        const sumaCincoFed = estimacionesFiltradas.reduce((s, e) => s + (e.cincoPorMillarFederal || 0), 0);
        const sumaCincoMun = estimacionesFiltradas.reduce((s, e) => s + (e.cincoPorMillarMunicipal || 0), 0);
        const sumaDos = estimacionesFiltradas.reduce((s, e) => s + (e.dosPorMillar || 0), 0);
        const sumaDosFed = estimacionesFiltradas.reduce((s, e) => s + (e.dosPorMillarFederal || 0), 0);
        const sumaDosMun = estimacionesFiltradas.reduce((s, e) => s + (e.dosPorMillarMunicipal || 0), 0);
        
        // Amortización de Anticipo
        const sumaAmortizacion = estimacionesFiltradas.reduce((s, e) => s + (e.amortizacionAnticipo || 0), 0);
        const sumaAmortizacionFed = estimacionesFiltradas.reduce((s, e) => s + (e.amortizacionAnticipoFederal || 0), 0);
        const sumaAmortizacionMun = estimacionesFiltradas.reduce((s, e) => s + (e.amortizacionAnticipoMunicipal || 0), 0);
        
        // Total a Pagar
        const sumaTotalAPagar = estimacionesFiltradas.reduce((s, e) => s + e.totalAPagar, 0);
        const sumaTotalAPagarFed = estimacionesFiltradas.reduce((s, e) => s + e.totalAPagarFederal, 0);
        const sumaTotalAPagarMun = estimacionesFiltradas.reduce((s, e) => s + e.totalAPagarMunicipal, 0);
        
        // Comparativa con contratado
        // Ejercido = Anticipo + Pago Contratista + 5‰ + 2‰ (no usar ImporteFactura que ya incluye 5‰ y 2‰)
        const anticipoFed = obra.tieneAnticipo ? obra.anticipoFederal : 0;
        const anticipoMun = obra.tieneAnticipo ? obra.anticipoMunicipal : 0;
        const anticipoTotal = obra.tieneAnticipo ? obra.montoAnticipo : 0;
        
        const ejercidoFed = anticipoFed + sumaTotalAPagarFed + sumaCincoFed + sumaDosFed;
        const ejercidoMun = anticipoMun + sumaTotalAPagarMun + sumaCincoMun + sumaDosMun;
        const ejercidoTotal = anticipoTotal + sumaTotalAPagar + sumaCinco + sumaDos;
        
        const diferenciaFed = obra.montoFederal - ejercidoFed;
        const diferenciaMun = obra.montoMunicipal - ejercidoMun;
        const diferenciaTotal = obra.montoTotal - ejercidoTotal;
        
        // Determinar estado de la obra
        const tolerancia = 100; // $100 de tolerancia
        let estadoObra: 'cerrada' | 'pendiente' | 'excede';
        if (Math.abs(diferenciaTotal) < tolerancia) {
          estadoObra = 'cerrada';
        } else if (diferenciaTotal > 0) {
          estadoObra = 'pendiente';
        } else {
          estadoObra = 'excede';
        }
        
        return (
          <Card key={obra.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <CardTitle className="text-lg break-words">{obra.nombre}</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1 break-words">
                    {obra.localidad} • {obra.contratista}
                  </p>
                </div>
                <Badge className="flex-shrink-0" variant={obra.estatus === 'Terminada' ? 'default' : obra.estatus === 'En proceso' ? 'secondary' : 'outline'}>
                  {obra.estatus}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Mezcla de recursos */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="p-3 rounded-lg bg-muted/50 text-center">
                  <p className="text-xs text-muted-foreground">Monto Total Contratado</p>
                  <p className="text-lg font-bold">{formatCurrency(obra.montoTotal)}</p>
                </div>
                <div className="p-3 rounded-lg bg-blue-100 text-center">
                  <p className="text-xs text-muted-foreground">Federal ({formatPercent(obra.porcentajeFederal)})</p>
                  <p className="text-lg font-bold text-blue-700">{formatCurrency(obra.montoFederal)}</p>
                </div>
                <div className="p-3 rounded-lg bg-orange-100 text-center">
                  <p className="text-xs text-muted-foreground">Municipal ({formatPercent(obra.porcentajeMunicipal)})</p>
                  <p className="text-lg font-bold text-orange-700">{formatCurrency(obra.montoMunicipal)}</p>
                </div>
              </div>
              
              {/* Anticipo (si existe) - Con número de factura */}
              {obra.tieneAnticipo && (
                <div className="p-4 rounded-lg bg-green-50 border border-green-200">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium flex items-center gap-2">
                      <Wallet className="w-4 h-4" />
                      Anticipo
                    </h4>
                    {obra.numeroFacturaAnticipo && (
                      <Badge variant="outline" className="flex items-center gap-1">
                        <FileText className="w-3 h-3" />
                        Factura: {obra.numeroFacturaAnticipo}
                      </Badge>
                    )}
                  </div>
                  <div className="rounded-lg border bg-background overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/30">
                          <TableHead></TableHead>
                          <TableHead className="text-right">Total</TableHead>
                          <TableHead className="text-right text-blue-600">Federal ({formatPercent(obra.porcentajeFederal)})</TableHead>
                          <TableHead className="text-right text-orange-600">Municipal ({formatPercent(obra.porcentajeMunicipal)})</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow>
                          <TableCell className="font-medium">Monto</TableCell>
                          <TableCell className="text-right font-bold">{formatCurrency(obra.montoAnticipo)}</TableCell>
                          <TableCell className="text-right text-blue-600 font-medium">{formatCurrency(obra.anticipoFederal)}</TableCell>
                          <TableCell className="text-right text-orange-600 font-medium">{formatCurrency(obra.anticipoMunicipal)}</TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
              
              {/* Tabla de estimaciones con desglose completo */}
              {estimacionesFiltradas.length > 0 && (
                <div className="overflow-hidden">
                  <h4 className="font-medium mb-3 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Desglose de Estimaciones ({estimacionesFiltradas.length})
                  </h4>
                  
                  {/* Primera tabla: Importe Estimación, 5‰, 2‰, Amortización */}
                  <div className="rounded-lg border overflow-x-auto mb-4">
                    <Table className="min-w-[1400px]">
                      <TableHeader>
                        <TableRow className="bg-muted/50">
                          <TableHead rowSpan={2} className="w-12 border-r text-center"># Est.</TableHead>
                          <TableHead rowSpan={2} className="w-28 border-r text-center">No. Factura</TableHead>
                          <TableHead colSpan={3} className="text-center border-r bg-slate-100">Importe Estimación</TableHead>
                          <TableHead colSpan={2} className="text-center border-r bg-amber-50">5 al Millar (CMIC)</TableHead>
                          <TableHead colSpan={2} className="text-center border-r bg-amber-50">2 al Millar (Contr.)</TableHead>
                          <TableHead colSpan={3} className="text-center bg-purple-50">Amortización Anticipo</TableHead>
                        </TableRow>
                        <TableRow className="bg-muted/30">
                          {/* Importe Estimación */}
                          <TableHead className="text-center">Total</TableHead>
                          <TableHead className="text-center text-blue-600">Federal</TableHead>
                          <TableHead className="text-center text-orange-600 border-r">Municipal</TableHead>
                          {/* 5 al Millar */}
                          <TableHead className="text-center text-blue-600">Federal</TableHead>
                          <TableHead className="text-center text-orange-600 border-r">Municipal</TableHead>
                          {/* 2 al Millar */}
                          <TableHead className="text-center text-blue-600">Federal</TableHead>
                          <TableHead className="text-center text-orange-600 border-r">Municipal</TableHead>
                          {/* Amortización */}
                          <TableHead className="text-center">Total</TableHead>
                          <TableHead className="text-center text-blue-600">Federal</TableHead>
                          <TableHead className="text-center text-orange-600">Municipal</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {estimacionesFiltradas.map((est) => (
                          <TableRow key={est.numero}>
                            <TableCell className="font-bold text-center border-r">{est.numero}</TableCell>
                            <TableCell className="text-center border-r font-mono text-sm">
                              {est.numeroFactura || <span className="text-muted-foreground">-</span>}
                            </TableCell>
                            {/* Importe Estimación */}
                            <TableCell className="text-right font-medium">{formatCurrency(est.importeEstimacion || 0)}</TableCell>
                            <TableCell className="text-right text-blue-600">{formatCurrency(est.importeEstimacionFederal || 0)}</TableCell>
                            <TableCell className="text-right text-orange-600 border-r">{formatCurrency(est.importeEstimacionMunicipal || 0)}</TableCell>
                            {/* 5 al Millar */}
                            <TableCell className="text-right text-blue-600">{formatCurrency(est.cincoPorMillarFederal || 0)}</TableCell>
                            <TableCell className="text-right text-orange-600 border-r">{formatCurrency(est.cincoPorMillarMunicipal || 0)}</TableCell>
                            {/* 2 al Millar */}
                            <TableCell className="text-right text-blue-600">{formatCurrency(est.dosPorMillarFederal || 0)}</TableCell>
                            <TableCell className="text-right text-orange-600 border-r">{formatCurrency(est.dosPorMillarMunicipal || 0)}</TableCell>
                            {/* Amortización */}
                            <TableCell className="text-right">{formatCurrency(est.amortizacionAnticipo || 0)}</TableCell>
                            <TableCell className="text-right text-blue-600">{formatCurrency(est.amortizacionAnticipoFederal || 0)}</TableCell>
                            <TableCell className="text-right text-orange-600">{formatCurrency(est.amortizacionAnticipoMunicipal || 0)}</TableCell>
                          </TableRow>
                        ))}
                        {/* Fila de suma total */}
                        <TableRow className="bg-muted/50 font-bold border-t-2">
                          <TableCell className="text-center border-r">Σ</TableCell>
                          <TableCell className="border-r"></TableCell>
                          {/* Suma Importe Estimación */}
                          <TableCell className="text-right">{formatCurrency(sumaImporteEstimacion)}</TableCell>
                          <TableCell className="text-right text-blue-600">{formatCurrency(sumaImporteEstimacionFed)}</TableCell>
                          <TableCell className="text-right text-orange-600 border-r">{formatCurrency(sumaImporteEstimacionMun)}</TableCell>
                          {/* Suma 5‰ */}
                          <TableCell className="text-right text-blue-600">{formatCurrency(sumaCincoFed)}</TableCell>
                          <TableCell className="text-right text-orange-600 border-r">{formatCurrency(sumaCincoMun)}</TableCell>
                          {/* Suma 2‰ */}
                          <TableCell className="text-right text-blue-600">{formatCurrency(sumaDosFed)}</TableCell>
                          <TableCell className="text-right text-orange-600 border-r">{formatCurrency(sumaDosMun)}</TableCell>
                          {/* Suma Amortización */}
                          <TableCell className="text-right">{formatCurrency(sumaAmortizacion)}</TableCell>
                          <TableCell className="text-right text-blue-600">{formatCurrency(sumaAmortizacionFed)}</TableCell>
                          <TableCell className="text-right text-orange-600">{formatCurrency(sumaAmortizacionMun)}</TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                  
                  {/* Segunda tabla: Importe Factura y Total a Pagar */}
                  <div className="rounded-lg border overflow-x-auto">
                    <Table className="min-w-[900px]">
                      <TableHeader>
                        <TableRow className="bg-muted/50">
                          <TableHead rowSpan={2} className="w-12 border-r text-center"># Est.</TableHead>
                          <TableHead rowSpan={2} className="w-28 border-r text-center">No. Factura</TableHead>
                          <TableHead colSpan={3} className="text-center border-r bg-cyan-50">Importe Factura</TableHead>
                          <TableHead colSpan={3} className="text-center bg-green-50">Total a Pagar Contratista</TableHead>
                        </TableRow>
                        <TableRow className="bg-muted/30">
                          {/* Importe Factura */}
                          <TableHead className="text-center">Total</TableHead>
                          <TableHead className="text-center text-blue-600">Federal</TableHead>
                          <TableHead className="text-center text-orange-600 border-r">Municipal</TableHead>
                          {/* Total a Pagar */}
                          <TableHead className="text-center">Total</TableHead>
                          <TableHead className="text-center text-blue-600">Federal</TableHead>
                          <TableHead className="text-center text-orange-600">Municipal</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {estimacionesFiltradas.map((est) => (
                          <TableRow key={est.numero}>
                            <TableCell className="font-bold text-center border-r">{est.numero}</TableCell>
                            <TableCell className="text-center border-r font-mono text-sm">
                              {est.numeroFactura || <span className="text-muted-foreground">-</span>}
                            </TableCell>
                            {/* Importe Factura */}
                            <TableCell className="text-right">{formatCurrency(est.importeFactura || 0)}</TableCell>
                            <TableCell className="text-right text-blue-600">{formatCurrency(est.importeFacturaFederal || 0)}</TableCell>
                            <TableCell className="text-right text-orange-600 border-r">{formatCurrency(est.importeFacturaMunicipal || 0)}</TableCell>
                            {/* Total a Pagar */}
                            <TableCell className="text-right font-bold">{formatCurrency(est.totalAPagar)}</TableCell>
                            <TableCell className="text-right text-blue-600 font-medium">{formatCurrency(est.totalAPagarFederal)}</TableCell>
                            <TableCell className="text-right text-orange-600 font-medium">{formatCurrency(est.totalAPagarMunicipal)}</TableCell>
                          </TableRow>
                        ))}
                        {/* Fila de suma total */}
                        <TableRow className="bg-muted/50 font-bold border-t-2">
                          <TableCell className="text-center border-r">Σ</TableCell>
                          <TableCell className="border-r"></TableCell>
                          {/* Suma Importe Factura */}
                          <TableCell className="text-right">{formatCurrency(sumaImporteFactura)}</TableCell>
                          <TableCell className="text-right text-blue-600">{formatCurrency(sumaImporteFacturaFed)}</TableCell>
                          <TableCell className="text-right text-orange-600 border-r">{formatCurrency(sumaImporteFacturaMun)}</TableCell>
                          {/* Suma Total a Pagar */}
                          <TableCell className="text-right">{formatCurrency(sumaTotalAPagar)}</TableCell>
                          <TableCell className="text-right text-blue-600">{formatCurrency(sumaTotalAPagarFed)}</TableCell>
                          <TableCell className="text-right text-orange-600">{formatCurrency(sumaTotalAPagarMun)}</TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                  
                  <p className="text-xs text-muted-foreground mt-2">
                    <strong>Fórmulas:</strong> 5‰ y 2‰ = (Importe Estimación ÷ 1.16) × 0.005 o 0.002 | Importe Factura = Importe Estimación - Amortización | Total a Pagar = Importe Factura - 5‰ - 2‰
                  </p>
                </div>
              )}
              
              {/* Estado de la Obra - Comparativa con contratado */}
              <div className={`p-4 rounded-lg border ${
                estadoObra === 'cerrada' ? 'bg-green-50 border-green-200' : 
                estadoObra === 'pendiente' ? 'bg-amber-50 border-amber-200' : 
                'bg-red-50 border-red-200'
              }`}>
                <h4 className="font-medium mb-4 flex items-center gap-2">
                  {estadoObra === 'cerrada' && <CheckCircle2 className="w-5 h-5 text-green-600" />}
                  {estadoObra === 'pendiente' && <AlertCircle className="w-5 h-5 text-amber-600" />}
                  {estadoObra === 'excede' && <XCircle className="w-5 h-5 text-red-600" />}
                  Estado de la Obra
                </h4>
                
                <div className="rounded-lg border bg-background overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead></TableHead>
                        <TableHead className="text-right">Contratado</TableHead>
                        <TableHead className="text-right">Ejercido (Ant. + Pago Contratista + 5‰ + 2‰)</TableHead>
                        <TableHead className="text-right">Diferencia</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow>
                        <TableCell className="font-medium text-blue-600">Federal</TableCell>
                        <TableCell className="text-right">{formatCurrency(obra.montoFederal)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(ejercidoFed)}</TableCell>
                        <TableCell className={`text-right font-medium ${diferenciaFed > 0 ? 'text-amber-600' : diferenciaFed < 0 ? 'text-red-600' : 'text-green-600'}`}>
                          {diferenciaFed > 0 ? '-' : diferenciaFed < 0 ? '+' : ''}{formatCurrency(Math.abs(diferenciaFed))}
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="font-medium text-orange-600">Municipal</TableCell>
                        <TableCell className="text-right">{formatCurrency(obra.montoMunicipal)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(ejercidoMun)}</TableCell>
                        <TableCell className={`text-right font-medium ${diferenciaMun > 0 ? 'text-amber-600' : diferenciaMun < 0 ? 'text-red-600' : 'text-green-600'}`}>
                          {diferenciaMun > 0 ? '-' : diferenciaMun < 0 ? '+' : ''}{formatCurrency(Math.abs(diferenciaMun))}
                        </TableCell>
                      </TableRow>
                      <TableRow className="bg-muted/30 font-bold">
                        <TableCell>Total</TableCell>
                        <TableCell className="text-right">{formatCurrency(obra.montoTotal)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(ejercidoTotal)}</TableCell>
                        <TableCell className={`text-right ${diferenciaTotal > 0 ? 'text-amber-600' : diferenciaTotal < 0 ? 'text-red-600' : 'text-green-600'}`}>
                          {diferenciaTotal > 0 ? '-' : diferenciaTotal < 0 ? '+' : ''}{formatCurrency(Math.abs(diferenciaTotal))}
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
                
                {/* Mensaje de estado */}
                <div className={`mt-4 p-3 rounded-lg flex items-center gap-2 ${
                  estadoObra === 'cerrada' ? 'bg-green-100 text-green-700' : 
                  estadoObra === 'pendiente' ? 'bg-amber-100 text-amber-700' : 
                  'bg-red-100 text-red-700'
                }`}>
                  {estadoObra === 'cerrada' && (
                    <>
                      <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                      <span className="font-medium">Obra cerrada - Estimaciones completas</span>
                    </>
                  )}
                  {estadoObra === 'pendiente' && (
                    <>
                      <AlertCircle className="w-5 h-5 flex-shrink-0" />
                      <span className="font-medium">Faltan estimaciones por {formatCurrency(diferenciaTotal)}</span>
                    </>
                  )}
                  {estadoObra === 'excede' && (
                    <>
                      <XCircle className="w-5 h-5 flex-shrink-0" />
                      <span className="font-medium">Excede el contrato por {formatCurrency(Math.abs(diferenciaTotal))} - Verificar</span>
                    </>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

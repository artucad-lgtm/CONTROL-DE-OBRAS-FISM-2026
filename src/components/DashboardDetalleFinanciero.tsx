import { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { AlertCircle, DollarSign, FileText, Search, TrendingUp, Building2, Printer } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { generarReporteObra, generarReporteDetalleFinancieroGeneral } from '@/lib/pdf-generator';

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(value);
};

export function DashboardDetalleFinanciero() {
  const { obras, recursosAsignados } = useApp();
  const [searchTerm, setSearchTerm] = useState('');

  const obrasFiltradas = obras.filter(obra =>
    obra.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    obra.contratista.toLowerCase().includes(searchTerm.toLowerCase()) ||
    obra.numeroObra.includes(searchTerm)
  );

  // Totales generales según plan corregido:
  // Ejercido = Σ(MODIFICADO MUNICIPAL + AMPLIADO MUNICIPAL)
  const ejercido = obras.reduce((sum, o) => sum + (o.modificadoMunicipal || 0) + (o.ampliadoMunicipal || 0), 0);
  
  // Disponible = Recursos Asignados - Ejercido
  const disponible = recursosAsignados - ejercido;
  
  // Total Ejercido (Bruto) = Σ(Anticipo + Importe de estimaciones con IVA)
  const totalEjercido = obras.reduce((sum, o) => {
    const anticipo = o.tieneAnticipo ? o.montoAnticipo : 0;
    return sum + anticipo + o.estimaciones.reduce((s, e) => s + e.importe, 0);
  }, 0);
  
  const totalCincoMillar = obras.reduce((sum, o) => sum + (o.cincoPorMillarTotal || o.estimaciones.reduce((s, e) => s + e.cincoPorMillar, 0)), 0);
  const totalDosMillar = obras.reduce((sum, o) => sum + (o.dosPorMillarTotal || o.estimaciones.reduce((s, e) => s + e.dosPorMillar, 0)), 0);

  // Calcular transferido a contratistas (Importe - 5‰ - 2‰, sin amortización)
  const totalTransferidoContratistas = obras.reduce((sum, o) => 
    sum + o.estimaciones.reduce((s, e) => s + e.aPagarContratista, 0), 0
  );

  return (
    <div className="space-y-6">
      {/* Resumen de Recursos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-primary">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <DollarSign className="w-4 h-4" />
              Recursos Asignados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm sm:text-base md:text-lg xl:text-xl font-bold whitespace-nowrap">{formatCurrency(recursosAsignados)}</p>
            <p className="text-xs text-muted-foreground">Celda M3 - RECURSOS 2026</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-blue-500">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Ejercido (Contratado)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm sm:text-base md:text-lg xl:text-xl font-bold whitespace-nowrap">{formatCurrency(ejercido)}</p>
            <p className="text-xs text-muted-foreground">Σ(Modificado + Ampliado)</p>
          </CardContent>
        </Card>

        <Card className={`border-l-4 ${disponible >= 0 ? 'border-l-emerald-500' : 'border-l-destructive'}`}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              {disponible < 0 && <AlertCircle className="w-4 h-4 text-destructive" />}
              Disponible
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-sm sm:text-base md:text-lg xl:text-xl font-bold whitespace-nowrap ${disponible < 0 ? 'text-destructive' : ''}`}>
              {formatCurrency(disponible)}
            </p>
            <p className="text-xs text-muted-foreground">Asignados - Ejercido</p>
            {disponible < 0 && (
              <p className="text-xs text-destructive">¡Excede recursos asignados!</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Total Ejercido (Bruto)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm sm:text-base md:text-lg xl:text-xl font-bold whitespace-nowrap">{formatCurrency(totalEjercido)}</p>
            <p className="text-xs text-muted-foreground">Σ Importe estimaciones (incluye 5‰ y 2‰)</p>
          </CardContent>
        </Card>
      </div>

      {/* Resumen de Deducciones */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">5 al Millar (CMIC)</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm sm:text-base md:text-lg font-bold text-orange-600 whitespace-nowrap">{formatCurrency(totalCincoMillar)}</p>
            <p className="text-xs text-muted-foreground">Cámara Mexicana de la Industria de la Construcción</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">2 al Millar (Contraloría)</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm sm:text-base md:text-lg font-bold text-purple-600 whitespace-nowrap">{formatCurrency(totalDosMillar)}</p>
            <p className="text-xs text-muted-foreground">Contraloría Interna del Municipio</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              Transferido a Contratistas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm sm:text-base md:text-lg font-bold text-blue-600 whitespace-nowrap">{formatCurrency(totalTransferidoContratistas)}</p>
            <p className="text-xs text-muted-foreground">Total a Pagar de estimaciones</p>
          </CardContent>
        </Card>
      </div>

      {/* Buscador + PDF */}
      <div className="flex items-center gap-4">
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Buscar obra por nombre, contratista o número..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button variant="outline" size="sm" onClick={() => generarReporteDetalleFinancieroGeneral(obras, recursosAsignados)}>
          <Printer className="w-4 h-4 mr-2" />PDF General
        </Button>
      </div>

      {/* Detalle por Obra */}
      <Card>
        <CardHeader>
          <CardTitle>Detalle Financiero por Obra</CardTitle>
        </CardHeader>
        <CardContent>
          <Accordion type="single" collapsible className="space-y-2">
            {obrasFiltradas.map((obra) => {
              // A Pagar Contratista = Σ(Importe - 5‰ - 2‰) sin amortización
              const transferidoContratista = obra.estimaciones.reduce((s, e) => s + e.aPagarContratista, 0);
              const montoAnticipo = obra.tieneAnticipo ? obra.montoAnticipo : 0;

              // Fallback: usar estimaciones si los totales almacenados son 0
              const cincoPorMillarObra = obra.cincoPorMillarTotal || obra.estimaciones.reduce((s, e) => s + e.cincoPorMillar, 0);
              const dosPorMillarObra = obra.dosPorMillarTotal || obra.estimaciones.reduce((s, e) => s + e.dosPorMillar, 0);
              const amortizacionObra = obra.amortizacionTotal || obra.estimaciones.reduce((s, e) => s + e.amortizacion, 0);

              // Híbrido: Si hay pagosRecursos (Sección 16), totalPagado YA incluye anticipo
              // Si no, calcular: Anticipo + Pago Contratista + 5‰ + 2‰ (no usar importeFactura que ya incluye 5‰ y 2‰)
              const hasRealPayments = obra.pagosRecursos && obra.pagosRecursos.length > 0;
              const totalEjercidoObra = hasRealPayments 
                ? obra.totalPagado 
                : (montoAnticipo + obra.estimaciones.reduce((s, e) => s + e.aPagarContratista, 0) + cincoPorMillarObra + dosPorMillarObra);
              const pendienteTransferir = obra.montoContratado - totalEjercidoObra;


              return (
                <AccordionItem key={obra.id} value={obra.id} className="border rounded-lg px-4">
                  <AccordionTrigger className="hover:no-underline py-3">
                    <div className="flex flex-col md:flex-row md:items-center gap-2 text-left w-full pr-4">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm break-words">{obra.numeroObra} - {obra.nombre}</p>
                        <p className="text-xs text-muted-foreground break-words">{obra.contratista}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-sm font-medium">{formatCurrency(obra.totalPagado)}</p>
                          <p className="text-xs text-muted-foreground">Ejercido</p>
                        </div>
                        <Badge variant={obra.porcentajeFinanciero >= 100 ? 'default' : obra.porcentajeFinanciero > 50 ? 'secondary' : 'outline'}>
                          {obra.porcentajeFinanciero.toFixed(1)}%
                        </Badge>
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pt-2 pb-4">
                    <div className="space-y-4">
                      {/* Botón de impresión */}
                      <div className="flex justify-end">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => generarReporteObra(obra)}
                        >
                          <Printer className="w-4 h-4 mr-2" />
                          Imprimir PDF
                        </Button>
                      </div>
                      {/* Resumen de la obra */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3 bg-muted/50 rounded-lg">
                        <div>
                          <p className="text-xs text-muted-foreground">Monto Contratado</p>
                          <p className="font-medium">{formatCurrency(obra.montoContratado)}</p>
                        </div>
                        {obra.tieneAnticipo && (
                          <div>
                            <p className="text-xs text-muted-foreground">Anticipo</p>
                            <p className="font-medium text-cyan-600">{formatCurrency(montoAnticipo)}</p>
                          </div>
                        )}
                        <div>
                          <p className="text-xs text-muted-foreground">Total Ejercido</p>
                          <p className="font-medium text-green-600">{formatCurrency(totalEjercidoObra)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Transferido a Contratista</p>
                          <p className="font-medium text-blue-600">{formatCurrency(transferidoContratista)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Pendiente por Ejercer</p>
                          <p className="font-medium text-amber-600">{formatCurrency(pendienteTransferir)}</p>
                        </div>
                      </div>

                      {/* Deducciones totales de la obra */}
                      <div className="grid grid-cols-3 gap-3 p-3 bg-muted/30 rounded-lg">
                        <div>
                          <p className="text-xs text-muted-foreground">5 al Millar (CMIC)</p>
                          <p className="font-medium text-orange-600">{formatCurrency(cincoPorMillarObra)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">2 al Millar (Contraloría)</p>
                          <p className="font-medium text-purple-600">{formatCurrency(dosPorMillarObra)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Amortización Anticipo</p>
                          <p className="font-medium">{formatCurrency(amortizacionObra)}</p>
                        </div>
                      </div>

                      {/* Tabla de Estimaciones */}
                      {obra.estimaciones.length > 0 ? (
                        <div>
                          <h4 className="font-medium text-sm mb-2">Estimaciones</h4>
                          <div className="overflow-x-auto">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead className="w-16">No.</TableHead>
                                  <TableHead>Período</TableHead>
                                  <TableHead className="text-right">Importe c/IVA</TableHead>
                                  <TableHead className="text-right">5‰ CMIC</TableHead>
                                  <TableHead className="text-right">2‰ Contraloría</TableHead>
                                  <TableHead className="text-right">Amortización</TableHead>
                                  <TableHead className="text-right">Total Deducciones</TableHead>
                                  <TableHead className="text-right">A Pagar Contratista</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {obra.estimaciones.map((est) => (
                                  <TableRow key={est.numero}>
                                    <TableCell className="font-medium">{est.numero}</TableCell>
                                    <TableCell className="text-xs">
                                      {est.fechaInicio || 'N/A'} - {est.fechaTermino || 'N/A'}
                                    </TableCell>
                                    <TableCell className="text-right">{formatCurrency(est.importe)}</TableCell>
                                    <TableCell className="text-right text-orange-600">
                                      {formatCurrency(est.cincoPorMillar)}
                                    </TableCell>
                                    <TableCell className="text-right text-purple-600">
                                      {formatCurrency(est.dosPorMillar)}
                                    </TableCell>
                                    <TableCell className="text-right">{formatCurrency(est.amortizacion)}</TableCell>
                                    <TableCell className="text-right text-muted-foreground">
                                      {formatCurrency(est.totalDeducciones)}
                                    </TableCell>
                                    <TableCell className="text-right font-medium text-blue-600">
                                      {formatCurrency(est.aPagarContratista)}
                                    </TableCell>
                                  </TableRow>
                                ))}
                                {/* Fila de totales */}
                                <TableRow className="bg-muted/50 font-medium">
                                  <TableCell colSpan={2}>TOTALES</TableCell>
                                  <TableCell className="text-right">
                                    {formatCurrency(obra.estimaciones.reduce((s, e) => s + e.importe, 0))}
                                  </TableCell>
                                  <TableCell className="text-right text-orange-600">
                                    {formatCurrency(cincoPorMillarObra)}
                                  </TableCell>
                                  <TableCell className="text-right text-purple-600">
                                    {formatCurrency(dosPorMillarObra)}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {formatCurrency(amortizacionObra)}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {formatCurrency(obra.estimaciones.reduce((s, e) => s + e.totalDeducciones, 0))}
                                  </TableCell>
                                  <TableCell className="text-right text-blue-600">
                                    {formatCurrency(transferidoContratista)}
                                  </TableCell>
                                </TableRow>
                              </TableBody>
                            </Table>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground italic">Sin estimaciones registradas</p>
                      )}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>

          {obrasFiltradas.length === 0 && (
            <p className="text-center text-muted-foreground py-8">No se encontraron obras</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

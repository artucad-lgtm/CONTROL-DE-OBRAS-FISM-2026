import { useState, useMemo } from 'react';
import { Search, Filter, Download, Eye, Wallet, FileText, PiggyBank } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Switch } from '@/components/ui/switch';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { generarReporteObra, generarReporteCatalogo, formatCurrency, formatPercentage } from '@/lib/pdf-generator';
import type { Obra, TipoObra } from '@/types/obras';

const tiposObra: TipoObra[] = ['Agua Potable', 'Drenaje', 'Pavimentación Concreto', 'Pavimentación Asfalto', 'Electrificación', 'Techados', 'Escuelas/Aulas', 'Baños/Sanitarios', 'Puentes', 'Otros'];

function getStatusColor(porcentaje: number): string {
  if (porcentaje >= 90) return 'bg-emerald-500';
  if (porcentaje >= 50) return 'bg-amber-500';
  if (porcentaje > 0) return 'bg-red-500';
  return 'bg-gray-400';
}

export function ObrasCatalogo() {
  const { obras, updateObraAnticipo, getResumenSupervisores, recursosAsignados, contratadoMunicipal } = useApp();
  const { permisos } = useAuth();
  const [search, setSearch] = useState('');
  const [filterTipo, setFilterTipo] = useState<string>('todos');
  const [filterSupervisor, setFilterSupervisor] = useState<string>('todos');
  const [selectedObra, setSelectedObra] = useState<Obra | null>(null);

  const supervisores = useMemo(() => getResumenSupervisores().map(s => s.nombre), [getResumenSupervisores]);
  const totalContratadoFederal = useMemo(() => obras.reduce((sum, o) => sum + (o.montoFederal || 0), 0), [obras]);
  const disponible = recursosAsignados - contratadoMunicipal;

  const obrasFiltradas = useMemo(() => {
    return obras.filter(obra => {
      const matchSearch = obra.nombre.toLowerCase().includes(search.toLowerCase()) ||
                         obra.localidad.toLowerCase().includes(search.toLowerCase()) ||
                         obra.contratista.toLowerCase().includes(search.toLowerCase());
      const matchTipo = filterTipo === 'todos' || obra.tipoObra === filterTipo;
      const matchSupervisor = filterSupervisor === 'todos' || obra.supervisor === filterSupervisor;
      return matchSearch && matchTipo && matchSupervisor;
    });
  }, [obras, search, filterTipo, filterSupervisor]);

  return (
    <div className="space-y-4">
      {/* Resumen presupuestal */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-primary">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <Wallet className="w-4 h-4" />
              Recursos Municipales (FISM)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg xl:text-xl font-bold text-primary whitespace-nowrap">{formatCurrency(recursosAsignados)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Contratado Municipal
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg xl:text-xl font-bold whitespace-nowrap">{formatCurrency(contratadoMunicipal)}</p>
          </CardContent>
        </Card>
        <Card className={disponible < 0 ? 'border-l-4 border-l-red-500' : 'border-l-4 border-l-emerald-500'}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <PiggyBank className="w-4 h-4" />
              Disponible Municipal
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-lg xl:text-xl font-bold whitespace-nowrap ${disponible < 0 ? 'text-red-600' : 'text-emerald-600'}`}>
              {formatCurrency(disponible)}
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-amber-500">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <Wallet className="w-4 h-4" />
              Recurso Federal Extraordinario
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg xl:text-xl font-bold text-amber-600 whitespace-nowrap">{formatCurrency(totalContratadoFederal)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Buscar obra, localidad o contratista..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
              </div>
            </div>
            <Select value={filterTipo} onValueChange={setFilterTipo}>
              <SelectTrigger className="w-[180px]"><Filter className="w-4 h-4 mr-2" /><SelectValue placeholder="Tipo de obra" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos los tipos</SelectItem>
                {tiposObra.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterSupervisor} onValueChange={setFilterSupervisor}>
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="Supervisor" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                {supervisores.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={() => generarReporteCatalogo(obrasFiltradas, recursosAsignados)}>
              <Download className="w-4 h-4 mr-2" />PDF Catálogo
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tabla con scroll horizontal */}
      <Card>
        <CardHeader><CardTitle>Obras ({obrasFiltradas.length})</CardTitle></CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="w-full">
            <div className="min-w-[2000px]">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="w-[50px] sticky left-0 bg-muted z-10">NO</TableHead>
                    <TableHead className="min-w-[180px]">Nombre</TableHead>
                    <TableHead className="min-w-[90px]">Localidad</TableHead>
                    <TableHead className="min-w-[110px]">Contratista</TableHead>
                    <TableHead className="min-w-[90px]">Supervisor</TableHead>
                    <TableHead className="text-right min-w-[100px]">Contratado</TableHead>
                    <TableHead className="text-right min-w-[80px]">EST 1</TableHead>
                    <TableHead className="text-right min-w-[80px]">EST 2</TableHead>
                    <TableHead className="text-right min-w-[80px]">EST 3</TableHead>
                    <TableHead className="text-right min-w-[80px]">EST 4</TableHead>
                    <TableHead className="text-right min-w-[80px]">EST 5</TableHead>
                    <TableHead className="text-right min-w-[80px]">EST 6</TableHead>
                    <TableHead className="text-right min-w-[80px]">EST 7</TableHead>
                    <TableHead className="text-right min-w-[80px]">EST 8</TableHead>
                    <TableHead className="text-right min-w-[80px]">EST 9</TableHead>
                    <TableHead className="text-right min-w-[80px]">EST 10</TableHead>
                    <TableHead className="text-right min-w-[80px]">5‰</TableHead>
                    <TableHead className="text-right min-w-[80px]">2‰</TableHead>
                    <TableHead className="text-right min-w-[100px]">Pagado</TableHead>
                    <TableHead className="text-right min-w-[100px]">Por Pagar</TableHead>
                    <TableHead className="text-center min-w-[80px]">% Avance</TableHead>
                    <TableHead className="text-center min-w-[60px]">Ver</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {obrasFiltradas.slice(0, 100).map(obra => (
                    <TableRow key={obra.id} className="hover:bg-muted/30">
                      <TableCell className="font-medium sticky left-0 bg-card z-10">{obra.numeroObra}</TableCell>
                      <TableCell className="max-w-[180px] truncate" title={obra.nombre}>{obra.nombre}</TableCell>
                      <TableCell className="truncate">{obra.localidad}</TableCell>
                      <TableCell className="max-w-[110px] truncate" title={obra.contratista}>{obra.contratista}</TableCell>
                      <TableCell className="truncate">{obra.supervisor}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(obra.montoContratado)}</TableCell>
                      {[...Array(10)].map((_, i) => (
                        <TableCell key={i} className="text-right text-xs">
                          {obra.estimaciones[i] ? formatCurrency(obra.estimaciones[i].importe) : '-'}
                        </TableCell>
                      ))}
                      <TableCell className="text-right text-xs">{formatCurrency(obra.cincoPorMillarTotal)}</TableCell>
                      <TableCell className="text-right text-xs">{formatCurrency(obra.dosPorMillarTotal)}</TableCell>
                      <TableCell className="text-right font-medium text-emerald-600">{formatCurrency(obra.totalPagado)}</TableCell>
                      <TableCell className="text-right text-amber-600">{formatCurrency(obra.porPagar)}</TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <div className={`w-2 h-2 rounded-full ${getStatusColor(obra.porcentajeFinanciero)}`} />
                          <span className="text-xs font-medium">{formatPercentage(obra.porcentajeFinanciero)}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Button variant="ghost" size="sm" onClick={() => setSelectedObra(obra)}><Eye className="w-4 h-4" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Dialog detalle */}
      <Dialog open={!!selectedObra} onOpenChange={() => setSelectedObra(null)}>
        <DialogContent className="max-w-6xl w-[95vw] max-h-[90vh] overflow-y-auto">
          {selectedObra && (
            <>
              <DialogHeader>
                <DialogTitle className="text-lg break-words pr-8 leading-tight">{selectedObra.nombre}</DialogTitle>
              </DialogHeader>
              
              <div className="grid md:grid-cols-3 gap-4 mt-4">
                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm">Información General</CardTitle></CardHeader>
                  <CardContent className="space-y-1.5 text-sm">
                    <div className="flex justify-between"><span className="text-muted-foreground">NO:</span><span>{selectedObra.numeroObra}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Localidad:</span><span>{selectedObra.localidad}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Tipo:</span><Badge variant="outline" className="text-xs">{selectedObra.tipoObra}</Badge></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Supervisor:</span><span>{selectedObra.supervisor}</span></div>
                    <div className="flex justify-between gap-2"><span className="text-muted-foreground flex-shrink-0">Contratista:</span><span className="text-right break-words min-w-0">{selectedObra.contratista}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Contrato:</span><span>{selectedObra.numeroContrato || '-'}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Modalidad:</span><span>{selectedObra.modalidadEjecucion || '-'}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Meta:</span><span>{selectedObra.metaFisica} {selectedObra.unidadMedida}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Fecha Inicio:</span><span>{selectedObra.fechaInicio || '-'}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Fecha Término:</span><span>{selectedObra.fechaTermino || '-'}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Estatus:</span><Badge className="text-xs">{selectedObra.estatus}</Badge></div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm">Montos por Fuente</CardTitle></CardHeader>
                  <CardContent className="space-y-1.5 text-sm">
                    <div className="flex justify-between"><span className="text-muted-foreground">Federal:</span><span>{formatCurrency(selectedObra.montoFederal)}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Estatal:</span><span>{formatCurrency(selectedObra.montoEstatal)}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Municipal:</span><span>{formatCurrency(selectedObra.montoMunicipal)}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Beneficiario:</span><span>{formatCurrency(selectedObra.montoBeneficiario)}</span></div>
                    <div className="flex justify-between border-t pt-2"><span className="font-medium">Total:</span><span className="font-bold">{formatCurrency(selectedObra.montoTotal)}</span></div>
                    <div className="flex justify-between"><span className="font-medium">Contratado:</span><span className="font-bold text-primary">{formatCurrency(selectedObra.montoContratado)}</span></div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2"><CardTitle className="text-sm">Resumen Financiero</CardTitle></CardHeader>
                  <CardContent className="space-y-1.5 text-sm">
                    <div className="flex justify-between"><span className="text-muted-foreground">5 al Millar:</span><span>{formatCurrency(selectedObra.cincoPorMillarTotal)}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">2 al Millar:</span><span>{formatCurrency(selectedObra.dosPorMillarTotal)}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Amortización:</span><span>{formatCurrency(selectedObra.amortizacionTotal)}</span></div>
                    <div className="flex justify-between border-t pt-2"><span className="font-medium">Pagado:</span><span className="font-bold text-emerald-600">{formatCurrency(selectedObra.totalPagado)}</span></div>
                    <div className="flex justify-between"><span className="font-medium">Por Pagar:</span><span className="font-bold text-amber-600">{formatCurrency(selectedObra.porPagar)}</span></div>
                    <div className="flex justify-between"><span className="font-medium">% Avance:</span><span className="font-bold">{formatPercentage(selectedObra.porcentajeFinanciero)}</span></div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden mt-2">
                      <div className={`h-full ${getStatusColor(selectedObra.porcentajeFinanciero)}`} style={{ width: `${Math.min(selectedObra.porcentajeFinanciero, 100)}%` }} />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {permisos?.editarAnticipo && (
                <Card className="mt-4">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Anticipo (30% del contratado)</p>
                        <p className="text-sm text-muted-foreground">Monto: {formatCurrency(selectedObra.montoAnticipo)} | Saldo: {formatCurrency(selectedObra.saldoAnticipo)}</p>
                      </div>
                      <Switch checked={selectedObra.tieneAnticipo} onCheckedChange={(checked) => updateObraAnticipo(selectedObra.id, checked)} />
                    </div>
                  </CardContent>
                </Card>
              )}

              {selectedObra.estimaciones.length > 0 && (
                <Card className="mt-4">
                  <CardHeader className="pb-2"><CardTitle className="text-sm">Detalle de Estimaciones</CardTitle></CardHeader>
                  <CardContent className="p-0">
                    <ScrollArea className="w-full">
                      <div className="min-w-[900px]">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="w-[40px]">#</TableHead>
                              <TableHead>Inicio</TableHead>
                              <TableHead>Término</TableHead>
                              <TableHead className="text-right">Importe</TableHead>
                              <TableHead className="text-right">5‰</TableHead>
                              <TableHead className="text-right">2‰</TableHead>
                              <TableHead className="text-right">Amortización</TableHead>
                              <TableHead className="text-right">Deducciones</TableHead>
                              <TableHead className="text-right">A Pagar Contratista</TableHead>
                              <TableHead className="text-right">Imp. Factura</TableHead>
                              <TableHead>No. Factura</TableHead>
                              <TableHead>Fecha</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedObra.estimaciones.map(est => (
                              <TableRow key={est.numero}>
                                <TableCell className="font-medium">{est.numero}</TableCell>
                                <TableCell className="text-xs">{est.fechaInicio || '-'}</TableCell>
                                <TableCell className="text-xs">{est.fechaTermino || '-'}</TableCell>
                                <TableCell className="text-right">{formatCurrency(est.importe)}</TableCell>
                                <TableCell className="text-right text-xs">{formatCurrency(est.cincoPorMillar)}</TableCell>
                                <TableCell className="text-right text-xs">{formatCurrency(est.dosPorMillar)}</TableCell>
                                <TableCell className="text-right text-xs">{formatCurrency(est.amortizacion)}</TableCell>
                                <TableCell className="text-right text-red-600 text-xs">{formatCurrency(est.totalDeducciones)}</TableCell>
                                <TableCell className="text-right font-medium text-emerald-600">{formatCurrency(est.aPagarContratista)}</TableCell>
                                <TableCell className="text-right text-xs">{formatCurrency(est.importeFactura)}</TableCell>
                                <TableCell className="text-xs">{est.numeroFactura || '-'}</TableCell>
                                <TableCell className="text-xs">{est.fecha || '-'}</TableCell>
                              </TableRow>
                            ))}
                            <TableRow className="bg-muted/50 font-bold">
                              <TableCell colSpan={3}>TOTAL</TableCell>
                              <TableCell className="text-right">{formatCurrency(selectedObra.estimaciones.reduce((s, e) => s + e.importe, 0))}</TableCell>
                              <TableCell className="text-right">{formatCurrency(selectedObra.cincoPorMillarTotal)}</TableCell>
                              <TableCell className="text-right">{formatCurrency(selectedObra.dosPorMillarTotal)}</TableCell>
                              <TableCell className="text-right">{formatCurrency(selectedObra.amortizacionTotal)}</TableCell>
                              <TableCell className="text-right text-red-600">{formatCurrency(selectedObra.cincoPorMillarTotal + selectedObra.dosPorMillarTotal + selectedObra.amortizacionTotal)}</TableCell>
                              <TableCell className="text-right text-emerald-600">{formatCurrency(selectedObra.estimaciones.reduce((s, e) => s + e.aPagarContratista, 0))}</TableCell>
                              <TableCell className="text-right">{formatCurrency(selectedObra.estimaciones.reduce((s, e) => s + e.importeFactura, 0))}</TableCell>
                              <TableCell colSpan={2}></TableCell>
                            </TableRow>
                          </TableBody>
                        </Table>
                      </div>
                      <ScrollBar orientation="horizontal" />
                    </ScrollArea>
                  </CardContent>
                </Card>
              )}

              <div className="flex justify-end mt-4">
                <Button onClick={() => generarReporteObra(selectedObra)}><Download className="w-4 h-4 mr-2" />Descargar PDF</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

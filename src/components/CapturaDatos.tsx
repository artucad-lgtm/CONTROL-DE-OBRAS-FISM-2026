import { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Search, Edit2, Trash2, FileSpreadsheet, ClipboardList, ClipboardEdit, CheckCircle2, Wallet, Download, FileBarChart, Users, X } from 'lucide-react';
import { FormularioObra } from '@/components/FormularioObra';
import type { Obra } from '@/types/obras';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { generarReporteObras, generarReporteEjecutivo, exportarReporteCompleto } from '@/lib/excel-report-generator';

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(value);
};

// Función para detectar campos faltantes en una obra
const detectarCamposFaltantes = (obra: Obra): string[] => {
  const faltantes: string[] = [];
  
  // Campos críticos de identificación
  if (!obra.modalidad) faltantes.push('Modalidad');
  if (!obra.numeroProcedimiento) faltantes.push('No. Procedimiento');
  if (!obra.numeroContrato) faltantes.push('No. Contrato');
  
  // Datos del contratista
  if (!obra.rfc) faltantes.push('RFC');
  if (!obra.tipoPersona) faltantes.push('Tipo de Persona');
  
  // Fechas
  if (!obra.fechaInicio) faltantes.push('Fecha Inicio');
  if (!obra.fechaTermino) faltantes.push('Fecha Término');
  if (!obra.fechaContrato) faltantes.push('Fecha Contrato');
  
  // Montos
  if (!obra.montoContratado || obra.montoContratado === 0) faltantes.push('Monto Contratado');
  
  return faltantes;
};

export function CapturaDatos() {
  const { obras, eliminarObra, recursosAsignados, setRecursosAsignados, supervisores, agregarSupervisor, eliminarSupervisor } = useApp();
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [editingObra, setEditingObra] = useState<Obra | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterOrigen, setFilterOrigen] = useState<'todos' | 'manual' | 'excel'>('todos');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [recursosInput, setRecursosInput] = useState(recursosAsignados || 0);
  const [nuevoSupervisor, setNuevoSupervisor] = useState('');
  const [recursosLocked, setRecursosLocked] = useState(recursosAsignados > 0);
  const [showUnlockConfirm, setShowUnlockConfirm] = useState(false);

  const handleGuardarRecursos = () => {
    setRecursosAsignados(recursosInput);
    setRecursosLocked(true);
    toast({
      title: "✓ Recursos guardados",
      description: `Se asignaron ${formatCurrency(recursosInput)} al presupuesto FISM`,
    });
  };

  // Filtrar obras
  const obrasFiltradas = obras.filter(obra => {
    const matchSearch = 
      obra.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      obra.contratista.toLowerCase().includes(searchTerm.toLowerCase()) ||
      obra.numeroObra.includes(searchTerm);
    
    const matchOrigen = filterOrigen === 'todos' || obra.origen === filterOrigen;
    
    return matchSearch && matchOrigen;
  });

  // Contar por origen
  const countManual = obras.filter(o => o.origen === 'manual').length;
  const countExcel = obras.filter(o => o.origen !== 'manual').length;
  
  // Contar obras incompletas
  const countIncompletas = obras.filter(o => o.origen === 'manual' && detectarCamposFaltantes(o).length > 0).length;

  const handleEdit = (obra: Obra) => {
    if (obra.origen === 'manual') {
      setEditingObra(obra);
      setShowForm(true);
    }
  };

  const handleDelete = (id: string) => {
    eliminarObra(id);
    setDeleteConfirm(null);
    toast({ title: 'Obra eliminada', description: 'La obra se eliminó correctamente' });
  };

  const handleFormClose = () => {
    setShowForm(false);
    setEditingObra(null);
  };

  if (showForm) {
    return (
      <FormularioObra 
        obraEditar={editingObra} 
        onClose={handleFormClose} 
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Captura Manual de Datos</h2>
          <p className="text-muted-foreground">Agrega o edita obras sin necesidad de Excel</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setShowForm(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            Nueva Obra
          </Button>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Users className="w-4 h-4" />
                Supervisores ({supervisores.length})
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Gestionar Supervisores</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="Nombre del supervisor..."
                    value={nuevoSupervisor}
                    onChange={(e) => setNuevoSupervisor(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && nuevoSupervisor.trim()) {
                        agregarSupervisor(nuevoSupervisor.trim().toUpperCase());
                        setNuevoSupervisor('');
                        toast({ title: 'Supervisor agregado' });
                      }
                    }}
                  />
                  <Button
                    onClick={() => {
                      if (nuevoSupervisor.trim()) {
                        agregarSupervisor(nuevoSupervisor.trim().toUpperCase());
                        setNuevoSupervisor('');
                        toast({ title: 'Supervisor agregado' });
                      }
                    }}
                    size="icon"
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {supervisores.map((sup) => (
                    <div key={sup} className="flex items-center justify-between p-2 rounded-md bg-muted/50">
                      <span className="text-sm font-medium">{sup}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        onClick={() => {
                          eliminarSupervisor(sup);
                          toast({ title: 'Supervisor eliminado' });
                        }}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                  {supervisores.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">No hay supervisores</p>
                  )}
                </div>
              </div>
            </DialogContent>
          </Dialog>
          <Button 
            variant="outline" 
            onClick={() => generarReporteObras(obras, recursosAsignados)} 
            className="gap-2"
            disabled={obras.length === 0}
          >
            <Download className="w-4 h-4" />
            Exportar Excel
          </Button>
          <Button 
            variant="outline" 
            onClick={() => generarReporteEjecutivo(obras, recursosAsignados)} 
            className="gap-2"
            disabled={obras.length === 0}
          >
            <FileBarChart className="w-4 h-4" />
            Reporte Ejecutivo
          </Button>
          <Button 
            variant="default" 
            onClick={() => exportarReporteCompleto(obras, recursosAsignados)} 
            className="gap-2"
            disabled={obras.length === 0}
          >
            <Download className="w-4 h-4" />
            Exportar Completo
          </Button>
        </div>
      </div>

      {/* Recursos Asignados FISM (Global) */}
      <Card className="bg-primary/5 border-primary/20">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-primary">
            <Wallet className="w-5 h-5" />
            RECURSOS ASIGNADOS FISM (Global)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {recursosLocked && recursosAsignados > 0 ? (
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Monto Total Asignado</p>
                <p className="text-3xl font-bold text-primary">{formatCurrency(recursosAsignados)}</p>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                className="gap-2"
                onClick={() => setShowUnlockConfirm(true)}
              >
                <Edit2 className="w-4 h-4" />
                Editar
              </Button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="recursos-fism" className="text-sm text-muted-foreground">Monto Total Asignado</Label>
                <Input 
                  id="recursos-fism"
                  type="number" 
                  step="0.01"
                  value={recursosInput || ''} 
                  onChange={(e) => setRecursosInput(Number(e.target.value))} 
                  placeholder="$0.00"
                  className="border-primary/30 text-lg font-medium"
                />
              </div>
              <Button onClick={handleGuardarRecursos} className="gap-2 shrink-0">
                <Wallet className="w-4 h-4" />
                Guardar
              </Button>
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            Este monto se aplica globalmente al Dashboard Financiero y Catálogo de Obras
          </p>
        </CardContent>
      </Card>

      {/* Confirmación para desbloquear recursos */}
      <AlertDialog open={showUnlockConfirm} onOpenChange={setShowUnlockConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Está seguro?</AlertDialogTitle>
            <AlertDialogDescription>
              Está a punto de modificar los Recursos Asignados FISM. Este valor afecta todos los cálculos financieros del sistema.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => {
              setRecursosLocked(false);
              setShowUnlockConfirm(false);
            }}>
              Sí, editar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Resumen */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card 
          className={`cursor-pointer transition-colors ${filterOrigen === 'todos' ? 'border-primary' : ''}`}
          onClick={() => setFilterOrigen('todos')}
        >
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total de Obras</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{obras.length}</p>
          </CardContent>
        </Card>
        
        <Card 
          className={`cursor-pointer transition-colors ${filterOrigen === 'manual' ? 'border-primary' : ''}`}
          onClick={() => setFilterOrigen('manual')}
        >
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <ClipboardList className="w-4 h-4" />
              Captura Manual
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{countManual}</p>
            <p className="text-xs text-muted-foreground">Editables</p>
          </CardContent>
        </Card>
        
        <Card 
          className={`cursor-pointer transition-colors ${filterOrigen === 'excel' ? 'border-primary' : ''}`}
          onClick={() => setFilterOrigen('excel')}
        >
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4" />
              Cargadas de Excel
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{countExcel}</p>
            <p className="text-xs text-muted-foreground">Solo lectura</p>
          </CardContent>
        </Card>
        
        {countIncompletas > 0 && (
          <Card className="border-amber-300 bg-amber-50/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-amber-700 flex items-center gap-2">
                <ClipboardEdit className="w-4 h-4" />
                Por Completar
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-amber-700">{countIncompletas}</p>
              <p className="text-xs text-amber-600">Campos faltantes</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Tabla de obras */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle>Lista de Obras</CardTitle>
              <CardDescription>
                {filterOrigen === 'todos' && 'Mostrando todas las obras'}
                {filterOrigen === 'manual' && 'Mostrando solo obras capturadas manualmente'}
                {filterOrigen === 'excel' && 'Mostrando solo obras cargadas de Excel'}
              </CardDescription>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar obra..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {obrasFiltradas.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <ClipboardList className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No hay obras que mostrar</p>
              {filterOrigen === 'manual' && countManual === 0 && (
                <Button variant="link" onClick={() => setShowForm(true)} className="mt-2">
                  Agregar la primera obra
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px] text-center">No.</TableHead>
                    <TableHead>No. Obra</TableHead>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Localidad</TableHead>
                    <TableHead>Contratista</TableHead>
                    <TableHead className="text-right">Monto Contratado</TableHead>
                    <TableHead>Origen</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-center">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {obrasFiltradas.map((obra, index) => {
                    const camposFaltantes = obra.origen === 'manual' ? detectarCamposFaltantes(obra) : [];
                    const estaIncompleta = camposFaltantes.length > 0;
                    
                    return (
                      <TableRow key={obra.id}>
                        <TableCell className="text-center font-medium text-muted-foreground">{index + 1}</TableCell>
                        <TableCell className="font-medium">{obra.numeroObra}</TableCell>
                        <TableCell className="max-w-[200px] truncate" title={obra.nombre}>
                          {obra.nombre}
                        </TableCell>
                        <TableCell>{obra.localidad}</TableCell>
                        <TableCell className="max-w-[150px] truncate" title={obra.contratista}>
                          {obra.contratista}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatCurrency(obra.montoContratado)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={obra.origen === 'manual' ? 'default' : 'secondary'}>
                            {obra.origen === 'manual' ? 'Manual' : 'Excel'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {obra.origen === 'manual' && (
                            estaIncompleta ? (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-300 cursor-help">
                                      {camposFaltantes.length} campos
                                    </Badge>
                                  </TooltipTrigger>
                                  <TooltipContent side="left" className="max-w-[200px]">
                                    <p className="font-medium mb-1">Campos por completar:</p>
                                    <ul className="text-xs list-disc pl-4 space-y-0.5">
                                      {camposFaltantes.map((campo) => (
                                        <li key={campo}>{campo}</li>
                                      ))}
                                    </ul>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            ) : (
                              <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-300">
                                <CheckCircle2 className="w-3 h-3 mr-1" />
                                Completa
                              </Badge>
                            )
                          )}
                          {obra.origen !== 'manual' && (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-center gap-2">
                            {obra.origen === 'manual' ? (
                              <>
                                {estaIncompleta ? (
                                  <Button
                                    variant="default"
                                    size="sm"
                                    onClick={() => handleEdit(obra)}
                                    className="gap-1"
                                  >
                                    <ClipboardEdit className="w-3 h-3" />
                                    Completar
                                  </Button>
                                ) : (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleEdit(obra)}
                                    title="Editar"
                                  >
                                    <Edit2 className="w-4 h-4" />
                                  </Button>
                                )}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setDeleteConfirm(obra.id)}
                                  className="text-destructive hover:text-destructive"
                                  title="Eliminar"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </>
                            ) : (
                              <span className="text-xs text-muted-foreground">Solo lectura</span>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog de confirmación de eliminación */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar obra?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. La obra se eliminará permanentemente del sistema.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteConfirm && handleDelete(deleteConfirm)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

import { useState, useRef, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Building2, LayoutDashboard, FileText, Users, Briefcase, PieChart, Menu, X, Upload, RefreshCw, Bell, Wallet, ChevronRight, Droplets, LogOut, UserPlus, ClipboardList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { ObrasCatalogo } from '@/components/ObrasCatalogo';
import { DashboardFinanciero } from '@/components/DashboardFinanciero';
import { DashboardSupervisores } from '@/components/DashboardSupervisores';
import { DashboardContratistas } from '@/components/DashboardContratistas';
import { DashboardTiposObra } from '@/components/DashboardTiposObra';
import { DashboardDetalleFinanciero } from '@/components/DashboardDetalleFinanciero';
import { AlertasFinancieras } from '@/components/AlertasFinancieras';
import { DashboardConagua } from '@/components/DashboardConagua';
import { AdminAccessRequests } from '@/components/AdminAccessRequests';
import { CapturaDatos } from '@/components/CapturaDatos';
import { leerExcel, procesarRecursos, procesarObrasAcciones } from '@/lib/excel-processor';
import { procesarConagua } from '@/lib/conagua-processor';
import { useToast } from '@/hooks/use-toast';
import * as XLSX from 'xlsx';

type View = 'catalogo' | 'financiero' | 'supervisores' | 'contratistas' | 'tipos' | 'detalle-financiero' | 'alertas' | 'conagua' | 'access-requests' | 'captura-manual';

const menuItems = [
  { id: 'catalogo' as View, label: 'Catálogo de Obras', icon: FileText },
  { id: 'captura-manual' as View, label: 'Captura Manual', icon: ClipboardList, requiresUpload: true },
  { id: 'financiero' as View, label: 'Dashboard Financiero', icon: PieChart },
  { id: 'detalle-financiero' as View, label: 'Detalle por Obra', icon: Wallet },
  { id: 'alertas' as View, label: 'Alertas', icon: Bell },
  { id: 'conagua' as View, label: 'Obra CONAGUA', icon: Droplets },
  { id: 'supervisores' as View, label: 'Supervisores', icon: Users },
  { id: 'contratistas' as View, label: 'Contratistas', icon: Briefcase },
  { id: 'tipos' as View, label: 'Tipos de Obra', icon: LayoutDashboard },
  { id: 'access-requests' as View, label: 'Solicitudes de Acceso', icon: UserPlus, adminOnly: true },
];

const roleLabels: Record<string, string> = {
  administrador: 'Administrador',
  presidente: 'Presidente Municipal',
  codesol: 'CODESOL/SIMILAR',
  tesoreria: 'Tesorería',
};

export function MainLayout() {
  const { obras, obrasConagua, setObras, setObrasConagua, setExcelLoaded, setRecursosAsignados, setContratadoMunicipal, recursosAsignados } = useApp();
  const { user, role, permisos, isAdmin, signOut } = useAuth();
  const [currentView, setCurrentView] = useState<View>('catalogo');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  
  // Ref para verificar si el componente está montado
  const isMountedRef = useRef(true);
  
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Calcular alertas críticas y advertencias para el badge
  const alertCounts = useMemo(() => {
    let criticas = 0;
    let advertencias = 0;
    
    const totalContratado = obras.reduce((sum, o) => sum + o.montoContratado, 0);
    
    // Exceso de gasto
    if (totalContratado > recursosAsignados && recursosAsignados > 0) criticas++;
    
    // Recursos casi agotados
    const disponible = recursosAsignados - totalContratado;
    if (disponible > 0 && disponible < recursosAsignados * 0.1 && recursosAsignados > 0) advertencias++;
    
    obras.forEach(obra => {
      const tieneEstimaciones = obra.estimaciones.length > 0;
      // Sin pagos con estimaciones
      if (tieneEstimaciones && obra.porcentajeFinanciero === 0) criticas++;
      // Retraso en pagos
      if (tieneEstimaciones && obra.porcentajeFinanciero > 0 && obra.porcentajeFinanciero < 30) advertencias++;
      // Sin estimaciones
      if (!tieneEstimaciones && obra.montoContratado > 0) advertencias++;
    });
    
    return { criticas, advertencias, total: criticas + advertencias };
  }, [obras, recursosAsignados]);

  // Estado para el selector de hojas inline (sin Dialog)
  const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedRecursos, setSelectedRecursos] = useState<string>('');
  const [selectedObras, setSelectedObras] = useState<string>('');
  const [selectedConagua, setSelectedConagua] = useState<string>('');
  const [includeConagua, setIncludeConagua] = useState(false);
  const [showSheetSelector, setShowSheetSelector] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    try {
      const result = await leerExcel(file);
      if (!isMountedRef.current) return;
      
      setWorkbook(result.workbook);
      setSheetNames(result.sheetNames);
      
      // Auto-detectar hojas
      const recursos = result.sheetNames.find(s => s.toLowerCase().includes('recursos'));
      const obrasSheet = result.sheetNames.find(s => s.toLowerCase().includes('obras') || s.toLowerCase().includes('fism'));
      const conagua = result.sheetNames.find(s => s.toLowerCase().includes('conagua'));
      
      if (recursos) setSelectedRecursos(recursos);
      if (obrasSheet) setSelectedObras(obrasSheet);
      if (conagua) {
        setSelectedConagua(conagua);
        setIncludeConagua(true);
      }
      
      setShowSheetSelector(true);
      toast({ title: 'Archivo cargado', description: `Se encontraron ${result.sheetNames.length} hojas` });
    } catch (error) {
      if (isMountedRef.current) {
        toast({ title: 'Error', description: 'No se pudo leer el archivo Excel', variant: 'destructive' });
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleProcessSheets = () => {
    if (!workbook || !selectedRecursos || !selectedObras) {
      toast({ title: 'Selecciona ambas hojas', variant: 'destructive' });
      return;
    }

    setIsProcessing(true);
    try {
      const { pagosMap, recursosAsignados: recursos } = procesarRecursos(workbook, selectedRecursos);
      const { obras: obrasData, contratadoMunicipal } = procesarObrasAcciones(workbook, selectedObras, pagosMap);
      
      if (obrasData.length === 0) {
        toast({ title: 'Sin datos', description: 'No se encontraron obras en el archivo', variant: 'destructive' });
        setIsProcessing(false);
        return;
      }

      // Procesar CONAGUA si está seleccionado
      let obrasConaguaData: any[] = [];
      if (includeConagua && selectedConagua) {
        obrasConaguaData = procesarConagua(workbook, selectedConagua);
        setObrasConagua(obrasConaguaData);
      }

      // Actualizar estado directamente (sin Dialog, sin conflictos de portal)
      setRecursosAsignados(recursos);
      setContratadoMunicipal(contratadoMunicipal);
      setObras(obrasData);
      setExcelLoaded(true);
      
      // Limpiar estado del selector
      setShowSheetSelector(false);
      setWorkbook(null);
      setSheetNames([]);
      setSelectedRecursos('');
      setSelectedObras('');
      setSelectedConagua('');
      setIncludeConagua(false);
      setIsProcessing(false);
      
      const conaguaMsg = obrasConaguaData.length > 0 ? ` + ${obrasConaguaData.length} obras CONAGUA` : '';
      toast({ title: 'Excel actualizado', description: `Se cargaron ${obrasData.length} obras${conaguaMsg}` });
    } catch (error) {
      if (isMountedRef.current) {
        toast({ title: 'Error al procesar', description: 'Verifica la estructura del archivo', variant: 'destructive' });
        setIsProcessing(false);
      }
    }
  };

  const handleCancelSelection = () => {
    setShowSheetSelector(false);
    setWorkbook(null);
    setSheetNames([]);
    setSelectedRecursos('');
    setSelectedObras('');
    setSelectedConagua('');
    setIncludeConagua(false);
  };

  const renderView = () => {
    switch (currentView) {
      case 'catalogo': return <ObrasCatalogo />;
      case 'captura-manual': return <CapturaDatos />;
      case 'financiero': return <DashboardFinanciero />;
      case 'detalle-financiero': return <DashboardDetalleFinanciero />;
      case 'alertas': return <AlertasFinancieras />;
      case 'conagua': return <DashboardConagua />;
      case 'supervisores': return <DashboardSupervisores />;
      case 'contratistas': return <DashboardContratistas />;
      case 'tipos': return <DashboardTiposObra />;
      case 'access-requests': return <AdminAccessRequests />;
      default: return <ObrasCatalogo />;
    }
  };

  return (
    <div className="h-screen flex overflow-hidden">
      {/* Sidebar - Fixed */}
      <motion.aside
        initial={false}
        animate={{ width: sidebarOpen ? 280 : 0 }}
        className="bg-sidebar text-sidebar-foreground overflow-hidden flex-shrink-0 h-screen sticky top-0"
      >
        <div className="w-[280px] h-full flex flex-col overflow-hidden">
          <div className="p-4 border-b border-sidebar-border">
            <div className="flex items-center gap-3">
              <Building2 className="w-8 h-8 text-sidebar-primary" />
              <div>
                <h1 className="font-bold text-sm">Control de Obras</h1>
                <p className="text-xs text-sidebar-foreground/70">FISM 2026</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {menuItems.map(item => {
              if ((item.id === 'financiero' || item.id === 'detalle-financiero' || item.id === 'alertas') && !permisos?.verFinanciero) return null;
              if (['supervisores', 'contratistas', 'tipos'].includes(item.id) && !permisos?.verDashboards) return null;
              // Ocultar CONAGUA si no hay datos cargados
              if (item.id === 'conagua' && obrasConagua.length === 0) return null;
              // Solo admin ve solicitudes de acceso
              if ((item as any).adminOnly && !isAdmin) return null;
              // Solo usuarios con permiso de carga ven captura manual
              if ((item as any).requiresUpload && !permisos?.cargarExcel) return null;
              
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentView(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                    currentView === item.id
                      ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                      : 'hover:bg-sidebar-accent/50'
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="flex-1 text-left">{item.label}</span>
                  {item.id === 'alertas' && alertCounts.total > 0 && (
                    <Badge 
                      variant={alertCounts.criticas > 0 ? 'destructive' : 'secondary'}
                      className="ml-auto"
                    >
                      {alertCounts.total}
                    </Badge>
                  )}
                  {item.id === 'conagua' && obrasConagua.length > 0 && (
                    <Badge variant="outline" className="ml-auto">
                      {obrasConagua.length}
                    </Badge>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-sidebar-border space-y-2">
            <p className="text-xs text-sidebar-foreground/60">
              {obras.length} obras cargadas
            </p>
            <p className="text-xs text-sidebar-foreground/60">
              {user?.email}
            </p>
            <p className="text-xs text-sidebar-foreground/60">
              Rol: {role ? roleLabels[role] : 'Sin rol'}
            </p>
            <Button 
              variant="ghost" 
              size="sm" 
              className="w-full justify-start gap-2 text-sidebar-foreground/70 hover:text-sidebar-foreground"
              onClick={signOut}
            >
              <LogOut className="w-4 h-4" />
              Cerrar sesión
            </Button>
          </div>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <header className="bg-card border-b px-4 py-3 flex items-center gap-4 flex-shrink-0">
          <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
          <h2 className="font-semibold text-lg flex-1">
            {menuItems.find(m => m.id === currentView)?.label}
          </h2>
          
          {permisos?.cargarExcel && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileChange}
                className="hidden"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading || showSheetSelector}
                className="gap-2"
              >
                {isLoading ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                Actualizar Excel
              </Button>
            </>
          )}
        </header>
        
        <div className="flex-1 overflow-auto p-4 md:p-6">
          {/* Panel de selección de hojas inline (reemplaza el Dialog) */}
          {showSheetSelector && (
            <Card className="mb-6 border-primary/30 shadow-lg">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Seleccionar hojas del Excel</CardTitle>
                  <Button variant="ghost" size="icon" onClick={handleCancelSelection}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Hoja de RECURSOS (pagos mensuales)</label>
                    <Select value={selectedRecursos} onValueChange={setSelectedRecursos}>
                      <SelectTrigger><SelectValue placeholder="Selecciona..." /></SelectTrigger>
                      <SelectContent>
                        {sheetNames.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">Hoja de OBRAS-ACCIONES (datos de obras)</label>
                    <Select value={selectedObras} onValueChange={setSelectedObras}>
                      <SelectTrigger><SelectValue placeholder="Selecciona..." /></SelectTrigger>
                      <SelectContent>
                        {sheetNames.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                {/* Selector opcional de CONAGUA */}
                <div className="p-3 rounded-lg border border-dashed bg-muted/30 space-y-3">
                  <div className="flex items-center gap-2">
                    <Checkbox 
                      id="include-conagua-update" 
                      checked={includeConagua} 
                      onCheckedChange={(checked) => setIncludeConagua(checked === true)}
                    />
                    <label htmlFor="include-conagua-update" className="text-sm font-medium flex items-center gap-2 cursor-pointer">
                      <Droplets className="w-4 h-4 text-primary" />
                      Incluir Obra CONAGUA (opcional)
                    </label>
                  </div>
                  {includeConagua && (
                    <Select value={selectedConagua} onValueChange={setSelectedConagua}>
                      <SelectTrigger><SelectValue placeholder="Selecciona hoja CONAGUA..." /></SelectTrigger>
                      <SelectContent>
                        {sheetNames.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  )}
                </div>
                
                <Button onClick={handleProcessSheets} disabled={isProcessing} className="w-full gap-2">
                  {isProcessing ? 'Procesando...' : (
                    <>
                      Actualizar Datos
                      <ChevronRight className="w-4 h-4" />
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          )}
          
          {renderView()}
        </div>
      </main>
    </div>
  );
}
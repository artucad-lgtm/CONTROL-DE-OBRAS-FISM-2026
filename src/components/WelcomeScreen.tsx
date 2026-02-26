import { useState, useCallback, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Upload, FileSpreadsheet, Building2, ChevronRight, X, Loader2, Droplets } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { useApp } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { leerExcel, procesarRecursos, procesarObrasAcciones } from '@/lib/excel-processor';
import { procesarConagua } from '@/lib/conagua-processor';
import * as XLSX from 'xlsx';

export function WelcomeScreen() {
  const { toast } = useToast();
  const { setObras, setObrasConagua, setExcelLoaded, setRecursosAsignados, setContratadoMunicipal } = useApp();
  const { permisos, user } = useAuth();
  const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedRecursos, setSelectedRecursos] = useState<string>('');
  const [selectedObras, setSelectedObras] = useState<string>('');
  const [selectedConagua, setSelectedConagua] = useState<string>('');
  const [includeConagua, setIncludeConagua] = useState(false);
  const [showSheetSelector, setShowSheetSelector] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  // Estado para desmontar contenido antes de la transición
  const [isTransitioning, setIsTransitioning] = useState(false);
  
  const isMountedRef = useRef(true);
  const processedDataRef = useRef<{ obras: any[]; recursos: number; contratadoMunicipal: number; obrasConagua?: any[] } | null>(null);
  
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Efecto para completar la transición después de desmontar los Select
  useEffect(() => {
    if (isTransitioning && processedDataRef.current) {
      // Los Select ya no están montados, ahora es seguro cambiar excelLoaded
      const timer = setTimeout(() => {
        if (isMountedRef.current && processedDataRef.current) {
          setRecursosAsignados(processedDataRef.current.recursos);
          setContratadoMunicipal(processedDataRef.current.contratadoMunicipal);
          setObras(processedDataRef.current.obras);
          if (processedDataRef.current.obrasConagua) {
            setObrasConagua(processedDataRef.current.obrasConagua);
          }
          setExcelLoaded(true);
          const conaguaMsg = processedDataRef.current.obrasConagua?.length 
            ? ` + ${processedDataRef.current.obrasConagua.length} obras CONAGUA`
            : '';
          toast({ 
            title: 'Éxito', 
            description: `Se cargaron ${processedDataRef.current.obras.length} obras${conaguaMsg}` 
          });
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isTransitioning, setObras, setObrasConagua, setRecursosAsignados, setContratadoMunicipal, setExcelLoaded, toast]);

  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input value to allow re-selecting the same file
    e.target.value = '';

    try {
      const result = await leerExcel(file);
      if (!isMountedRef.current) return;
      
      // Batch state updates to avoid React reconciliation issues with framer-motion
      const recursos = result.sheetNames.find(s => s.toLowerCase().includes('recursos'));
      const obras = result.sheetNames.find(s => s.toLowerCase().includes('obras') || s.toLowerCase().includes('fism'));
      const conagua = result.sheetNames.find(s => s.toLowerCase().includes('conagua'));
      
      // Use requestAnimationFrame to defer state updates and avoid DOM conflicts
      requestAnimationFrame(() => {
        if (!isMountedRef.current) return;
        
        setWorkbook(result.workbook);
        setSheetNames(result.sheetNames);
        if (recursos) setSelectedRecursos(recursos);
        if (obras) setSelectedObras(obras);
        if (conagua) {
          setSelectedConagua(conagua);
          setIncludeConagua(true);
        }
        setShowSheetSelector(true);
        toast({ title: 'Archivo cargado', description: `Se encontraron ${result.sheetNames.length} hojas` });
      });
    } catch (error) {
      console.error('Error loading Excel:', error);
      if (isMountedRef.current) {
        toast({ title: 'Error', description: 'No se pudo leer el archivo Excel', variant: 'destructive' });
      }
    }
  }, [toast]);

  const handleProcessSheets = useCallback(() => {
    if (!workbook || !selectedRecursos || !selectedObras) {
      toast({ title: 'Selecciona ambas hojas', variant: 'destructive' });
      return;
    }

    setIsProcessing(true);
    
    try {
      const { pagosMap, recursosAsignados } = procesarRecursos(workbook, selectedRecursos);
      const { obras: obrasData, contratadoMunicipal } = procesarObrasAcciones(workbook, selectedObras, pagosMap);
      
      if (obrasData.length === 0) {
        toast({ title: 'Sin datos', description: 'No se encontraron obras en el archivo', variant: 'destructive' });
        setIsProcessing(false);
        return;
      }

      // Procesar CONAGUA si está seleccionado
      let obrasConaguaData: any[] = [];
      if (includeConagua && selectedConagua) {
        // Pasar el pagosMap para que CONAGUA también tenga pagos mensuales
        obrasConaguaData = procesarConagua(workbook, selectedConagua, pagosMap);
      }

      // Guardar datos procesados para usarlos después del desmontaje
      processedDataRef.current = { 
        obras: obrasData, 
        recursos: recursosAsignados,
        contratadoMunicipal,
        obrasConagua: obrasConaguaData.length > 0 ? obrasConaguaData : undefined
      };
      
      // Activar transición - esto desmontará los Select primero
      setIsTransitioning(true);
    } catch (error) {
      console.error('Error procesando Excel:', error);
      toast({ title: 'Error al procesar', description: 'Verifica la estructura del archivo', variant: 'destructive' });
      setIsProcessing(false);
    }
  }, [workbook, selectedRecursos, selectedObras, selectedConagua, includeConagua, toast]);

  const handleCancelSelection = useCallback(() => {
    setShowSheetSelector(false);
    setWorkbook(null);
    setSheetNames([]);
    setSelectedRecursos('');
    setSelectedObras('');
    setSelectedConagua('');
    setIncludeConagua(false);
  }, []);

  // Mostrar pantalla de carga durante la transición
  if (isTransitioning) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-primary/5 flex items-center justify-center p-4">
        <Card className="shadow-xl border-primary/20 w-full max-w-md">
          <CardContent className="p-8 flex flex-col items-center gap-4">
            <Loader2 className="w-12 h-12 animate-spin text-primary" />
            <p className="text-lg font-medium">Cargando datos...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-primary/5 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }} 
        animate={{ opacity: 1, y: 0 }} 
        className="w-full max-w-2xl"
      >
        <Card className="shadow-xl border-primary/20">
          <CardHeader className="text-center bg-primary text-primary-foreground rounded-t-lg">
            <div className="flex justify-center mb-4">
              <Building2 className="w-16 h-16" />
            </div>
            <CardTitle className="text-2xl">Sistema de Control de Obras Públicas</CardTitle>
            <CardDescription className="text-primary-foreground/80">
              H. Ayuntamiento de Mexquitic de Carmona - FISM 2026
            </CardDescription>
          </CardHeader>
          
          <CardContent className="p-6 space-y-6">
            {!showSheetSelector ? (
              <div className="space-y-6">
                <div className="text-center text-sm text-muted-foreground mb-4">
                  Sesión activa: {user?.email}
                </div>

                {permisos?.cargarExcel && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4" /> Cargar archivo Excel
                    </label>
                    <div className="border-2 border-dashed border-primary/30 rounded-lg p-8 text-center hover:border-primary/50 transition-colors">
                      <input type="file" accept=".xlsx,.xls" onChange={handleFileUpload} className="hidden" id="excel-upload" />
                      <label htmlFor="excel-upload" className="cursor-pointer">
                        <Upload className="w-10 h-10 mx-auto text-primary/60 mb-2" />
                        <p className="text-sm text-muted-foreground">Arrastra o haz clic para cargar</p>
                        <p className="text-xs text-muted-foreground mt-1">Archivo .xlsx con hojas RECURSOS y OBRAS-ACCIONES</p>
                      </label>
                    </div>
                  </div>
                )}

                {!permisos?.cargarExcel && (
                  <p className="text-center text-muted-foreground py-4">
                    Tu rol no permite cargar archivos. Contacta al administrador para que cargue el archivo Excel.
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-lg">Seleccionar hojas del Excel</h3>
                  <Button variant="ghost" size="icon" onClick={handleCancelSelection}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Hoja de RECURSOS (pagos mensuales)</label>
                    <Select value={selectedRecursos} onValueChange={setSelectedRecursos}>
                      <SelectTrigger><SelectValue placeholder="Selecciona..." /></SelectTrigger>
                      <SelectContent>
                        {sheetNames.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Hoja de OBRAS-ACCIONES (datos de obras)</label>
                    <Select value={selectedObras} onValueChange={setSelectedObras}>
                      <SelectTrigger><SelectValue placeholder="Selecciona..." /></SelectTrigger>
                      <SelectContent>
                        {sheetNames.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {/* Selector opcional de CONAGUA */}
                  <div className="p-3 rounded-lg border border-dashed bg-muted/30 space-y-3">
                    <div className="flex items-center gap-2">
                      <Checkbox 
                        id="include-conagua" 
                        checked={includeConagua} 
                        onCheckedChange={(checked) => setIncludeConagua(checked === true)}
                      />
                      <label htmlFor="include-conagua" className="text-sm font-medium flex items-center gap-2 cursor-pointer">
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
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Procesando...
                      </>
                    ) : (
                      <>
                        Procesar y Continuar
                        <ChevronRight className="w-4 h-4" />
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import type { Obra, ObraConagua, ResumenSupervisor, ResumenContratista, ResumenTipoObra, ResumenFinanciero, TipoObra, Modalidad, TipoTrabajo } from '@/types/obras';
import type { Localidad } from '@/data/localidades-mexquitic';
import { recalcularObra } from '@/lib/excel-processor';
import { safeParseStorageJSON } from '@/lib/validation';
import { convertirObraAConagua, upsertObraConagua, eliminarObraConaguaPorId } from '@/lib/obra-conagua-converter';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

const STORAGE_KEY = 'obrasAppData';

interface AppContextType {
  // Estado
  obras: Obra[];
  obrasConagua: ObraConagua[];
  excelLoaded: boolean;
  logoUrl: string | null;
  recursosAsignados: number;
  contratadoMunicipal: number;
  supervisores: string[];
  localidadesPersonalizadas: Localidad[];
  isLoadingData: boolean;
  
  // Acciones
  setObras: (obras: Obra[]) => void;
  setObrasConagua: (obras: ObraConagua[]) => void;
  setLogoUrl: (url: string | null) => void;
  setExcelLoaded: (loaded: boolean) => void;
  setRecursosAsignados: (value: number) => void;
  setContratadoMunicipal: (value: number) => void;
  updateObraAnticipo: (obraId: string, tieneAnticipo: boolean) => void;
  clearAllData: () => void;
  
  // CRUD para obras manuales
  agregarObra: (obra: Obra) => void;
  actualizarObra: (id: string, datos: Partial<Obra>) => void;
  eliminarObra: (id: string) => void;
  
  // Consecutivos de procedimiento
  obtenerSiguienteConsecutivo: (año?: number) => Promise<number>;
  registrarConsecutivo: (data: {
    año: number;
    consecutivo: number;
    obraId: string;
    modalidad: Modalidad;
    tipoTrabajo: TipoTrabajo;
    numeroProcedimiento: string;
    numeroContrato: string;
  }) => Promise<void>;
  verificarConsecutivoDisponible: (consecutivo: number, año?: number) => Promise<boolean>;
  
  // Supervisores
  agregarSupervisor: (nombre: string) => void;
  eliminarSupervisor: (nombre: string) => void;
  
  // Localidades personalizadas
  agregarLocalidad: (nombre: string) => void;
  eliminarLocalidad: (clave: string) => void;
  
  // Cálculos
  getResumenSupervisores: () => ResumenSupervisor[];
  getResumenContratistas: () => ResumenContratista[];
  getResumenTiposObra: () => ResumenTipoObra[];
  getResumenFinanciero: () => ResumenFinanciero;
  getObrasPorSupervisor: (supervisor: string) => Obra[];
  getObrasPorContratista: (contratista: string) => Obra[];
  getObrasPorTipo: (tipo: TipoObra) => Obra[];
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// ── Helper: sync a single obra to the DB ──
async function upsertObraDB(userId: string, obra: Obra) {
  try {
    await supabase.from('obras_data').upsert(
      { user_id: userId, obra_id: obra.id, obra_data: obra as any },
      { onConflict: 'user_id,obra_id' }
    );
  } catch (e) {
    console.error('Error upserting obra to DB:', e);
  }
}

async function deleteObraDB(userId: string, obraId: string) {
  try {
    await supabase.from('obras_data').delete().eq('user_id', userId).eq('obra_id', obraId);
  } catch (e) {
    console.error('Error deleting obra from DB:', e);
  }
}

async function upsertSettingsDB(userId: string, settings: {
  recursos_asignados: number;
  contratado_municipal: number;
  excel_loaded: boolean;
  supervisores: string[];
  obras_conagua: ObraConagua[];
  localidades_personalizadas?: Localidad[];
}) {
  try {
    const upsertData: any = {
      user_id: userId,
      recursos_asignados: settings.recursos_asignados,
      contratado_municipal: settings.contratado_municipal,
      excel_loaded: settings.excel_loaded,
      supervisores: settings.supervisores as any,
      obras_conagua: settings.obras_conagua as any,
    };
    if (settings.localidades_personalizadas) {
      upsertData.localidades_personalizadas = settings.localidades_personalizadas as any;
    }
    await supabase.from('app_settings').upsert(upsertData, { onConflict: 'user_id' });
  } catch (e) {
    console.error('Error upserting settings to DB:', e);
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [obras, setObrasState] = useState<Obra[]>([]);
  const [obrasConagua, setObrasConaguaState] = useState<ObraConagua[]>([]);
  const [excelLoaded, setExcelLoadedState] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [recursosAsignados, setRecursosAsignadosState] = useState<number>(0);
  const [contratadoMunicipal, setContratadoMunicipalState] = useState<number>(0);
  const [supervisores, setSupervisoresState] = useState<string[]>(['ARQ. FLOR', 'ARQ. ALAN', 'ING. RONALDO']);
  const [localidadesPersonalizadas, setLocalidadesPersonalizadasState] = useState<Localidad[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);

  // ── Load data from cloud (primary) or localStorage (fallback/migration) ──
  useEffect(() => {
    let cancelled = false;

    async function loadFromCloud(userId: string) {
      setIsLoadingData(true);
      try {
        // Fetch obras and settings in parallel
        const [obrasRes, settingsRes] = await Promise.all([
          supabase.from('obras_data').select('obra_id, obra_data').eq('user_id', userId),
          supabase.from('app_settings').select('*').eq('user_id', userId).maybeSingle(),
        ]);

        if (cancelled) return;

        const cloudObras: Obra[] = (obrasRes.data || []).map((row: any) => row.obra_data as Obra);
        const cloudSettings = settingsRes.data;

        // If cloud has data, use it
        if (cloudObras.length > 0 || cloudSettings) {
          if (cloudObras.length > 0) setObrasState(cloudObras);
          if (cloudSettings) {
            setRecursosAsignadosState(Number(cloudSettings.recursos_asignados) || 0);
            setContratadoMunicipalState(Number(cloudSettings.contratado_municipal) || 0);
            setExcelLoadedState(cloudSettings.excel_loaded ?? false);
            const sups = cloudSettings.supervisores as any;
            if (Array.isArray(sups) && sups.length > 0) setSupervisoresState(sups);
            const oc = cloudSettings.obras_conagua as any;
            if (Array.isArray(oc) && oc.length > 0) setObrasConaguaState(oc);
            const lp = (cloudSettings as any).localidades_personalizadas as any;
            if (Array.isArray(lp) && lp.length > 0) setLocalidadesPersonalizadasState(lp);
          }

          // Re-convert obrasConagua from obras to ensure all calculated fields are fresh
          if (cloudObras.length > 0) {
            const reconverted: ObraConagua[] = [];
            for (const obra of cloudObras) {
              const converted = convertirObraAConagua(obra);
              if (converted) reconverted.push(converted);
            }
            const ocStored = cloudSettings?.obras_conagua as any;
            const storedOnly = Array.isArray(ocStored) 
              ? ocStored.filter((o: any) => !cloudObras.some(co => co.id === o.id))
              : [];
            if (reconverted.length > 0 || storedOnly.length > 0) {
              setObrasConaguaState([...storedOnly, ...reconverted]);
            }
          }
        } else {
          // No cloud data → try migrating from localStorage
          const savedData = localStorage.getItem(STORAGE_KEY);
          if (savedData) {
            const validated = safeParseStorageJSON(savedData);
            if (validated) {
              if (validated.obras.length > 0) {
                setObrasState(validated.obras);
                // Migrate obras to cloud in background
                for (const obra of validated.obras) {
                  upsertObraDB(userId, obra);
                }
              }
              if (validated.obrasConagua.length > 0) setObrasConaguaState(validated.obrasConagua);
              if (validated.recursosAsignados > 0) setRecursosAsignadosState(validated.recursosAsignados);
              if (validated.contratadoMunicipal && validated.contratadoMunicipal > 0) setContratadoMunicipalState(validated.contratadoMunicipal);
              if (validated.excelLoaded) setExcelLoadedState(true);
              if (validated.supervisores && validated.supervisores.length > 0) setSupervisoresState(validated.supervisores);

              // Migrate settings to cloud
              upsertSettingsDB(userId, {
                recursos_asignados: validated.recursosAsignados || 0,
                contratado_municipal: validated.contratadoMunicipal || 0,
                excel_loaded: validated.excelLoaded || false,
                supervisores: validated.supervisores || ['ARQ. FLOR', 'ARQ. ALAN', 'ING. RONALDO'],
                obras_conagua: validated.obrasConagua || [],
              });
            }
          }
        }
      } catch (err) {
        console.error('Error loading from cloud, falling back to localStorage:', err);
        // Fallback to localStorage
        try {
          const savedData = localStorage.getItem(STORAGE_KEY);
          if (savedData) {
            const validated = safeParseStorageJSON(savedData);
            if (validated) {
              if (validated.obras.length > 0) setObrasState(validated.obras);
              if (validated.obrasConagua.length > 0) setObrasConaguaState(validated.obrasConagua);
              if (validated.recursosAsignados > 0) setRecursosAsignadosState(validated.recursosAsignados);
              if (validated.contratadoMunicipal && validated.contratadoMunicipal > 0) setContratadoMunicipalState(validated.contratadoMunicipal);
              if (validated.excelLoaded) setExcelLoadedState(true);
              if (validated.supervisores && validated.supervisores.length > 0) setSupervisoresState(validated.supervisores);
            }
          }
        } catch { /* ignore */ }
      } finally {
        if (!cancelled) {
          setIsInitialized(true);
          setIsLoadingData(false);
        }
      }
    }

    if (user?.id) {
      loadFromCloud(user.id);
    } else {
      // No user logged in → load from localStorage only
      try {
        const savedData = localStorage.getItem(STORAGE_KEY);
        if (savedData) {
          const validated = safeParseStorageJSON(savedData);
          if (validated) {
            if (validated.obras.length > 0) setObrasState(validated.obras);
            if (validated.obrasConagua.length > 0) setObrasConaguaState(validated.obrasConagua);
            if (validated.recursosAsignados > 0) setRecursosAsignadosState(validated.recursosAsignados);
            if (validated.contratadoMunicipal && validated.contratadoMunicipal > 0) setContratadoMunicipalState(validated.contratadoMunicipal);
            if (validated.excelLoaded) setExcelLoadedState(true);
            if (validated.supervisores && validated.supervisores.length > 0) setSupervisoresState(validated.supervisores);
          }
        }
      } catch { /* ignore */ }
      setIsInitialized(true);
      setIsLoadingData(false);
    }

    return () => { cancelled = true; };
  }, [user?.id]);

  // ── Auto-recalculate contratadoMunicipal from obras ──
  useEffect(() => {
    if (obras.length > 0 && isInitialized) {
      const total = obras.reduce((sum, o) => sum + (o.montoMunicipal || 0), 0);
      if (total !== contratadoMunicipal) {
        setContratadoMunicipalState(total);
      }
    }
  }, [obras, isInitialized]);

  // ── Save to localStorage as secondary cache ──
  useEffect(() => {
    if (!isInitialized) return;
    try {
      const dataToSave = { obras, obrasConagua, recursosAsignados, contratadoMunicipal, excelLoaded, supervisores, localidadesPersonalizadas };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
    } catch { /* ignore */ }
  }, [obras, obrasConagua, recursosAsignados, contratadoMunicipal, excelLoaded, supervisores, localidadesPersonalizadas, isInitialized]);

  // ── Sync settings to cloud when they change ──
  useEffect(() => {
    if (!isInitialized || !user?.id) return;
    upsertSettingsDB(user.id, {
      recursos_asignados: recursosAsignados,
      contratado_municipal: contratadoMunicipal,
      excel_loaded: excelLoaded,
      supervisores,
      obras_conagua: obrasConagua,
      localidades_personalizadas: localidadesPersonalizadas,
    });
  }, [recursosAsignados, contratadoMunicipal, excelLoaded, supervisores, obrasConagua, localidadesPersonalizadas, isInitialized, user?.id]);

  const clearAllData = useCallback(() => {
    setObrasState([]);
    setObrasConaguaState([]);
    setRecursosAsignadosState(0);
    setContratadoMunicipalState(0);
    setExcelLoadedState(false);
    setSupervisoresState(['ARQ. FLOR', 'ARQ. ALAN', 'ING. RONALDO']);
    localStorage.removeItem(STORAGE_KEY);
    // Clear cloud data
    if (user?.id) {
      supabase.from('obras_data').delete().eq('user_id', user.id).then(() => {});
      supabase.from('app_settings').delete().eq('user_id', user.id).then(() => {});
    }
  }, [user?.id]);

  const setContratadoMunicipal = useCallback((value: number) => {
    setContratadoMunicipalState(value);
  }, []);

  const setExcelLoaded = useCallback((loaded: boolean) => {
    setExcelLoadedState(loaded);
  }, []);

  const setRecursosAsignados = useCallback((value: number) => {
    setRecursosAsignadosState(value);
  }, []);

  const setObras = useCallback((newObras: Obra[]) => {
    setObrasState(newObras);
    // Batch upsert all obras to cloud
    if (user?.id) {
      for (const obra of newObras) {
        upsertObraDB(user.id, obra);
      }
    }
  }, [user?.id]);

  const setObrasConagua = useCallback((newObras: ObraConagua[]) => {
    setObrasConaguaState(newObras);
  }, []);

  const updateObraAnticipo = useCallback((obraId: string, tieneAnticipo: boolean) => {
    setObrasState(prev => {
      const updated = prev.map(obra => {
        if (obra.id === obraId) {
          const recalc = recalcularObra(obra, tieneAnticipo);
          if (user?.id) upsertObraDB(user.id, recalc);
          return recalc;
        }
        return obra;
      });
      return updated;
    });
  }, [user?.id]);

  // CRUD para obras manuales con sincronización CONAGUA
  const agregarObra = useCallback((obra: Obra) => {
    const nuevaObra = { ...obra, origen: 'manual' as const };
    setObrasState(prev => [...prev, nuevaObra]);
    
    // Sync to cloud
    if (user?.id) upsertObraDB(user.id, nuevaObra);
    
    // Sincronizar con obrasConagua si aplica
    if (nuevaObra.datosConagua?.aplicaConagua) {
      const obraConagua = convertirObraAConagua(nuevaObra);
      if (obraConagua) {
        setObrasConaguaState(prev => upsertObraConagua(prev, obraConagua));
      }
    }
    
    setExcelLoadedState(true);
  }, [user?.id]);

  const actualizarObra = useCallback((id: string, datos: Partial<Obra>) => {
    setObrasState(prev => {
      const nuevasObras = prev.map(obra => {
        if (obra.id === id && obra.origen === 'manual') {
          const obraActualizada = { ...obra, ...datos };
          
          // Sync to cloud
          if (user?.id) upsertObraDB(user.id, obraActualizada);
          
          // Sincronizar con obrasConagua
          if (obraActualizada.datosConagua?.aplicaConagua) {
            const obraConagua = convertirObraAConagua(obraActualizada);
            if (obraConagua) {
              setObrasConaguaState(prevConagua => upsertObraConagua(prevConagua, obraConagua));
            }
          } else {
            setObrasConaguaState(prevConagua => eliminarObraConaguaPorId(prevConagua, id));
          }
          
          return obraActualizada;
        }
        return obra;
      });
      return nuevasObras;
    });
  }, [user?.id]);

  const eliminarObra = useCallback((id: string) => {
    setObrasState(prev => {
      const filtered = prev.filter(obra => !(obra.id === id && obra.origen === 'manual'));
      return filtered.map((obra, index) => ({
        ...obra,
        numeroObra: String(index + 1)
      }));
    });
    setObrasConaguaState(prev => eliminarObraConaguaPorId(prev, id));
    
    // Delete from cloud
    if (user?.id) deleteObraDB(user.id, id);
  }, [user?.id]);

  const agregarSupervisor = useCallback((nombre: string) => {
    setSupervisoresState(prev => {
      if (prev.includes(nombre)) return prev;
      return [...prev, nombre];
    });
  }, []);

  const eliminarSupervisor = useCallback((nombre: string) => {
    setSupervisoresState(prev => prev.filter(s => s !== nombre));
  }, []);

  // Localidades personalizadas
  const agregarLocalidad = useCallback((nombre: string) => {
    setLocalidadesPersonalizadasState(prev => {
      if (prev.some(l => l.nombre === nombre)) return prev;
      const clave = `CUSTOM-${String(prev.length + 1).padStart(3, '0')}`;
      return [...prev, { clave, nombre, tipo: 'rural' as const }];
    });
  }, []);

  const eliminarLocalidad = useCallback((clave: string) => {
    setLocalidadesPersonalizadasState(prev => prev.filter(l => l.clave !== clave));
  }, []);

  const getResumenSupervisores = useCallback((): ResumenSupervisor[] => {
    const supervisorMap = new Map<string, ResumenSupervisor>();
    
    obras.forEach(obra => {
      const nombre = obra.supervisor || 'Sin asignar';
      const existing = supervisorMap.get(nombre);
      
      if (existing) {
        existing.obrasAsignadas += 1;
        existing.montoTotalContratado += obra.montoContratado;
        existing.montoPagado += obra.totalPagado;
        existing.saldo += obra.porPagar;
      } else {
        supervisorMap.set(nombre, {
          nombre,
          obrasAsignadas: 1,
          montoTotalContratado: obra.montoContratado,
          montoPagado: obra.totalPagado,
          saldo: obra.porPagar,
          porcentajeAvance: 0,
        });
      }
    });
    
    return Array.from(supervisorMap.values()).map(s => ({
      ...s,
      porcentajeAvance: s.montoTotalContratado > 0 
        ? (s.montoPagado / s.montoTotalContratado) * 100 
        : 0
    }));
  }, [obras]);

  const getResumenContratistas = useCallback((): ResumenContratista[] => {
    const contratistaMap = new Map<string, ResumenContratista>();
    
    obras.forEach(obra => {
      const nombre = obra.contratista || 'Sin asignar';
      const existing = contratistaMap.get(nombre);
      
      if (existing) {
        existing.contratosOtorgados += 1;
        existing.montoTotalContratado += obra.montoContratado;
        existing.montoPagado += obra.totalPagado;
        existing.saldo += obra.porPagar;
      } else {
        contratistaMap.set(nombre, {
          nombre,
          contratosOtorgados: 1,
          montoTotalContratado: obra.montoContratado,
          montoPagado: obra.totalPagado,
          saldo: obra.porPagar,
          porcentajeAvance: 0,
        });
      }
    });
    
    return Array.from(contratistaMap.values()).map(c => ({
      ...c,
      porcentajeAvance: c.montoTotalContratado > 0 
        ? (c.montoPagado / c.montoTotalContratado) * 100 
        : 0
    }));
  }, [obras]);

  const getResumenTiposObra = useCallback((): ResumenTipoObra[] => {
    const tipoMap = new Map<TipoObra, ResumenTipoObra>();
    
    obras.forEach(obra => {
      const tipo = obra.tipoObra;
      const existing = tipoMap.get(tipo);
      
      if (existing) {
        existing.cantidad += 1;
        existing.montoTotal += obra.montoTotal;
        existing.montoPagado += obra.totalPagado;
        existing.saldo += obra.porPagar;
      } else {
        tipoMap.set(tipo, {
          tipo,
          cantidad: 1,
          montoTotal: obra.montoTotal,
          montoPagado: obra.totalPagado,
          saldo: obra.porPagar,
          porcentajeAvance: 0,
        });
      }
    });
    
    return Array.from(tipoMap.values()).map(t => ({
      ...t,
      porcentajeAvance: t.montoTotal > 0 
        ? (t.montoPagado / t.montoTotal) * 100 
        : 0
    }));
  }, [obras]);

  const getResumenFinanciero = useCallback((): ResumenFinanciero => {
    const totales = obras.reduce((acc, obra) => ({
      presupuesto: acc.presupuesto + obra.montoTotal,
      pagado: acc.pagado + obra.totalPagado,
      federal: acc.federal + obra.montoFederal,
      estatal: acc.estatal + obra.montoEstatal,
      municipal: acc.municipal + obra.montoMunicipal,
      beneficiario: acc.beneficiario + obra.montoBeneficiario,
    }), { presupuesto: 0, pagado: 0, federal: 0, estatal: 0, municipal: 0, beneficiario: 0 });
    
    const porMes = obras.reduce((acc, obra) => ({
      enero: acc.enero + obra.pagosMensuales.enero,
      febrero: acc.febrero + obra.pagosMensuales.febrero,
      marzo: acc.marzo + obra.pagosMensuales.marzo,
      abril: acc.abril + obra.pagosMensuales.abril,
      mayo: acc.mayo + obra.pagosMensuales.mayo,
      junio: acc.junio + obra.pagosMensuales.junio,
      julio: acc.julio + obra.pagosMensuales.julio,
      agosto: acc.agosto + obra.pagosMensuales.agosto,
      septiembre: acc.septiembre + obra.pagosMensuales.septiembre,
      octubre: acc.octubre + obra.pagosMensuales.octubre,
      noviembre: acc.noviembre + obra.pagosMensuales.noviembre,
      diciembre: acc.diciembre + obra.pagosMensuales.diciembre,
    }), {
      enero: 0, febrero: 0, marzo: 0, abril: 0,
      mayo: 0, junio: 0, julio: 0, agosto: 0,
      septiembre: 0, octubre: 0, noviembre: 0, diciembre: 0
    });
    
    return {
      presupuestoTotal: totales.presupuesto,
      totalPagado: totales.pagado,
      disponible: totales.presupuesto - totales.pagado,
      porcentajeEjecucion: totales.presupuesto > 0 
        ? (totales.pagado / totales.presupuesto) * 100 
        : 0,
      porFuente: {
        federal: totales.federal,
        estatal: totales.estatal,
        municipal: totales.municipal,
        beneficiario: totales.beneficiario,
      },
      porMes,
    };
  }, [obras]);

  const getObrasPorSupervisor = useCallback((supervisor: string): Obra[] => {
    return obras.filter(o => o.supervisor === supervisor);
  }, [obras]);

  const getObrasPorContratista = useCallback((contratista: string): Obra[] => {
    return obras.filter(o => o.contratista === contratista);
  }, [obras]);

  const getObrasPorTipo = useCallback((tipo: TipoObra): Obra[] => {
    return obras.filter(o => o.tipoObra === tipo);
  }, [obras]);

  // Funciones para gestionar consecutivos de procedimiento
  const obtenerSiguienteConsecutivo = useCallback(async (año: number = new Date().getFullYear()): Promise<number> => {
    try {
      const { data, error } = await supabase
        .from('consecutivos_procedimiento')
        .select('consecutivo')
        .eq('anio', año)
        .order('consecutivo', { ascending: false })
        .limit(1);

      if (error) {
        console.error('Error al obtener consecutivo:', error);
        return 1;
      }

      if (!data || data.length === 0) {
        return 1;
      }

      return data[0].consecutivo + 1;
    } catch (err) {
      console.error('Error al obtener consecutivo:', err);
      return 1;
    }
  }, []);

  const registrarConsecutivo = useCallback(async (data: {
    año: number;
    consecutivo: number;
    obraId: string;
    modalidad: Modalidad;
    tipoTrabajo: TipoTrabajo;
    numeroProcedimiento: string;
    numeroContrato: string;
  }): Promise<void> => {
    try {
      const { error } = await supabase
        .from('consecutivos_procedimiento')
        .insert({
          anio: data.año,
          consecutivo: data.consecutivo,
          obra_id: data.obraId,
          modalidad: data.modalidad,
          tipo_trabajo: data.tipoTrabajo,
          numero_procedimiento: data.numeroProcedimiento,
          numero_contrato: data.numeroContrato,
        });

      if (error) {
        console.error('Error al registrar consecutivo:', error);
        throw error;
      }
    } catch (err) {
      console.error('Error al registrar consecutivo:', err);
      throw err;
    }
  }, []);

  const verificarConsecutivoDisponible = useCallback(async (consecutivo: number, año: number = new Date().getFullYear()): Promise<boolean> => {
    try {
      const { data, error } = await supabase
        .from('consecutivos_procedimiento')
        .select('id')
        .eq('anio', año)
        .eq('consecutivo', consecutivo)
        .limit(1);

      if (error) {
        console.error('Error al verificar consecutivo:', error);
        return false;
      }

      return !data || data.length === 0;
    } catch (err) {
      console.error('Error al verificar consecutivo:', err);
      return false;
    }
  }, []);

  return (
    <AppContext.Provider value={{
      obras,
      obrasConagua,
      excelLoaded,
      logoUrl,
      recursosAsignados,
      contratadoMunicipal,
      setObras,
      setObrasConagua,
      setLogoUrl,
      setExcelLoaded,
      setRecursosAsignados,
      setContratadoMunicipal,
      clearAllData,
      updateObraAnticipo,
      agregarObra,
      actualizarObra,
      eliminarObra,
      obtenerSiguienteConsecutivo,
      registrarConsecutivo,
      verificarConsecutivoDisponible,
      supervisores,
      localidadesPersonalizadas,
      agregarSupervisor,
      eliminarSupervisor,
      agregarLocalidad,
      eliminarLocalidad,
      getResumenSupervisores,
      getResumenContratistas,
      getResumenTiposObra,
      getResumenFinanciero,
      getObrasPorSupervisor,
      getObrasPorContratista,
      getObrasPorTipo,
      isLoadingData,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}

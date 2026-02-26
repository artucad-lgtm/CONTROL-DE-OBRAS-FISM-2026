import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Save, Plus, Trash2, Calculator, Building2, FileText, Landmark, Lock, CheckCircle2, XCircle, Banknote, Check, Info, AlertTriangle, MapPin } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Obra, TipoObra, Estimacion, PagosMensuales, Modalidad, TipoPersona, Fianza, DatosConagua, PagoMensualDetallado, TipoTrabajo, PagoRecurso, PagoComplementario } from '@/types/obras';
import { normalizarNombre, detectarTipoObra } from '@/lib/excel-processor';
import { generarNumeroProcedimiento, generarNumeroContrato } from '@/lib/generador-numeros';
import { LOCALIDADES_MEXQUITIC } from '@/data/localidades-mexquitic';
import { BANCOS_MEXICO_ORDENADOS } from '@/data/bancos-mexico';
import { validarRFC, formatearRFC, type ResultadoValidacionRFC } from '@/lib/rfc-validator';

interface FormularioObraProps {
  obraEditar?: Obra | null;
  onClose: () => void;
}

const TIPOS_OBRA: TipoObra[] = [
  'Agua Potable', 'Drenaje', 'Pavimentación Concreto', 'Pavimentación Asfalto',
  'Electrificación', 'Techados', 'Escuelas/Aulas', 'Baños/Sanitarios', 'Puentes', 'Otros'
];

const MODALIDADES: Modalidad[] = ['AD', 'IR', 'LP'];
const TIPOS_TRABAJO: TipoTrabajo[] = ['OP', 'ADQ'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'] as const;

// Catálogo de tipos de sociedad mexicanos (ordenado de más específico a menos)
const TIPOS_SOCIEDAD_CATALOGO = [
  { patron: /S\.?\s*A\.?\s*P\.?\s*I\.?\s*de\s*C\.?\s*V\.?$/i, siglas: 'S.A.P.I. de C.V.', nombre: 'Sociedad Anónima Promotora de Inversión de Capital Variable' },
  { patron: /S\.?\s*de\s*R\.?\s*L\.?\s*de\s*C\.?\s*V\.?$/i, siglas: 'S. de R.L. de C.V.', nombre: 'Sociedad de Responsabilidad Limitada de Capital Variable' },
  { patron: /S\.?\s*P\.?\s*R\.?\s*de\s*R\.?\s*L\.?$/i, siglas: 'S.P.R. de R.L.', nombre: 'Sociedad de Producción Rural de Responsabilidad Limitada' },
  { patron: /S\.?\s*A\.?\s*de\s*C\.?\s*V\.?$/i, siglas: 'S.A. de C.V.', nombre: 'Sociedad Anónima de Capital Variable' },
  { patron: /S\.?\s*en\s*C\.?\s*por\s*A\.?$/i, siglas: 'S. en C. por A.', nombre: 'Sociedad en Comandita por Acciones' },
  { patron: /S\.?\s*de\s*R\.?\s*L\.?$/i, siglas: 'S. de R.L.', nombre: 'Sociedad de Responsabilidad Limitada' },
  { patron: /S\.?\s*en\s*C\.?$/i, siglas: 'S. en C.', nombre: 'Sociedad en Comandita Simple' },
  { patron: /S\.?\s*A\.?\s*S\.?$/i, siglas: 'S.A.S.', nombre: 'Sociedad por Acciones Simplificada' },
  { patron: /S\.?\s*A\.?$/i, siglas: 'S.A.', nombre: 'Sociedad Anónima' },
  { patron: /S\.?\s*C\.?$/i, siglas: 'S.C.', nombre: 'Sociedad Civil' },
  { patron: /A\.?\s*C\.?$/i, siglas: 'A.C.', nombre: 'Asociación Civil' },
];

function detectarTipoSociedad(nombre: string): { siglas: string; nombre: string } | null {
  const nombreTrim = nombre.trim();
  for (const tipo of TIPOS_SOCIEDAD_CATALOGO) {
    if (tipo.patron.test(nombreTrim)) {
      return { siglas: tipo.siglas, nombre: tipo.nombre };
    }
  }
  return null;
}

const formatCurrency = (value: number) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(value);

const crearEstimacionVacia = (numero: number): Estimacion => ({
  numero, fechaInicio: '', fechaTermino: '', importe: 0, cincoPorMillar: 0, dosPorMillar: 0,
  amortizacion: 0, totalDeducciones: 0, totalAPagar: 0, aPagarContratista: 0, importeFactura: 0, numeroFactura: '', fecha: ''
});

const pagosMensualesVacios: PagosMensuales = {
  enero: 0, febrero: 0, marzo: 0, abril: 0, mayo: 0, junio: 0,
  julio: 0, agosto: 0, septiembre: 0, octubre: 0, noviembre: 0, diciembre: 0
};

const fianzaVacia: Fianza = { numero: '', fecha: '', monto: 0 };

const datosConaguaVacios: DatosConagua = {
  aplicaConagua: false, ahorroFederal: 0, ahorroEstatal: 0, ahorroMunicipal: 0, ahorroBeneficiario: 0, totalAhorro: 0,
  porcentajeFederal: 0, porcentajeEstatal: 0, porcentajeMunicipal: 0, porcentajeBeneficiario: 0,
  cincoPorMillarTotal: 0, cincoPorMillarFederal: 0, cincoPorMillarEstatal: 0, cincoPorMillarMunicipal: 0, cincoPorMillarBeneficiario: 0,
  dosPorMillarTotal: 0, dosPorMillarFederal: 0, dosPorMillarEstatal: 0, dosPorMillarMunicipal: 0, dosPorMillarBeneficiario: 0,
  anticipoTotal: 0, anticipoFederal: 0, anticipoEstatal: 0, anticipoMunicipal: 0, anticipoBeneficiario: 0,
  totalAPagarTotal: 0, totalAPagarFederal: 0, totalAPagarEstatal: 0, totalAPagarMunicipal: 0, totalAPagarBeneficiario: 0,
};

export function FormularioObra({ obraEditar, onClose }: FormularioObraProps) {
  const { obras, agregarObra, actualizarObra, obtenerSiguienteConsecutivo, registrarConsecutivo, verificarConsecutivoDisponible, supervisores, localidadesPersonalizadas, agregarLocalidad } = useApp();
  const { toast } = useToast();
  const isEditing = !!obraEditar;
  
  // Estado para validación de RFC
  const [rfcValidacion, setRfcValidacion] = useState<ResultadoValidacionRFC | null>(null);
  const [openSections, setOpenSections] = useState<string[]>(['seccion-1', 'seccion-4']);
  
  // Toggles para deducciones al millar
  const [aplicaCincoPorMillar, setAplicaCincoPorMillar] = useState(obraEditar?.aplicaCincoPorMillar !== false);
  const [aplicaDosPorMillar, setAplicaDosPorMillar] = useState(obraEditar?.aplicaDosPorMillar !== false);
  
  // Nueva localidad
  const [nuevaLocalidad, setNuevaLocalidad] = useState('');

  // Estado del formulario - Sección 1: Identificación y Procedimiento
  const [identificacion, setIdentificacion] = useState({
    numeroObra: obraEditar?.numeroObra || String(obras.length + 1),
    nombre: obraEditar?.nombre || '',
    localidad: obraEditar?.localidad || '',
    modalidad: obraEditar?.modalidad || '' as Modalidad | '',
    tipoTrabajo: obraEditar?.tipoTrabajo || '' as TipoTrabajo | '',
    numeroProcedimiento: obraEditar?.numeroProcedimiento || '',
    fechaProcedimiento: obraEditar?.fechaProcedimiento || '',
    descripcion: obraEditar?.descripcion || '',
    supervisor: obraEditar?.supervisor || '',
    tipoObra: obraEditar?.tipoObra || 'Otros' as TipoObra,
  });

  // Estado para el consecutivo generado
  const [consecutivoGenerado, setConsecutivoGenerado] = useState<number | null>(null);
  const [generandoNumeros, setGenerandoNumeros] = useState(false);

  // Sección 2: Montos Autorizados
  const [montosAutorizados, setMontosAutorizados] = useState({
    autorizadoFederal: obraEditar?.autorizadoFederal || 0,
    autorizadoEstatal: obraEditar?.autorizadoEstatal || 0,
    autorizadoMunicipal: obraEditar?.autorizadoMunicipal || 0,
    autorizadoBeneficiario: obraEditar?.autorizadoBeneficiario || 0,
    cargosRetenidosAdministrativos: obraEditar?.cargosRetenidosAdministrativos || 0,
  });

  // Sección 3: Oficio y Consejo
  const [oficioConsejo, setOficioConsejo] = useState({
    oficioAutorizacion: obraEditar?.oficioAutorizacion || '',
    fechaOficio: obraEditar?.fechaOficio || '',
    actaConsejo: obraEditar?.actaConsejo || '',
    fechaConsejo: obraEditar?.fechaConsejo || '',
  });

  // Sección 4: Montos Modificados
  const [montosModificados, setMontosModificados] = useState({
    montoFederal: obraEditar?.montoFederal || 0,
    montoEstatal: obraEditar?.montoEstatal || 0,
    montoMunicipal: obraEditar?.montoMunicipal || 0,
    montoBeneficiario: obraEditar?.montoBeneficiario || 0,
  });

  // Sección 5: Datos del Contrato
  const [datosContrato, setDatosContrato] = useState({
    numeroContrato: obraEditar?.numeroContrato || '',
    fechaContrato: obraEditar?.fechaContrato || '',
  });

  // Sección 6: Datos del Contratista
  const [datosContratista, setDatosContratista] = useState({
    contratista: obraEditar?.contratista || '',
    tipoPersona: obraEditar?.tipoPersona || '' as TipoPersona | '',
    reuc: obraEditar?.reuc || '',
    actaConstitutiva: obraEditar?.actaConstitutiva || '',
    rfc: obraEditar?.rfc || '',
    direccionContratista: obraEditar?.direccionContratista || '',
    giro: obraEditar?.giro || '',
    tipoSociedad: obraEditar?.tipoSociedad || '',
    correoContratista: obraEditar?.correoContratista || '',
    representanteLegal: obraEditar?.representanteLegal || '',
    cuentaBancaria: obraEditar?.cuentaBancaria || '',
    clabeInterbancaria: obraEditar?.clabeInterbancaria || '',
    banco: obraEditar?.banco || '',
  });

  // Sección 7: Montos Adjudicados
  const [montosAdjudicados, setMontosAdjudicados] = useState({
    montoAdjudicadoConIva: obraEditar?.montoAdjudicadoConIva || obraEditar?.montoContratado || 0,
  });

  // Sección 8: Ampliaciones
  const [ampliaciones, setAmpliaciones] = useState({
    ampliacionFederal: obraEditar?.ampliacionFederal || 0,
    ampliacionEstatal: obraEditar?.ampliacionEstatal || 0,
    ampliacionMunicipal: obraEditar?.ampliacionMunicipal || 0,
    ampliacionBeneficiario: obraEditar?.ampliacionBeneficiario || 0,
    ampliacionContratoConIva: obraEditar?.ampliacionContratoConIva || 0,
    convenioModificatorio: obraEditar?.convenioModificatorio || '',
    fechaConvenio: obraEditar?.fechaConvenio || '',
  });

  // Sección 11: Anticipo
  const [anticipo, setAnticipo] = useState({
    tieneAnticipo: obraEditar?.tieneAnticipo || false,
    montoAnticipo: obraEditar?.montoAnticipo || 0,
    anticipoFederal: obraEditar?.montoAnticipo && obraEditar?.granTotalFederal ? (obraEditar.granTotalFederal * 0.30) : 0,
    anticipoEstatal: obraEditar?.montoAnticipo && obraEditar?.granTotalEstatal ? (obraEditar.granTotalEstatal * 0.30) : 0,
    anticipoMunicipal: obraEditar?.montoAnticipo && obraEditar?.granTotalMunicipal ? (obraEditar.granTotalMunicipal * 0.30) : 0,
    anticipoBeneficiario: obraEditar?.montoAnticipo && obraEditar?.granTotalBeneficiarios ? (obraEditar.granTotalBeneficiarios * 0.30) : 0,
    numeroFacturaAnticipo: obraEditar?.numeroFacturaAnticipo || '',
    fechaFacturaAnticipo: obraEditar?.fechaFacturaAnticipo || '',
    totalAPagarAnticipo: obraEditar?.totalAPagarAnticipo || 0,
  });

  // Sección 12: Fechas del Proyecto
  const [fechasProyecto, setFechasProyecto] = useState({
    fechaInicio: obraEditar?.fechaInicio || '',
    fechaTermino: obraEditar?.fechaTermino || '',
  });

  // Sección 13: Fianzas
  const [fianzas, setFianzas] = useState({
    fianzaAnticipo: obraEditar?.fianzaAnticipo || { ...fianzaVacia },
    fianzaGarantia: obraEditar?.fianzaGarantia || { ...fianzaVacia },
    fianzaVicios: obraEditar?.fianzaVicios || { ...fianzaVacia },
  });

  // Sección 14: Estimaciones
  const [estimaciones, setEstimaciones] = useState<Estimacion[]>(obraEditar?.estimaciones || []);

  // Sección 15: CONAGUA
  const [datosConagua, setDatosConagua] = useState<DatosConagua>(obraEditar?.datosConagua || { ...datosConaguaVacios });

  // Sección 16: Recursos (Pagos Mensuales)
  const [pagosMensuales, setPagosMensuales] = useState<PagosMensuales>(obraEditar?.pagosMensuales || pagosMensualesVacios);

  // Estado para Control de Pagos de Recursos
  const [pagosRecursos, setPagosRecursos] = useState<PagoRecurso[]>(obraEditar?.pagosRecursos || []);

  // Datos adicionales legacy
  const [datosAdicionales, setDatosAdicionales] = useState({
    metaFisica: obraEditar?.metaFisica || 0,
    unidadMedida: obraEditar?.unidadMedida || '',
    modalidadEjecucion: obraEditar?.modalidadEjecucion || 'Contrato',
  });

  // ==========================================
  // CÁLCULOS AUTOMÁTICOS
  // ==========================================

  // Total Autorizado (Sección 2)
  const totalAutorizado = useMemo(() => 
    montosAutorizados.autorizadoFederal + montosAutorizados.autorizadoEstatal + 
    montosAutorizados.autorizadoMunicipal + montosAutorizados.autorizadoBeneficiario,
    [montosAutorizados]
  );

  // Total Modificado (Sección 4)
  const totalModificado = useMemo(() =>
    montosModificados.montoFederal + montosModificados.montoEstatal +
    montosModificados.montoMunicipal + montosModificados.montoBeneficiario,
    [montosModificados]
  );

  // Detectar recurso federal
  const tieneRecursoFederal = useMemo(() => montosModificados.montoFederal > 0, [montosModificados.montoFederal]);

  // IVA y Monto sin IVA (Sección 7)
  const iva = useMemo(() => montosAdjudicados.montoAdjudicadoConIva - (montosAdjudicados.montoAdjudicadoConIva / 1.16), [montosAdjudicados]);
  const montoAdjudicadoSinIva = useMemo(() => montosAdjudicados.montoAdjudicadoConIva / 1.16, [montosAdjudicados]);

  // Gran Totales (Sección 9)
  const granTotales = useMemo(() => ({
    granTotalFederal: montosModificados.montoFederal + (ampliaciones.ampliacionFederal || 0),
    granTotalEstatal: montosModificados.montoEstatal + (ampliaciones.ampliacionEstatal || 0),
    granTotalMunicipal: montosModificados.montoMunicipal + (ampliaciones.ampliacionMunicipal || 0),
    granTotalBeneficiarios: montosModificados.montoBeneficiario + (ampliaciones.ampliacionBeneficiario || 0),
  }), [montosModificados, ampliaciones]);

  const granTotalConAmpliacion = useMemo(() =>
    granTotales.granTotalFederal + granTotales.granTotalEstatal + 
    granTotales.granTotalMunicipal + granTotales.granTotalBeneficiarios,
    [granTotales]
  );

  // Número de días (Sección 12)
  const numeroDias = useMemo(() => {
    if (!fechasProyecto.fechaInicio || !fechasProyecto.fechaTermino) return 0;
    const inicio = new Date(fechasProyecto.fechaInicio);
    const termino = new Date(fechasProyecto.fechaTermino);
    return Math.ceil((termino.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24));
  }, [fechasProyecto]);

  // Deducciones totales (Sección 10 y 14) - Acumulado de Estimaciones
  const deduccionesTotales = useMemo(() => ({
    cincoPorMillarTotal: estimaciones.reduce((sum, e) => sum + e.cincoPorMillar, 0),
    dosPorMillarTotal: estimaciones.reduce((sum, e) => sum + e.dosPorMillar, 0),
    amortizacionTotal: estimaciones.reduce((sum, e) => sum + e.amortizacion, 0),
    totalPagado: estimaciones.reduce((sum, e) => sum + e.totalAPagar, 0),
  }), [estimaciones]);

  // Deducciones del Gran Total (Sección 10) - Calculado del Gran Total Sin IVA
  const deduccionesGranTotal = useMemo(() => {
    const granTotalSinIva = granTotalConAmpliacion / 1.16;
    return {
      granTotalSinIva,
      cincoPorMillar: aplicaCincoPorMillar ? granTotalSinIva * 0.005 : 0,
      dosPorMillar: aplicaDosPorMillar ? granTotalSinIva * 0.002 : 0,
    };
  }, [granTotalConAmpliacion, aplicaCincoPorMillar, aplicaDosPorMillar]);

  // Porcentaje de anticipo (para calcular amortización en estimaciones)
  const porcentajeAnticipo = useMemo(() => {
    if (!anticipo.tieneAnticipo || granTotalConAmpliacion === 0) return 0;
    return anticipo.montoAnticipo / granTotalConAmpliacion;
  }, [anticipo.tieneAnticipo, anticipo.montoAnticipo, granTotalConAmpliacion]);

  // Resumen de Pagos (Sección 16 - Control de Recursos)
  const resumenPagos = useMemo(() => {
    const totalAPagar = pagosRecursos.reduce((sum, p) => sum + p.monto, 0);
    const totalPagado = pagosRecursos.reduce((sum, p) => {
      const complementarios = (p.pagosComplementarios || []).reduce((s, c) => s + (c.montoPagado || 0), 0);
      return sum + (p.montoPagado || 0) + complementarios;
    }, 0);
    const pendiente = totalAPagar - totalPagado;
    const diferencia = granTotalConAmpliacion - totalAPagar;
    const obraLiquidada = Math.abs(pendiente) < 1;
    
    return { totalAPagar, totalPagado, pendiente, diferencia, obraLiquidada };
  }, [pagosRecursos, granTotalConAmpliacion]);

  // Porcentaje Pagado (Sección 17) - basado en pagos reales de Sección 16
  const porcentajePagado = useMemo(() => {
    const totalPagadoReal = pagosRecursos.length > 0 ? resumenPagos.totalPagado : deduccionesTotales.totalPagado;
    return granTotalConAmpliacion > 0 ? (totalPagadoReal / granTotalConAmpliacion) * 100 : 0;
  }, [pagosRecursos, resumenPagos, deduccionesTotales, granTotalConAmpliacion]);

  // Porcentajes de mezcla de recursos
  const porcentajesMezcla = useMemo(() => {
    if (granTotalConAmpliacion === 0) return { federal: 0, estatal: 0, municipal: 0, beneficiario: 0 };
    return {
      federal: granTotales.granTotalFederal / granTotalConAmpliacion,
      estatal: granTotales.granTotalEstatal / granTotalConAmpliacion,
      municipal: granTotales.granTotalMunicipal / granTotalConAmpliacion,
      beneficiario: granTotales.granTotalBeneficiarios / granTotalConAmpliacion,
    };
  }, [granTotales, granTotalConAmpliacion]);

  // Contar fuentes de financiamiento activas
  const fuentesActivas = useMemo(() => {
    const fuentes: { key: 'federal' | 'estatal' | 'municipal' | 'beneficiario'; label: 'Federal' | 'Estatal' | 'Municipal' | 'Beneficiario'; pct: number }[] = [];
    if (granTotales.granTotalFederal > 0) fuentes.push({ key: 'federal', label: 'Federal', pct: porcentajesMezcla.federal });
    if (granTotales.granTotalEstatal > 0) fuentes.push({ key: 'estatal', label: 'Estatal', pct: porcentajesMezcla.estatal });
    if (granTotales.granTotalMunicipal > 0) fuentes.push({ key: 'municipal', label: 'Municipal', pct: porcentajesMezcla.municipal });
    if (granTotales.granTotalBeneficiarios > 0) fuentes.push({ key: 'beneficiario', label: 'Beneficiario', pct: porcentajesMezcla.beneficiario });
    return fuentes;
  }, [granTotales, porcentajesMezcla]);

  // Cálculos CONAGUA (Sección 15) - usa porcentajesMezcla para las 4 fuentes
  useEffect(() => {
    if (!datosConagua.aplicaConagua) return;
    if (granTotalConAmpliacion === 0) return;

    const pF = porcentajesMezcla.federal;
    const pE = porcentajesMezcla.estatal;
    const pM = porcentajesMezcla.municipal;
    const pB = porcentajesMezcla.beneficiario;

    // Total a Pagar = Gran Total - 5 al millar - 2 al millar
    const totalAPagar = granTotalConAmpliacion - deduccionesGranTotal.cincoPorMillar - deduccionesGranTotal.dosPorMillar;

    setDatosConagua(prev => ({
      ...prev,
      ahorroFederal: (montosAutorizados.autorizadoFederal || 0) - montosModificados.montoFederal,
      ahorroEstatal: (montosAutorizados.autorizadoEstatal || 0) - montosModificados.montoEstatal,
      ahorroMunicipal: (montosAutorizados.autorizadoMunicipal || 0) - montosModificados.montoMunicipal,
      ahorroBeneficiario: (montosAutorizados.autorizadoBeneficiario || 0) - montosModificados.montoBeneficiario,
      totalAhorro: totalAutorizado - totalModificado,
      porcentajeFederal: pF * 100,
      porcentajeEstatal: pE * 100,
      porcentajeMunicipal: pM * 100,
      porcentajeBeneficiario: pB * 100,
      cincoPorMillarTotal: deduccionesGranTotal.cincoPorMillar,
      cincoPorMillarFederal: deduccionesGranTotal.cincoPorMillar * pF,
      cincoPorMillarEstatal: deduccionesGranTotal.cincoPorMillar * pE,
      cincoPorMillarMunicipal: deduccionesGranTotal.cincoPorMillar * pM,
      cincoPorMillarBeneficiario: deduccionesGranTotal.cincoPorMillar * pB,
      dosPorMillarTotal: deduccionesGranTotal.dosPorMillar,
      dosPorMillarFederal: deduccionesGranTotal.dosPorMillar * pF,
      dosPorMillarEstatal: deduccionesGranTotal.dosPorMillar * pE,
      dosPorMillarMunicipal: deduccionesGranTotal.dosPorMillar * pM,
      dosPorMillarBeneficiario: deduccionesGranTotal.dosPorMillar * pB,
      anticipoTotal: anticipo.montoAnticipo,
      anticipoFederal: anticipo.montoAnticipo * pF,
      anticipoEstatal: anticipo.montoAnticipo * pE,
      anticipoMunicipal: anticipo.montoAnticipo * pM,
      anticipoBeneficiario: anticipo.montoAnticipo * pB,
      totalAPagarTotal: totalAPagar,
      totalAPagarFederal: totalAPagar * pF,
      totalAPagarEstatal: totalAPagar * pE,
      totalAPagarMunicipal: totalAPagar * pM,
      totalAPagarBeneficiario: totalAPagar * pB,
    }));
  }, [datosConagua.aplicaConagua, montosModificados, montosAutorizados, totalAutorizado, totalModificado, deduccionesGranTotal, anticipo.montoAnticipo, granTotalConAmpliacion, porcentajesMezcla]);

  // Auto-detectar tipo de obra
  useEffect(() => {
    if (identificacion.nombre && !isEditing) {
      const tipoDetectado = detectarTipoObra(identificacion.nombre);
      if (tipoDetectado !== 'Otros') {
        setIdentificacion(prev => ({ ...prev, tipoObra: tipoDetectado }));
      }
    }
  }, [identificacion.nombre, isEditing]);

  // Auto-detectar tipo de sociedad del nombre del contratista
  useEffect(() => {
    if (datosContratista.contratista && datosContratista.tipoPersona !== 'FISICA') {
      const resultado = detectarTipoSociedad(datosContratista.contratista);
      if (resultado) {
        setDatosContratista(prev => ({
          ...prev,
          tipoSociedad: `${resultado.siglas} - ${resultado.nombre}`,
        }));
      }
    }
  }, [datosContratista.contratista, datosContratista.tipoPersona]);

  // Automatización para Persona Física - Campos automáticos
  useEffect(() => {
    if (datosContratista.tipoPersona === 'FISICA') {
      setDatosContratista(prev => ({
        ...prev,
        actaConstitutiva: 'N/A - No aplica para persona física',
        tipoSociedad: 'N/A',
        representanteLegal: prev.contratista || prev.representanteLegal,
      }));
    }
  }, [datosContratista.tipoPersona]);

  // Sincronizar representante legal con nombre del contratista si es persona física
  useEffect(() => {
    if (datosContratista.tipoPersona === 'FISICA' && datosContratista.contratista) {
      setDatosContratista(prev => ({
        ...prev,
        representanteLegal: prev.contratista,
      }));
    }
  }, [datosContratista.contratista, datosContratista.tipoPersona]);

  // Calcular anticipo automáticamente (30%) cuando se activa el checkbox
  useEffect(() => {
    if (anticipo.tieneAnticipo) {
      const anticipoFederal = granTotales.granTotalFederal * 0.30;
      const anticipoEstatal = granTotales.granTotalEstatal * 0.30;
      const anticipoMunicipal = granTotales.granTotalMunicipal * 0.30;
      const anticipoBeneficiario = granTotales.granTotalBeneficiarios * 0.30;
      const total = anticipoFederal + anticipoEstatal + anticipoMunicipal + anticipoBeneficiario;
      
      setAnticipo(prev => ({
        ...prev,
        anticipoFederal,
        anticipoEstatal,
        anticipoMunicipal,
        anticipoBeneficiario,
        montoAnticipo: total,
        totalAPagarAnticipo: total,
      }));
    } else {
      setAnticipo(prev => ({
        ...prev,
        anticipoFederal: 0,
        anticipoEstatal: 0,
        anticipoMunicipal: 0,
        anticipoBeneficiario: 0,
        montoAnticipo: 0,
        totalAPagarAnticipo: 0,
      }));
    }
  }, [anticipo.tieneAnticipo, granTotales.granTotalFederal, granTotales.granTotalEstatal, granTotales.granTotalMunicipal, granTotales.granTotalBeneficiarios]);

  // Generar registros de pagos automáticamente (con división por fuente)
  useEffect(() => {
    const pagosGenerados: PagoRecurso[] = [];
    const hayMezcla = fuentesActivas.length > 1;
    
    // Anticipo
    if (anticipo.tieneAnticipo && anticipo.montoAnticipo > 0) {
      if (hayMezcla) {
        fuentesActivas.forEach(fuente => {
          pagosGenerados.push({
            id: `anticipo-${fuente.key}`,
            tipo: 'anticipo',
            concepto: `Anticipo (30%) - ${fuente.label} (${(fuente.pct * 100).toFixed(1)}%)`,
            destinatario: 'Contratista',
            monto: anticipo.montoAnticipo * fuente.pct,
            montoPagado: 0,
            fechaPago: '',
            referenciaPago: '',
            pagado: false,
            fuenteRecurso: fuente.label,
          });
        });
      } else {
        pagosGenerados.push({
          id: 'anticipo',
          tipo: 'anticipo',
          concepto: 'Anticipo (30%)',
          destinatario: 'Contratista',
          monto: anticipo.montoAnticipo,
          montoPagado: 0,
          fechaPago: '',
          referenciaPago: '',
          pagado: false,
        });
      }
    }
    
    // Por cada estimación
    estimaciones.forEach((est) => {
      if (est.importe > 0) {
        if (hayMezcla) {
          fuentesActivas.forEach(fuente => {
            // Pago a contratista
            pagosGenerados.push({
              id: `est-${est.numero}-contratista-${fuente.key}`,
              tipo: 'estimacion_contratista',
              concepto: `Est. #${est.numero} Contratista - ${fuente.label} (${(fuente.pct * 100).toFixed(1)}%)`,
              destinatario: 'Contratista',
              monto: est.aPagarContratista * fuente.pct,
              montoPagado: 0,
              fechaPago: '',
              referenciaPago: '',
              pagado: false,
              estimacionNumero: est.numero,
              fuenteRecurso: fuente.label,
            });
            // 5 al millar
            if (aplicaCincoPorMillar) {
              pagosGenerados.push({
                id: `est-${est.numero}-5millar-${fuente.key}`,
                tipo: 'cinco_millar',
                concepto: `Est. #${est.numero} 5‰ - ${fuente.label}`,
                destinatario: 'Contraloría',
                monto: est.cincoPorMillar * fuente.pct,
                montoPagado: 0,
                fechaPago: '',
                referenciaPago: '',
                pagado: false,
                estimacionNumero: est.numero,
                fuenteRecurso: fuente.label,
              });
            }
            // 2 al millar
            if (aplicaDosPorMillar) {
              pagosGenerados.push({
                id: `est-${est.numero}-2millar-${fuente.key}`,
                tipo: 'dos_millar',
                concepto: `Est. #${est.numero} 2‰ - ${fuente.label}`,
                destinatario: 'CMIC',
                monto: est.dosPorMillar * fuente.pct,
                montoPagado: 0,
                fechaPago: '',
                referenciaPago: '',
                pagado: false,
                estimacionNumero: est.numero,
                fuenteRecurso: fuente.label,
              });
            }
          });
        } else {
          // Sin mezcla - comportamiento original
          pagosGenerados.push({
            id: `est-${est.numero}-contratista`,
            tipo: 'estimacion_contratista',
            concepto: `Est. #${est.numero} (Contratista)`,
            destinatario: 'Contratista',
            monto: est.aPagarContratista,
            montoPagado: 0,
            fechaPago: '',
            referenciaPago: '',
            pagado: false,
            estimacionNumero: est.numero,
          });
          if (aplicaCincoPorMillar) {
            pagosGenerados.push({
              id: `est-${est.numero}-5millar`,
              tipo: 'cinco_millar',
              concepto: `Est. #${est.numero} (5‰)`,
              destinatario: 'Contraloría',
              monto: est.cincoPorMillar,
              montoPagado: 0,
              fechaPago: '',
              referenciaPago: '',
              pagado: false,
              estimacionNumero: est.numero,
            });
          }
          if (aplicaDosPorMillar) {
            pagosGenerados.push({
              id: `est-${est.numero}-2millar`,
              tipo: 'dos_millar',
              concepto: `Est. #${est.numero} (2‰)`,
              destinatario: 'CMIC',
              monto: est.dosPorMillar,
              montoPagado: 0,
              fechaPago: '',
              referenciaPago: '',
              pagado: false,
              estimacionNumero: est.numero,
            });
          }
        }
      }
    });
    
    // Preservar datos de pagos existentes
    setPagosRecursos(prev => {
      return pagosGenerados.map(nuevo => {
        const existente = prev.find(p => p.id === nuevo.id);
        return existente ? { 
          ...nuevo, 
          montoPagado: existente.montoPagado || 0,
          fechaPago: existente.fechaPago, 
          referenciaPago: existente.referenciaPago, 
          pagado: existente.pagado,
          pagosComplementarios: existente.pagosComplementarios || [],
        } : nuevo;
      });
    });
  }, [anticipo.tieneAnticipo, anticipo.montoAnticipo, estimaciones, fuentesActivas, aplicaCincoPorMillar, aplicaDosPorMillar]);

  // Handler para cambio de RFC con validación
  const handleRfcChange = (valor: string) => {
    const rfcFormateado = formatearRFC(valor);
    setDatosContratista(prev => ({ ...prev, rfc: rfcFormateado }));
    
    if (rfcFormateado.length >= 12) {
      const resultado = validarRFC(rfcFormateado);
      setRfcValidacion(resultado);
      
      if (resultado.tipoDetectado && !datosContratista.tipoPersona) {
        setDatosContratista(prev => ({ 
          ...prev, 
          rfc: rfcFormateado,
          tipoPersona: resultado.tipoDetectado as TipoPersona,
        }));
      }
    } else {
      setRfcValidacion(null);
    }
  };

  // Auto-generar número de procedimiento y contrato (solo si NO hay recurso federal)
  useEffect(() => {
    const generarNumeros = async () => {
      if (!identificacion.modalidad || !identificacion.tipoTrabajo || isEditing || generandoNumeros) {
        return;
      }

      // Si tiene recurso federal, no auto-generar
      if (tieneRecursoFederal) {
        return;
      }

      if (consecutivoGenerado && identificacion.numeroProcedimiento) {
        return;
      }

      setGenerandoNumeros(true);
      try {
        const año = new Date().getFullYear();
        const consecutivo = await obtenerSiguienteConsecutivo(año);
        
        const numProcedimiento = generarNumeroProcedimiento(
          identificacion.modalidad as Modalidad,
          consecutivo,
          año
        );
        
        const numContrato = generarNumeroContrato(
          identificacion.modalidad as Modalidad,
          identificacion.tipoTrabajo as TipoTrabajo,
          consecutivo,
          año
        );

        setConsecutivoGenerado(consecutivo);
        setIdentificacion(prev => ({
          ...prev,
          numeroProcedimiento: numProcedimiento,
        }));
        setDatosContrato(prev => ({
          ...prev,
          numeroContrato: numContrato,
        }));

        toast({
          title: 'Números generados',
          description: `Procedimiento: ${numProcedimiento}`,
        });
      } catch (error) {
        console.error('Error al generar números:', error);
        toast({
          title: 'Error',
          description: 'No se pudieron generar los números automáticamente',
          variant: 'destructive',
        });
      } finally {
        setGenerandoNumeros(false);
      }
    };

    generarNumeros();
  }, [identificacion.modalidad, identificacion.tipoTrabajo, isEditing, obtenerSiguienteConsecutivo, toast, consecutivoGenerado, identificacion.numeroProcedimiento, generandoNumeros, tieneRecursoFederal]);

  // Limpiar números generados cuando se activa recurso federal
  useEffect(() => {
    if (tieneRecursoFederal && consecutivoGenerado && !isEditing) {
      setConsecutivoGenerado(null);
      setIdentificacion(prev => ({ ...prev, numeroProcedimiento: '' }));
      setDatosContrato(prev => ({ ...prev, numeroContrato: '' }));
    }
  }, [tieneRecursoFederal, consecutivoGenerado, isEditing]);

  // Calcular deducciones de estimación
  const calcularDeducciones = (importe: number): Partial<Estimacion> => {
    const base = importe / 1.16;
    const cincoPorMillar = aplicaCincoPorMillar ? base * 0.005 : 0;
    const dosPorMillar = aplicaDosPorMillar ? base * 0.002 : 0;
    const amortizacion = anticipo.tieneAnticipo ? (porcentajeAnticipo * importe) : 0;
    const totalDeducciones = cincoPorMillar + dosPorMillar + amortizacion;
    const importeFactura = importe - amortizacion;
    const totalAPagar = importeFactura - cincoPorMillar - dosPorMillar;
    const aPagarContratista = totalAPagar;
    return { amortizacion, cincoPorMillar, dosPorMillar, totalDeducciones, importeFactura, totalAPagar, aPagarContratista };
  };

  const agregarEstimacion = () => {
    if (estimaciones.length >= 10) {
      toast({ title: 'Límite alcanzado', description: 'Máximo 10 estimaciones por obra', variant: 'destructive' });
      return;
    }
    setEstimaciones([...estimaciones, crearEstimacionVacia(estimaciones.length + 1)]);
  };

  const actualizarEstimacion = (index: number, campo: keyof Estimacion, valor: any) => {
    setEstimaciones(prev => {
      const nuevas = [...prev];
      nuevas[index] = { ...nuevas[index], [campo]: valor };
      if (campo === 'importe') {
        nuevas[index] = { ...nuevas[index], ...calcularDeducciones(valor) };
      }
      return nuevas;
    });
  };

  // Recalcular todas las estimaciones cuando cambia el anticipo o los toggles de millar
  useEffect(() => {
    if (estimaciones.length > 0) {
      setEstimaciones(prev => prev.map(est => ({
        ...est,
        ...calcularDeducciones(est.importe)
      })));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anticipo.tieneAnticipo, porcentajeAnticipo, aplicaCincoPorMillar, aplicaDosPorMillar]);

  // Handler para actualizar un pago
  const actualizarPago = (id: string, campo: keyof PagoRecurso, valor: any) => {
    setPagosRecursos(prev => prev.map(pago => 
      pago.id === id ? { ...pago, [campo]: valor } : pago
    ));
  };

  // Handler para agregar pago complementario
  const agregarPagoComplementario = (pagoId: string) => {
    setPagosRecursos(prev => prev.map(pago => {
      if (pago.id === pagoId) {
        const complementarios = pago.pagosComplementarios || [];
        return { ...pago, pagosComplementarios: [...complementarios, { montoPagado: 0, fechaPago: '', referenciaPago: '' }] };
      }
      return pago;
    }));
  };

  // Handler para actualizar pago complementario
  const actualizarPagoComplementario = (pagoId: string, index: number, campo: keyof PagoComplementario, valor: any) => {
    setPagosRecursos(prev => prev.map(pago => {
      if (pago.id === pagoId && pago.pagosComplementarios) {
        const complementarios = [...pago.pagosComplementarios];
        complementarios[index] = { ...complementarios[index], [campo]: valor };
        return { ...pago, pagosComplementarios: complementarios };
      }
      return pago;
    }));
  };

  const eliminarEstimacion = (index: number) => {
    setEstimaciones(prev => prev.filter((_, i) => i !== index).map((e, i) => ({ ...e, numero: i + 1 })));
  };

  // Estado para tracking de obra creada
  const [obraCreada, setObraCreada] = useState<string | null>(obraEditar?.id || null);

  const construirObraData = (): Obra => {
    const montoContratado = montosAdjudicados.montoAdjudicadoConIva || totalModificado;
    // Usar pagos reales de Sección 16 si existen, si no fallback a deducciones de estimaciones
    const totalPagadoReal = pagosRecursos.length > 0 ? resumenPagos.totalPagado : deduccionesTotales.totalPagado;
    const porPagar = granTotalConAmpliacion - totalPagadoReal;
    const porcentajeFinanciero = granTotalConAmpliacion > 0 ? (totalPagadoReal / granTotalConAmpliacion) * 100 : 0;

    let estatus: 'En proceso' | 'Terminada' | 'Sin iniciar' = 'Sin iniciar';
    if (pagosRecursos.length > 0 && resumenPagos.obraLiquidada) estatus = 'Terminada';
    else if (porcentajeFinanciero >= 99.99) estatus = 'Terminada';
    else if (totalPagadoReal > 0) estatus = 'En proceso';

    return {
      id: obraCreada || `manual-${Date.now()}`,
      origen: 'manual',
      numeroObra: identificacion.numeroObra || `M-${Date.now().toString().slice(-6)}`,
      nombre: identificacion.nombre,
      nombreNormalizado: normalizarNombre(identificacion.nombre),
      localidad: identificacion.localidad,
      modalidad: identificacion.modalidad || undefined,
      tipoTrabajo: identificacion.tipoTrabajo || undefined,
      numeroProcedimiento: identificacion.numeroProcedimiento || undefined,
      fechaProcedimiento: identificacion.fechaProcedimiento || undefined,
      descripcion: identificacion.descripcion || undefined,
      supervisor: identificacion.supervisor,
      tipoObra: identificacion.tipoObra,
      autorizadoFederal: montosAutorizados.autorizadoFederal || undefined,
      autorizadoEstatal: montosAutorizados.autorizadoEstatal || undefined,
      autorizadoMunicipal: montosAutorizados.autorizadoMunicipal || undefined,
      autorizadoBeneficiario: montosAutorizados.autorizadoBeneficiario || undefined,
      totalAutorizado: totalAutorizado || undefined,
      cargosRetenidosAdministrativos: montosAutorizados.cargosRetenidosAdministrativos || undefined,
      oficioAutorizacion: oficioConsejo.oficioAutorizacion || undefined,
      fechaOficio: oficioConsejo.fechaOficio || undefined,
      actaConsejo: oficioConsejo.actaConsejo || undefined,
      fechaConsejo: oficioConsejo.fechaConsejo || undefined,
      montoFederal: montosModificados.montoFederal,
      montoEstatal: montosModificados.montoEstatal,
      montoMunicipal: montosModificados.montoMunicipal,
      montoBeneficiario: montosModificados.montoBeneficiario,
      montoTotal: totalModificado,
      numeroContrato: datosContrato.numeroContrato,
      fechaContrato: datosContrato.fechaContrato || undefined,
      contratista: datosContratista.contratista || 'Sin contratista',
      tipoPersona: datosContratista.tipoPersona || undefined,
      reuc: datosContratista.reuc || undefined,
      actaConstitutiva: datosContratista.actaConstitutiva || undefined,
      rfc: datosContratista.rfc || undefined,
      direccionContratista: datosContratista.direccionContratista || undefined,
      giro: datosContratista.giro || undefined,
      tipoSociedad: datosContratista.tipoSociedad || undefined,
      correoContratista: datosContratista.correoContratista || undefined,
      representanteLegal: datosContratista.representanteLegal || undefined,
      cuentaBancaria: datosContratista.cuentaBancaria || undefined,
      clabeInterbancaria: datosContratista.clabeInterbancaria || undefined,
      banco: datosContratista.banco || undefined,
      montoAdjudicadoConIva: montosAdjudicados.montoAdjudicadoConIva || undefined,
      iva: iva || undefined,
      montoAdjudicadoSinIva: montoAdjudicadoSinIva || undefined,
      montoContratado,
      ampliacionFederal: ampliaciones.ampliacionFederal || undefined,
      ampliacionEstatal: ampliaciones.ampliacionEstatal || undefined,
      ampliacionMunicipal: ampliaciones.ampliacionMunicipal || undefined,
      ampliacionBeneficiario: ampliaciones.ampliacionBeneficiario || undefined,
      ampliacionContratoConIva: ampliaciones.ampliacionContratoConIva || undefined,
      convenioModificatorio: ampliaciones.convenioModificatorio || undefined,
      fechaConvenio: ampliaciones.fechaConvenio || undefined,
      totalModificado,
      totalAmpliado: ampliaciones.ampliacionContratoConIva || 0,
      modificadoMunicipal: montosModificados.montoMunicipal,
      ampliadoMunicipal: ampliaciones.ampliacionMunicipal || 0,
      granTotalFederal: granTotales.granTotalFederal || undefined,
      granTotalEstatal: granTotales.granTotalEstatal || undefined,
      granTotalMunicipal: granTotales.granTotalMunicipal || undefined,
      granTotalBeneficiarios: granTotales.granTotalBeneficiarios || undefined,
      granTotalConAmpliacion: granTotalConAmpliacion || undefined,
      aplicaCincoPorMillar,
      aplicaDosPorMillar,
      cincoPorMillarTotal: deduccionesTotales.cincoPorMillarTotal,
      dosPorMillarTotal: deduccionesTotales.dosPorMillarTotal,
      amortizacionTotal: deduccionesTotales.amortizacionTotal,
      tieneAnticipo: anticipo.tieneAnticipo,
      montoAnticipo: anticipo.montoAnticipo,
      numeroFacturaAnticipo: anticipo.numeroFacturaAnticipo || undefined,
      fechaFacturaAnticipo: anticipo.fechaFacturaAnticipo || undefined,
      totalAPagarAnticipo: anticipo.totalAPagarAnticipo || undefined,
      saldoAnticipo: anticipo.montoAnticipo - deduccionesTotales.amortizacionTotal,
      fechaInicio: fechasProyecto.fechaInicio,
      fechaTermino: fechasProyecto.fechaTermino,
      numeroDias: numeroDias || undefined,
      fianzaAnticipo: fianzas.fianzaAnticipo.numero ? { ...fianzas.fianzaAnticipo, monto: anticipo.montoAnticipo } : undefined,
      fianzaGarantia: fianzas.fianzaGarantia.numero ? fianzas.fianzaGarantia : undefined,
      fianzaVicios: fianzas.fianzaVicios.numero ? fianzas.fianzaVicios : undefined,
      estimaciones,
      datosConagua: datosConagua.aplicaConagua ? datosConagua : undefined,
      pagosMensuales: (() => {
        const mesesKeys = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'] as const;
        if (pagosRecursos.length === 0) return pagosMensuales;
        const calc = { ...pagosMensualesVacios };
        pagosRecursos.forEach(p => {
          if (p.fechaPago) {
            const mesIdx = new Date(p.fechaPago).getMonth();
            calc[mesesKeys[mesIdx]] += (p.montoPagado || 0);
            (p.pagosComplementarios || []).forEach(comp => {
              if (comp.fechaPago) {
                calc[mesesKeys[new Date(comp.fechaPago).getMonth()]] += (comp.montoPagado || 0);
              }
            });
          }
        });
        return calc;
      })(),
      pagosRecursos: pagosRecursos.length > 0 ? pagosRecursos : undefined,
      totalPagado: totalPagadoReal,
      porPagar,
      porcentajeFinanciero,
      porcentajePagado,
      estatus,
      metaFisica: datosAdicionales.metaFisica,
      unidadMedida: datosAdicionales.unidadMedida,
      modalidadEjecucion: datosAdicionales.modalidadEjecucion,
    };
  };

  // Verificar y registrar consecutivo con protección contra duplicados
  const verificarYRegistrarConsecutivo = async (obraId: string) => {
    if (!consecutivoGenerado || !identificacion.modalidad || !identificacion.tipoTrabajo || tieneRecursoFederal) {
      return;
    }

    const año = new Date().getFullYear();
    let consecutivoFinal = consecutivoGenerado;
    let numProcFinal = identificacion.numeroProcedimiento;
    let numContratoFinal = datosContrato.numeroContrato;

    // Verificar que el consecutivo sigue disponible
    const disponible = await verificarConsecutivoDisponible(consecutivoFinal, año);
    
    if (!disponible) {
      // Obtener nuevo consecutivo
      consecutivoFinal = await obtenerSiguienteConsecutivo(año);
      numProcFinal = generarNumeroProcedimiento(
        identificacion.modalidad as Modalidad,
        consecutivoFinal,
        año
      );
      numContratoFinal = generarNumeroContrato(
        identificacion.modalidad as Modalidad,
        identificacion.tipoTrabajo as TipoTrabajo,
        consecutivoFinal,
        año
      );

      // Actualizar estado
      setConsecutivoGenerado(consecutivoFinal);
      setIdentificacion(prev => ({ ...prev, numeroProcedimiento: numProcFinal }));
      setDatosContrato(prev => ({ ...prev, numeroContrato: numContratoFinal }));

      toast({
        title: 'Consecutivo actualizado',
        description: `El consecutivo anterior ya fue usado. Nuevo: ${numProcFinal}`,
      });
    }

    try {
      await registrarConsecutivo({
        año,
        consecutivo: consecutivoFinal,
        obraId,
        modalidad: identificacion.modalidad as Modalidad,
        tipoTrabajo: identificacion.tipoTrabajo as TipoTrabajo,
        numeroProcedimiento: numProcFinal,
        numeroContrato: numContratoFinal,
      });
    } catch (error) {
      console.error('Error al registrar consecutivo:', error);
      toast({
        title: 'Error al registrar consecutivo',
        description: 'Hubo un conflicto. Intenta guardar de nuevo.',
        variant: 'destructive',
      });
    }
  };

  // Función para guardar sección progresivamente
  const guardarSeccion = async (seccionNombre: string) => {
    if (!identificacion.nombre.trim()) {
      toast({ title: 'Error', description: 'Ingresa al menos el nombre de la obra para guardar', variant: 'destructive' });
      return;
    }

    const obraData = construirObraData();
    
    if (obraCreada) {
      actualizarObra(obraData.id, obraData);
    } else {
      agregarObra(obraData);
      setObraCreada(obraData.id);
      await verificarYRegistrarConsecutivo(obraData.id);
    }
    
    toast({ title: 'Guardado', description: `${seccionNombre} guardada correctamente` });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!identificacion.nombre.trim()) {
      toast({ title: 'Error', description: 'El nombre de la obra es requerido', variant: 'destructive' });
      return;
    }
    if (!identificacion.localidad.trim()) {
      toast({ title: 'Error', description: 'La localidad es requerida', variant: 'destructive' });
      return;
    }
    if (!datosContratista.contratista.trim()) {
      toast({ title: 'Error', description: 'El contratista es requerido', variant: 'destructive' });
      return;
    }

    const obraData = construirObraData();

    if (obraCreada) {
      actualizarObra(obraData.id, obraData);
      toast({ title: 'Obra actualizada', description: 'Los cambios se guardaron correctamente' });
    } else {
      agregarObra(obraData);
      await verificarYRegistrarConsecutivo(obraData.id);
      toast({ title: 'Obra agregada', description: 'La obra se guardó correctamente' });
    }
    onClose();
  };

  // Lista de supervisores (dinámica del contexto + Otro)
  const supervisoresConOtro = useMemo(() => [...supervisores, 'Otro'], [supervisores]);

  // ==========================================
  // RENDERIZADO
  // ==========================================

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={onClose}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h2 className="text-2xl font-bold">{isEditing ? 'Editar Obra' : 'Nueva Obra'}</h2>
          <p className="text-muted-foreground">Captura manual completa - FISM 2026</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <Accordion type="multiple" value={openSections} onValueChange={setOpenSections} className="space-y-4">
          
          {/* ==========================================
              SECCIÓN 1: IDENTIFICACIÓN Y PROCEDIMIENTO
              ========================================== */}
          <AccordionItem value="seccion-1" className="border rounded-lg px-4">
            <AccordionTrigger className="text-lg font-semibold">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                1. Identificación y Procedimiento
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
                <div className="space-y-2">
                  <Label>NO.</Label>
                  <Input 
                    value={identificacion.numeroObra} 
                    readOnly 
                    disabled
                    className="bg-muted" 
                  />
                  <p className="text-xs text-muted-foreground">Generado automáticamente</p>
                </div>
                <div className="space-y-2 lg:col-span-3">
                  <Label>NOMBRE DE LA OBRA *</Label>
                  <Input value={identificacion.nombre} onChange={(e) => setIdentificacion({ ...identificacion, nombre: e.target.value })} placeholder="Construcción de red de agua potable..." required />
                </div>
                <div className="space-y-2">
                  <Label>LOCALIDAD *</Label>
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <Select value={identificacion.localidad} onValueChange={(v) => setIdentificacion({ ...identificacion, localidad: v })}>
                        <SelectTrigger><SelectValue placeholder="Buscar localidad..." /></SelectTrigger>
                        <SelectContent className="max-h-[300px]">
                          {LOCALIDADES_MEXQUITIC.map((loc) => (
                            <SelectItem key={loc.clave} value={loc.nombre}>
                              {loc.nombre}
                            </SelectItem>
                          ))}
                          {localidadesPersonalizadas.length > 0 && (
                            <>
                              <SelectItem key="separator" value="__separator__" disabled>── Personalizadas ──</SelectItem>
                              {localidadesPersonalizadas.map((loc) => (
                                <SelectItem key={loc.clave} value={loc.nombre}>
                                  📌 {loc.nombre}
                                </SelectItem>
                              ))}
                            </>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button type="button" variant="outline" size="icon" title="Agregar localidad">
                          <MapPin className="w-4 h-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-sm">
                        <DialogHeader>
                          <DialogTitle>Nueva Localidad</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-3">
                          <Input
                            placeholder="Nombre de la localidad..."
                            value={nuevaLocalidad}
                            onChange={(e) => setNuevaLocalidad(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && nuevaLocalidad.trim()) {
                                e.preventDefault();
                                agregarLocalidad(nuevaLocalidad.trim());
                                setIdentificacion(prev => ({ ...prev, localidad: nuevaLocalidad.trim() }));
                                setNuevaLocalidad('');
                                toast({ title: 'Localidad agregada', description: `"${nuevaLocalidad.trim()}" se guardó en el catálogo` });
                              }
                            }}
                          />
                          <Button
                            type="button"
                            onClick={() => {
                              if (nuevaLocalidad.trim()) {
                                agregarLocalidad(nuevaLocalidad.trim());
                                setIdentificacion(prev => ({ ...prev, localidad: nuevaLocalidad.trim() }));
                                setNuevaLocalidad('');
                                toast({ title: 'Localidad agregada' });
                              }
                            }}
                            className="w-full gap-2"
                          >
                            <Plus className="w-4 h-4" /> Agregar
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>MODALIDAD</Label>
                  <Select value={identificacion.modalidad} onValueChange={(v) => {
                    setIdentificacion({ ...identificacion, modalidad: v as Modalidad, numeroProcedimiento: '' });
                    setDatosContrato(prev => ({ ...prev, numeroContrato: '' }));
                    setConsecutivoGenerado(null);
                  }}>
                    <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                    <SelectContent>
                      {MODALIDADES.map((m) => (<SelectItem key={m} value={m}>{m === 'AD' ? 'Adjudicación Directa' : m === 'IR' ? 'Invitación Restringida' : 'Licitación Pública'}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>TIPO DE TRABAJO</Label>
                  <Select value={identificacion.tipoTrabajo} onValueChange={(v) => {
                    setIdentificacion({ ...identificacion, tipoTrabajo: v as TipoTrabajo, numeroProcedimiento: '' });
                    setDatosContrato(prev => ({ ...prev, numeroContrato: '' }));
                    setConsecutivoGenerado(null);
                  }}>
                    <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="OP">Obra Pública (OP)</SelectItem>
                      <SelectItem value="ADQ">Adquisición (ADQ)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-1">
                    NO. DE PROCEDIMIENTO
                    {!isEditing && !tieneRecursoFederal && <Lock className="w-3 h-3 text-muted-foreground" />}
                    {tieneRecursoFederal && <AlertTriangle className="w-3 h-3 text-amber-500" />}
                  </Label>
                  <Input 
                    value={identificacion.numeroProcedimiento} 
                    onChange={(e) => (isEditing || tieneRecursoFederal) && setIdentificacion({ ...identificacion, numeroProcedimiento: e.target.value })}
                    placeholder={tieneRecursoFederal ? "Captura manual (Recurso Federal)" : generandoNumeros ? "Generando..." : "Se genera automáticamente"}
                    readOnly={!isEditing && !tieneRecursoFederal}
                    className={!isEditing && !tieneRecursoFederal ? "bg-muted" : tieneRecursoFederal ? "border-amber-400" : ""}
                  />
                  {tieneRecursoFederal && (
                    <p className="text-xs text-amber-600 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      Recurso federal - Captura manual
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>FECHA</Label>
                  <Input type="date" value={identificacion.fechaProcedimiento} onChange={(e) => setIdentificacion({ ...identificacion, fechaProcedimiento: e.target.value })} />
                </div>
                <div className="space-y-2 lg:col-span-4">
                  <Label>DESCRIPCIÓN</Label>
                  <Textarea value={identificacion.descripcion} onChange={(e) => setIdentificacion({ ...identificacion, descripcion: e.target.value })} placeholder="Descripción detallada de la obra..." rows={2} />
                </div>
                <div className="space-y-2">
                  <Label>SUPERVISOR</Label>
                  <Select value={identificacion.supervisor || 'Otro'} onValueChange={(v) => setIdentificacion({ ...identificacion, supervisor: v === 'Otro' ? '' : v })}>
                    <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                    <SelectContent>{supervisoresConOtro.map((s) => (<SelectItem key={s} value={s}>{s}</SelectItem>))}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>TIPO DE OBRA</Label>
                  <Select value={identificacion.tipoObra} onValueChange={(v) => setIdentificacion({ ...identificacion, tipoObra: v as TipoObra })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{TIPOS_OBRA.map((t) => (<SelectItem key={t} value={t}>{t}</SelectItem>))}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex justify-end pt-4 border-t mt-4">
                <Button type="button" variant="secondary" size="sm" onClick={() => guardarSeccion('Identificación y Procedimiento')} className="gap-2">
                  <Save className="w-4 h-4" />
                  Guardar Sección
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* ==========================================
              SECCIÓN 2: MONTOS AUTORIZADOS
              ========================================== */}
          <AccordionItem value="seccion-2" className="border rounded-lg px-4">
            <AccordionTrigger className="text-lg font-semibold">
              <div className="flex items-center gap-2">
                <Landmark className="w-5 h-5 text-green-600" />
                2. Montos Autorizados
                <span className="ml-auto mr-4 text-sm font-normal text-muted-foreground">Total: {formatCurrency(totalAutorizado)}</span>
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
                <div className="space-y-2">
                  <Label>AUTORIZADO FEDERAL</Label>
                  <Input type="number" step="0.01" value={montosAutorizados.autorizadoFederal || ''} onChange={(e) => setMontosAutorizados({ ...montosAutorizados, autorizadoFederal: Number(e.target.value) })} placeholder="$0.00" />
                </div>
                <div className="space-y-2">
                  <Label>AUTORIZADO ESTATAL</Label>
                  <Input type="number" step="0.01" value={montosAutorizados.autorizadoEstatal || ''} onChange={(e) => setMontosAutorizados({ ...montosAutorizados, autorizadoEstatal: Number(e.target.value) })} placeholder="$0.00" />
                </div>
                <div className="space-y-2">
                  <Label>AUTORIZADO MUNICIPAL</Label>
                  <Input type="number" step="0.01" value={montosAutorizados.autorizadoMunicipal || ''} onChange={(e) => setMontosAutorizados({ ...montosAutorizados, autorizadoMunicipal: Number(e.target.value) })} placeholder="$0.00" />
                </div>
                <div className="space-y-2">
                  <Label>AUTORIZADO BENEFICIARIO</Label>
                  <Input type="number" step="0.01" value={montosAutorizados.autorizadoBeneficiario || ''} onChange={(e) => setMontosAutorizados({ ...montosAutorizados, autorizadoBeneficiario: Number(e.target.value) })} placeholder="$0.00" />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-1">TOTAL AUTORIZADO <Calculator className="w-3 h-3" /></Label>
                  <Input type="text" value={formatCurrency(totalAutorizado)} className="bg-muted font-medium" disabled />
                </div>
                <div className="space-y-2">
                  <Label>CARGOS RETENIDOS ADMINISTRATIVOS</Label>
                  <Input type="number" step="0.01" value={montosAutorizados.cargosRetenidosAdministrativos || ''} onChange={(e) => setMontosAutorizados({ ...montosAutorizados, cargosRetenidosAdministrativos: Number(e.target.value) })} placeholder="$0.00" />
                </div>
              </div>
              
              <div className="flex justify-end pt-4 border-t mt-4">
                <Button type="button" variant="secondary" size="sm" onClick={() => guardarSeccion('Montos Autorizados')} className="gap-2">
                  <Save className="w-4 h-4" />
                  Guardar Sección
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* ==========================================
              SECCIÓN 3: OFICIO Y CONSEJO
              ========================================== */}
          <AccordionItem value="seccion-3" className="border rounded-lg px-4">
            <AccordionTrigger className="text-lg font-semibold">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                3. Oficio de Autorización y Consejo
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
                <div className="space-y-2">
                  <Label>OFICIO DE AUTORIZACIÓN</Label>
                  <Input value={oficioConsejo.oficioAutorizacion} onChange={(e) => setOficioConsejo({ ...oficioConsejo, oficioAutorizacion: e.target.value })} placeholder="OF-001-2026" />
                </div>
                <div className="space-y-2">
                  <Label>FECHA</Label>
                  <Input type="date" value={oficioConsejo.fechaOficio} onChange={(e) => setOficioConsejo({ ...oficioConsejo, fechaOficio: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>ACTA DE CONSEJO</Label>
                  <Input value={oficioConsejo.actaConsejo} onChange={(e) => setOficioConsejo({ ...oficioConsejo, actaConsejo: e.target.value })} placeholder="ACTA-001" />
                </div>
                <div className="space-y-2">
                  <Label>FECHA</Label>
                  <Input type="date" value={oficioConsejo.fechaConsejo} onChange={(e) => setOficioConsejo({ ...oficioConsejo, fechaConsejo: e.target.value })} />
                </div>
              </div>
              <div className="flex justify-end pt-4 border-t mt-4">
                <Button type="button" variant="secondary" size="sm" onClick={() => guardarSeccion('Oficio de Autorización y Consejo')} className="gap-2">
                  <Save className="w-4 h-4" />
                  Guardar Sección
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* ==========================================
              SECCIÓN 4: MONTOS MODIFICADOS
              ========================================== */}
          <AccordionItem value="seccion-4" className="border rounded-lg px-4">
            <AccordionTrigger className="text-lg font-semibold">
              <div className="flex items-center gap-2">
                <Landmark className="w-5 h-5 text-orange-600" />
                4. Montos Modificados
                <span className="ml-auto mr-4 text-sm font-normal text-muted-foreground">Total: {formatCurrency(totalModificado)}</span>
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
                <div className="space-y-2">
                  <Label>MODIFICADO FEDERAL</Label>
                  <Input type="number" step="0.01" value={montosModificados.montoFederal || ''} onChange={(e) => setMontosModificados({ ...montosModificados, montoFederal: Number(e.target.value) })} placeholder="$0.00" />
                </div>
                <div className="space-y-2">
                  <Label>MODIFICADO ESTADO</Label>
                  <Input type="number" step="0.01" value={montosModificados.montoEstatal || ''} onChange={(e) => setMontosModificados({ ...montosModificados, montoEstatal: Number(e.target.value) })} placeholder="$0.00" />
                </div>
                <div className="space-y-2">
                  <Label>MODIFICADO MUNICIPAL</Label>
                  <Input type="number" step="0.01" value={montosModificados.montoMunicipal || ''} onChange={(e) => setMontosModificados({ ...montosModificados, montoMunicipal: Number(e.target.value) })} placeholder="$0.00" />
                </div>
                <div className="space-y-2">
                  <Label>AUTORIZADO BENEFICIARIO</Label>
                  <Input type="number" step="0.01" value={montosModificados.montoBeneficiario || ''} onChange={(e) => setMontosModificados({ ...montosModificados, montoBeneficiario: Number(e.target.value) })} placeholder="$0.00" />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-1">TOTAL MODIFICADO <Calculator className="w-3 h-3" /></Label>
                  <Input type="text" value={formatCurrency(totalModificado)} className="bg-muted font-medium" disabled />
                </div>
              </div>
              <div className="flex justify-end pt-4 border-t mt-4">
                <Button type="button" variant="secondary" size="sm" onClick={() => guardarSeccion('Montos Modificados')} className="gap-2">
                  <Save className="w-4 h-4" />
                  Guardar Sección
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* ==========================================
              SECCIÓN 5: DATOS DEL CONTRATO
              ========================================== */}
          <AccordionItem value="seccion-5" className="border rounded-lg px-4">
            <AccordionTrigger className="text-lg font-semibold">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-purple-600" />
                5. Datos del Contrato
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                <div className="space-y-2">
                  <Label className="flex items-center gap-1">
                    NO. DE CONTRATO
                    {!isEditing && !tieneRecursoFederal && <Lock className="w-3 h-3 text-muted-foreground" />}
                    {tieneRecursoFederal && <AlertTriangle className="w-3 h-3 text-amber-500" />}
                  </Label>
                  <Input 
                    value={datosContrato.numeroContrato} 
                    onChange={(e) => (isEditing || tieneRecursoFederal) && setDatosContrato({ ...datosContrato, numeroContrato: e.target.value })}
                    placeholder={tieneRecursoFederal ? "Captura manual (Recurso Federal)" : generandoNumeros ? "Generando..." : "Se genera automáticamente"}
                    readOnly={!isEditing && !tieneRecursoFederal}
                    className={!isEditing && !tieneRecursoFederal ? "bg-muted" : tieneRecursoFederal ? "border-amber-400" : ""}
                  />
                  {tieneRecursoFederal && (
                    <p className="text-xs text-amber-600 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      Recurso federal - Captura manual
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>FECHA</Label>
                  <Input type="date" value={datosContrato.fechaContrato} onChange={(e) => setDatosContrato({ ...datosContrato, fechaContrato: e.target.value })} />
                </div>
              </div>
              <div className="flex justify-end pt-4 border-t mt-4">
                <Button type="button" variant="secondary" size="sm" onClick={() => guardarSeccion('Datos del Contrato')} className="gap-2">
                  <Save className="w-4 h-4" />
                  Guardar Sección
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* ==========================================
              SECCIÓN 6: DATOS DEL CONTRATISTA
              ========================================== */}
          <AccordionItem value="seccion-6" className="border rounded-lg px-4">
            <AccordionTrigger className="text-lg font-semibold">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-cyan-600" />
                6. Datos del Contratista
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
                <div className="space-y-2 lg:col-span-2">
                  <Label>CONTRATISTA/PROVEEDOR *</Label>
                  <Input value={datosContratista.contratista} onChange={(e) => setDatosContratista({ ...datosContratista, contratista: e.target.value })} placeholder="Nombre del contratista" required />
                </div>
                <div className="space-y-2">
                  <Label>TIPO DE PERSONA</Label>
                  <Select value={datosContratista.tipoPersona} onValueChange={(v) => setDatosContratista({ ...datosContratista, tipoPersona: v as TipoPersona })}>
                    <SelectTrigger><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="FISICA">Física</SelectItem>
                      <SelectItem value="MORAL">Moral</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>REUC</Label>
                  <Input value={datosContratista.reuc} onChange={(e) => setDatosContratista({ ...datosContratista, reuc: e.target.value })} placeholder="REUC-001" />
                </div>
                <div className="space-y-2 lg:col-span-2">
                  <Label>ACTA CONSTITUTIVA (NÚMERO, FECHA, NOTARÍA)</Label>
                  <Input 
                    value={datosContratista.actaConstitutiva} 
                    onChange={(e) => setDatosContratista({ ...datosContratista, actaConstitutiva: e.target.value })} 
                    placeholder={datosContratista.tipoPersona === 'FISICA' ? 'N/A - No aplica para persona física' : 'No. 1234, 01/01/2020, Notaría 5'}
                    disabled={datosContratista.tipoPersona === 'FISICA'}
                    className={datosContratista.tipoPersona === 'FISICA' ? 'bg-muted' : ''}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    RFC
                    {rfcValidacion && (
                      rfcValidacion.valido ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <XCircle className="w-4 h-4 text-destructive" />
                      )
                    )}
                  </Label>
                  <div className="relative">
                    <Input 
                      value={datosContratista.rfc} 
                      onChange={(e) => handleRfcChange(e.target.value)} 
                      placeholder="XAXX010101000"
                      className={rfcValidacion ? (rfcValidacion.valido ? 'border-emerald-500 pr-8' : 'border-destructive pr-8') : ''}
                      maxLength={13}
                    />
                  </div>
                  {rfcValidacion && (
                    <p className={`text-xs ${rfcValidacion.valido ? 'text-emerald-600' : 'text-destructive'}`}>
                      {rfcValidacion.mensaje}
                    </p>
                  )}
                </div>
                <div className="space-y-2 lg:col-span-2">
                  <Label>DIRECCIÓN</Label>
                  <Input value={datosContratista.direccionContratista} onChange={(e) => setDatosContratista({ ...datosContratista, direccionContratista: e.target.value })} placeholder="Calle, número, colonia..." />
                </div>
                <div className="space-y-2">
                  <Label>GIRO</Label>
                  <Input value={datosContratista.giro} onChange={(e) => setDatosContratista({ ...datosContratista, giro: e.target.value })} placeholder="Construcción" />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-1">
                    TIPO DE SOCIEDAD
                    {datosContratista.tipoPersona !== 'FISICA' && datosContratista.tipoSociedad && datosContratista.tipoSociedad !== 'N/A' && (
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    )}
                  </Label>
                  <Input 
                    value={datosContratista.tipoSociedad} 
                    onChange={(e) => setDatosContratista({ ...datosContratista, tipoSociedad: e.target.value })} 
                    placeholder={datosContratista.tipoPersona === 'FISICA' ? 'N/A' : 'Se detecta automáticamente del nombre'}
                    disabled={datosContratista.tipoPersona === 'FISICA'}
                    className={datosContratista.tipoPersona === 'FISICA' ? 'bg-muted' : ''}
                  />
                  {datosContratista.tipoPersona !== 'FISICA' && !datosContratista.tipoSociedad && datosContratista.contratista && (
                    <p className="text-xs text-muted-foreground">No se detectó tipo de sociedad en el nombre</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>CORREO</Label>
                  <Input type="email" value={datosContratista.correoContratista} onChange={(e) => setDatosContratista({ ...datosContratista, correoContratista: e.target.value })} placeholder="correo@ejemplo.com" />
                </div>
                <div className="space-y-2">
                  <Label>REPRESENTANTE LEGAL {datosContratista.tipoPersona === 'FISICA' && <span className="text-xs text-muted-foreground">(igual al contratista)</span>}</Label>
                  <Input 
                    value={datosContratista.representanteLegal} 
                    onChange={(e) => setDatosContratista({ ...datosContratista, representanteLegal: e.target.value })} 
                    placeholder="Nombre del representante"
                    disabled={datosContratista.tipoPersona === 'FISICA'}
                    className={datosContratista.tipoPersona === 'FISICA' ? 'bg-muted' : ''}
                  />
                </div>
                <div className="space-y-2">
                  <Label>CUENTA BANCARIA</Label>
                  <Input value={datosContratista.cuentaBancaria} onChange={(e) => setDatosContratista({ ...datosContratista, cuentaBancaria: e.target.value })} placeholder="0123456789" />
                </div>
                <div className="space-y-2">
                  <Label>CLABE INTERBANCARIA</Label>
                  <Input value={datosContratista.clabeInterbancaria} onChange={(e) => setDatosContratista({ ...datosContratista, clabeInterbancaria: e.target.value })} placeholder="012345678901234567" maxLength={18} />
                </div>
                <div className="space-y-2">
                  <Label>BANCO</Label>
                  <Select value={datosContratista.banco} onValueChange={(v) => setDatosContratista({ ...datosContratista, banco: v })}>
                    <SelectTrigger><SelectValue placeholder="Seleccionar banco..." /></SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                      {BANCOS_MEXICO_ORDENADOS.map((banco) => (
                        <SelectItem key={banco.clave} value={banco.nombreCorto}>
                          {banco.nombreCorto} - {banco.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex justify-end pt-4 border-t mt-4">
                <Button type="button" variant="secondary" size="sm" onClick={() => guardarSeccion('Datos del Contratista')} className="gap-2">
                  <Save className="w-4 h-4" />
                  Guardar Sección
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* ==========================================
              SECCIÓN 7: MONTOS ADJUDICADOS
              ========================================== */}
          <AccordionItem value="seccion-7" className="border rounded-lg px-4">
            <AccordionTrigger className="text-lg font-semibold">
              <div className="flex items-center gap-2">
                <Landmark className="w-5 h-5 text-emerald-600" />
                7. Montos Adjudicados
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
                <div className="space-y-2">
                  <Label>MONTO ADJUDICADO (CON IVA)</Label>
                  <Input type="number" step="0.01" value={montosAdjudicados.montoAdjudicadoConIva || ''} onChange={(e) => setMontosAdjudicados({ ...montosAdjudicados, montoAdjudicadoConIva: Number(e.target.value) })} placeholder="$0.00" className="border-primary" />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-1">I.V.A. <Calculator className="w-3 h-3" /></Label>
                  <Input type="text" value={formatCurrency(iva)} className="bg-muted" disabled />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-1">MONTO ADJUDICADO (SIN IVA) <Calculator className="w-3 h-3" /></Label>
                  <Input type="text" value={formatCurrency(montoAdjudicadoSinIva)} className="bg-muted" disabled />
                </div>
              </div>
              <div className="flex justify-end pt-4 border-t mt-4">
                <Button type="button" variant="secondary" size="sm" onClick={() => guardarSeccion('Montos Adjudicados')} className="gap-2">
                  <Save className="w-4 h-4" />
                  Guardar Sección
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* ==========================================
              SECCIÓN 8: AMPLIACIONES
              ========================================== */}
          <AccordionItem value="seccion-8" className="border rounded-lg px-4">
            <AccordionTrigger className="text-lg font-semibold">
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-amber-600" />
                8. Ampliaciones
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
                <div className="space-y-2">
                  <Label>AMPLIACIÓN FEDERAL</Label>
                  <Input type="number" step="0.01" value={ampliaciones.ampliacionFederal || ''} onChange={(e) => setAmpliaciones({ ...ampliaciones, ampliacionFederal: Number(e.target.value) })} placeholder="$0.00" />
                </div>
                <div className="space-y-2">
                  <Label>AMPLIACIÓN ESTATAL</Label>
                  <Input type="number" step="0.01" value={ampliaciones.ampliacionEstatal || ''} onChange={(e) => setAmpliaciones({ ...ampliaciones, ampliacionEstatal: Number(e.target.value) })} placeholder="$0.00" />
                </div>
                <div className="space-y-2">
                  <Label>AMPLIACIÓN MUNICIPAL</Label>
                  <Input type="number" step="0.01" value={ampliaciones.ampliacionMunicipal || ''} onChange={(e) => setAmpliaciones({ ...ampliaciones, ampliacionMunicipal: Number(e.target.value) })} placeholder="$0.00" />
                </div>
                <div className="space-y-2">
                  <Label>AMPLIACIÓN BENEFICIARIO</Label>
                  <Input type="number" step="0.01" value={ampliaciones.ampliacionBeneficiario || ''} onChange={(e) => setAmpliaciones({ ...ampliaciones, ampliacionBeneficiario: Number(e.target.value) })} placeholder="$0.00" />
                </div>
                <div className="space-y-2">
                  <Label>AMPLIACIÓN DEL CONTRATO CON IVA</Label>
                  <Input type="number" step="0.01" value={ampliaciones.ampliacionContratoConIva || ''} onChange={(e) => setAmpliaciones({ ...ampliaciones, ampliacionContratoConIva: Number(e.target.value) })} placeholder="$0.00" />
                </div>
                <div className="space-y-2">
                  <Label>CONVENIO MODIFICATORIO</Label>
                  <Input value={ampliaciones.convenioModificatorio} onChange={(e) => setAmpliaciones({ ...ampliaciones, convenioModificatorio: e.target.value })} placeholder="CONV-001" />
                </div>
                <div className="space-y-2">
                  <Label>FECHA</Label>
                  <Input type="date" value={ampliaciones.fechaConvenio} onChange={(e) => setAmpliaciones({ ...ampliaciones, fechaConvenio: e.target.value })} />
                </div>
              </div>
              <div className="flex justify-end pt-4 border-t mt-4">
                <Button type="button" variant="secondary" size="sm" onClick={() => guardarSeccion('Ampliaciones')} className="gap-2">
                  <Save className="w-4 h-4" />
                  Guardar Sección
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* ==========================================
              SECCIÓN 9: GRAN TOTALES (Calculados)
              ========================================== */}
          <AccordionItem value="seccion-9" className="border rounded-lg px-4">
            <AccordionTrigger className="text-lg font-semibold">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-indigo-600" />
                9. Gran Totales (Calculados)
                <span className="ml-auto mr-4 text-sm font-normal text-muted-foreground">Gran Total: {formatCurrency(granTotalConAmpliacion)}</span>
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 pt-4">
                <div className="space-y-2">
                  <Label>GRAN TOTAL FEDERAL</Label>
                  <Input type="text" value={formatCurrency(granTotales.granTotalFederal)} className="bg-muted" disabled />
                </div>
                <div className="space-y-2">
                  <Label>GRAN TOTAL ESTATAL</Label>
                  <Input type="text" value={formatCurrency(granTotales.granTotalEstatal)} className="bg-muted" disabled />
                </div>
                <div className="space-y-2">
                  <Label>GRAN TOTAL MUNICIPAL</Label>
                  <Input type="text" value={formatCurrency(granTotales.granTotalMunicipal)} className="bg-muted" disabled />
                </div>
                <div className="space-y-2">
                  <Label>GRAN TOTAL BENEFICIARIOS</Label>
                  <Input type="text" value={formatCurrency(granTotales.granTotalBeneficiarios)} className="bg-muted" disabled />
                </div>
                <div className="space-y-2">
                  <Label className="font-semibold">GRAN TOTAL CON AMPLIACIÓN</Label>
                  <Input type="text" value={formatCurrency(granTotalConAmpliacion)} className="bg-primary/10 font-bold" disabled />
                </div>
              </div>
              <div className="flex justify-end pt-4 border-t mt-4">
                <Button type="button" variant="secondary" size="sm" onClick={() => guardarSeccion('Gran Totales')} className="gap-2">
                  <Save className="w-4 h-4" />
                  Guardar Sección
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* ==========================================
              SECCIÓN 10: DEDUCCIONES GENERALES
              ========================================== */}
          <AccordionItem value="seccion-10" className="border rounded-lg px-4">
            <AccordionTrigger className="text-lg font-semibold">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-red-600" />
                10. Deducciones Generales
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-6 pt-4">
                {/* Toggles para habilitar/deshabilitar */}
                <div className="flex flex-wrap gap-6 p-4 rounded-lg bg-muted/50 border">
                  <div className="flex items-center gap-3">
                    <Switch
                      id="switch-5millar"
                      checked={aplicaCincoPorMillar}
                      onCheckedChange={setAplicaCincoPorMillar}
                    />
                    <Label htmlFor="switch-5millar" className={`cursor-pointer ${!aplicaCincoPorMillar ? 'line-through text-muted-foreground' : ''}`}>
                      5 al Millar (Contraloría)
                    </Label>
                    {!aplicaCincoPorMillar && <Badge variant="outline" className="text-muted-foreground">Deshabilitado</Badge>}
                  </div>
                  <div className="flex items-center gap-3">
                    <Switch
                      id="switch-2millar"
                      checked={aplicaDosPorMillar}
                      onCheckedChange={setAplicaDosPorMillar}
                    />
                    <Label htmlFor="switch-2millar" className={`cursor-pointer ${!aplicaDosPorMillar ? 'line-through text-muted-foreground' : ''}`}>
                      2 al Millar (CMIC)
                    </Label>
                    {!aplicaDosPorMillar && <Badge variant="outline" className="text-muted-foreground">Deshabilitado</Badge>}
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-muted-foreground mb-3">Del Gran Total (Con Ampliación) - Calculado Automáticamente</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label className="flex items-center gap-1">GRAN TOTAL SIN IVA <Calculator className="w-3 h-3" /></Label>
                      <Input type="text" value={formatCurrency(deduccionesGranTotal.granTotalSinIva)} className="bg-primary/10 font-medium" disabled />
                    </div>
                    <div className={`space-y-2 ${!aplicaCincoPorMillar ? 'opacity-40' : ''}`}>
                      <Label className="flex items-center gap-1">5 AL MILLAR <Calculator className="w-3 h-3" /></Label>
                      <Input type="text" value={aplicaCincoPorMillar ? formatCurrency(deduccionesGranTotal.cincoPorMillar) : '$0.00 (Deshabilitado)'} className="bg-muted" disabled />
                    </div>
                    <div className={`space-y-2 ${!aplicaDosPorMillar ? 'opacity-40' : ''}`}>
                      <Label className="flex items-center gap-1">2 AL MILLAR <Calculator className="w-3 h-3" /></Label>
                      <Input type="text" value={aplicaDosPorMillar ? formatCurrency(deduccionesGranTotal.dosPorMillar) : '$0.00 (Deshabilitado)'} className="bg-muted" disabled />
                    </div>
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-muted-foreground mb-3">De Estimaciones (Acumulado)</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className={`space-y-2 ${!aplicaCincoPorMillar ? 'opacity-40' : ''}`}>
                      <Label>5 AL MILLAR (Total Estimaciones)</Label>
                      <Input type="text" value={formatCurrency(deduccionesTotales.cincoPorMillarTotal)} className="bg-muted" disabled />
                    </div>
                    <div className={`space-y-2 ${!aplicaDosPorMillar ? 'opacity-40' : ''}`}>
                      <Label>2 AL MILLAR (Total Estimaciones)</Label>
                      <Input type="text" value={formatCurrency(deduccionesTotales.dosPorMillarTotal)} className="bg-muted" disabled />
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex justify-end pt-4 border-t mt-4">
                <Button type="button" variant="secondary" size="sm" onClick={() => guardarSeccion('Deducciones Generales')} className="gap-2">
                  <Save className="w-4 h-4" />
                  Guardar Sección
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* ==========================================
              SECCIÓN 11: ANTICIPO
              ========================================== */}
          <AccordionItem value="seccion-11" className="border rounded-lg px-4">
            <AccordionTrigger className="text-lg font-semibold">
              <div className="flex items-center gap-2">
                <Landmark className="w-5 h-5 text-teal-600" />
                11. Anticipo
                {anticipo.tieneAnticipo && (
                  <span className="ml-auto mr-4 text-sm font-normal text-muted-foreground">Total: {formatCurrency(anticipo.montoAnticipo)}</span>
                )}
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-4 pt-4">
                <div className="flex items-center gap-2">
                  <Checkbox id="tieneAnticipo" checked={anticipo.tieneAnticipo} onCheckedChange={(checked) => setAnticipo(prev => ({ ...prev, tieneAnticipo: checked === true }))} />
                  <Label htmlFor="tieneAnticipo" className="cursor-pointer">La obra tiene anticipo (30% del Gran Total)</Label>
                </div>
                {anticipo.tieneAnticipo && (
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-semibold text-muted-foreground mb-3">Desglose por Aportación (30% Calculado)</h4>
                      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        <div className="space-y-2">
                          <Label className="flex items-center gap-1">ANTICIPO FEDERAL <Calculator className="w-3 h-3" /></Label>
                          <Input type="text" value={formatCurrency(anticipo.anticipoFederal || 0)} className="bg-muted text-sm" disabled />
                        </div>
                        <div className="space-y-2">
                          <Label className="flex items-center gap-1">ANTICIPO ESTATAL <Calculator className="w-3 h-3" /></Label>
                          <Input type="text" value={formatCurrency(anticipo.anticipoEstatal || 0)} className="bg-muted text-sm" disabled />
                        </div>
                        <div className="space-y-2">
                          <Label className="flex items-center gap-1">ANTICIPO MUNICIPAL <Calculator className="w-3 h-3" /></Label>
                          <Input type="text" value={formatCurrency(anticipo.anticipoMunicipal || 0)} className="bg-muted text-sm" disabled />
                        </div>
                        <div className="space-y-2">
                          <Label className="flex items-center gap-1">ANTICIPO BENEFICIARIO <Calculator className="w-3 h-3" /></Label>
                          <Input type="text" value={formatCurrency(anticipo.anticipoBeneficiario || 0)} className="bg-muted text-sm" disabled />
                        </div>
                        <div className="space-y-2">
                          <Label className="font-semibold flex items-center gap-1">ANTICIPO TOTAL <Calculator className="w-3 h-3" /></Label>
                          <Input type="text" value={formatCurrency(anticipo.montoAnticipo)} className="bg-primary/10 font-bold" disabled />
                        </div>
                      </div>
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-muted-foreground mb-3">Datos de Factura</h4>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label>NO. DE FACTURA</Label>
                          <Input value={anticipo.numeroFacturaAnticipo} onChange={(e) => setAnticipo(prev => ({ ...prev, numeroFacturaAnticipo: e.target.value }))} placeholder="FACT-ANT-001" />
                        </div>
                        <div className="space-y-2">
                          <Label>FECHA</Label>
                          <Input type="date" value={anticipo.fechaFacturaAnticipo} onChange={(e) => setAnticipo(prev => ({ ...prev, fechaFacturaAnticipo: e.target.value }))} />
                        </div>
                        <div className="space-y-2">
                          <Label className="flex items-center gap-1">TOTAL A PAGAR ANTICIPO <Calculator className="w-3 h-3" /></Label>
                          <Input type="text" value={formatCurrency(anticipo.totalAPagarAnticipo || 0)} className="bg-muted font-medium" disabled />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex justify-end pt-4 border-t mt-4">
                <Button type="button" variant="secondary" size="sm" onClick={() => guardarSeccion('Anticipo')} className="gap-2">
                  <Save className="w-4 h-4" />
                  Guardar Sección
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* ==========================================
              SECCIÓN 12: FECHAS DEL PROYECTO
              ========================================== */}
          <AccordionItem value="seccion-12" className="border rounded-lg px-4">
            <AccordionTrigger className="text-lg font-semibold">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-pink-600" />
                12. Fechas del Proyecto
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
                <div className="space-y-2">
                  <Label>FECHA INICIO</Label>
                  <Input type="date" value={fechasProyecto.fechaInicio} onChange={(e) => setFechasProyecto({ ...fechasProyecto, fechaInicio: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>FECHA TÉRMINO</Label>
                  <Input type="date" value={fechasProyecto.fechaTermino} onChange={(e) => setFechasProyecto({ ...fechasProyecto, fechaTermino: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-1">NÚMERO DE DÍAS <Calculator className="w-3 h-3" /></Label>
                  <Input type="text" value={numeroDias > 0 ? `${numeroDias} días` : '-'} className="bg-muted" disabled />
                </div>
              </div>
              <div className="flex justify-end pt-4 border-t mt-4">
                <Button type="button" variant="secondary" size="sm" onClick={() => guardarSeccion('Fechas del Proyecto')} className="gap-2">
                  <Save className="w-4 h-4" />
                  Guardar Sección
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* ==========================================
              SECCIÓN 13: FIANZAS
              ========================================== */}
          <AccordionItem value="seccion-13" className="border rounded-lg px-4">
            <AccordionTrigger className="text-lg font-semibold">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-violet-600" />
                13. Fianzas
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-6 pt-4">
                <div className={`space-y-2 ${!anticipo.tieneAnticipo ? 'opacity-50' : ''}`}>
                  <Label className="text-base font-medium">Fianza de Anticipo</Label>
                  {!anticipo.tieneAnticipo && (
                    <p className="text-xs text-muted-foreground">Habilita el anticipo en la Sección 11 para capturar esta fianza</p>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <Label className="text-xs">Número de Fianza</Label>
                      <Input disabled={!anticipo.tieneAnticipo} placeholder="Número de Fianza" value={fianzas.fianzaAnticipo.numero} onChange={(e) => setFianzas({ ...fianzas, fianzaAnticipo: { ...fianzas.fianzaAnticipo, numero: e.target.value } })} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Fecha</Label>
                      <Input disabled={!anticipo.tieneAnticipo} type="date" value={fianzas.fianzaAnticipo.fecha} onChange={(e) => setFianzas({ ...fianzas, fianzaAnticipo: { ...fianzas.fianzaAnticipo, fecha: e.target.value } })} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Monto: {formatCurrency(anticipo.montoAnticipo)}</Label>
                      <Input disabled type="text" value={formatCurrency(anticipo.montoAnticipo)} className="bg-muted" />
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-base font-medium">Fianza de Garantía</Label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <Label className="text-xs">Número de Fianza</Label>
                      <Input placeholder="Número de Fianza" value={fianzas.fianzaGarantia.numero} onChange={(e) => setFianzas({ ...fianzas, fianzaGarantia: { ...fianzas.fianzaGarantia, numero: e.target.value } })} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Fecha</Label>
                      <Input type="date" value={fianzas.fianzaGarantia.fecha} onChange={(e) => setFianzas({ ...fianzas, fianzaGarantia: { ...fianzas.fianzaGarantia, fecha: e.target.value } })} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Monto {fianzas.fianzaGarantia.monto > 0 ? `(${formatCurrency(fianzas.fianzaGarantia.monto)})` : ''}</Label>
                      <Input type="number" step="0.01" placeholder="$0.00" value={fianzas.fianzaGarantia.monto || ''} onChange={(e) => setFianzas({ ...fianzas, fianzaGarantia: { ...fianzas.fianzaGarantia, monto: Number(e.target.value) } })} />
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-base font-medium">Fianza de Vicios Ocultos</Label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <Label className="text-xs">Número de Fianza</Label>
                      <Input placeholder="Número de Fianza" value={fianzas.fianzaVicios.numero} onChange={(e) => setFianzas({ ...fianzas, fianzaVicios: { ...fianzas.fianzaVicios, numero: e.target.value } })} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Fecha</Label>
                      <Input type="date" value={fianzas.fianzaVicios.fecha} onChange={(e) => setFianzas({ ...fianzas, fianzaVicios: { ...fianzas.fianzaVicios, fecha: e.target.value } })} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Monto {fianzas.fianzaVicios.monto > 0 ? `(${formatCurrency(fianzas.fianzaVicios.monto)})` : ''}</Label>
                      <Input type="number" step="0.01" placeholder="$0.00" value={fianzas.fianzaVicios.monto || ''} onChange={(e) => setFianzas({ ...fianzas, fianzaVicios: { ...fianzas.fianzaVicios, monto: Number(e.target.value) } })} />
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex justify-end pt-4 border-t mt-4">
                <Button type="button" variant="secondary" size="sm" onClick={() => guardarSeccion('Fianzas')} className="gap-2">
                  <Save className="w-4 h-4" />
                  Guardar Sección
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* ==========================================
              SECCIÓN 14: ESTIMACIONES (1-10)
              ========================================== */}
          <AccordionItem value="seccion-14" className="border rounded-lg px-4">
            <AccordionTrigger className="text-lg font-semibold">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-sky-600" />
                14. Estimaciones ({estimaciones.length}/10)
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-4 pt-4">
                <Button type="button" variant="outline" onClick={agregarEstimacion} className="gap-2">
                  <Plus className="w-4 h-4" />Agregar Estimación
                </Button>
                {estimaciones.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No hay estimaciones. Haz clic en "Agregar Estimación" para comenzar.</p>
                ) : (
                  <div className="space-y-4">
                    {estimaciones.map((est, index) => (
                      <Card key={index} className="border-l-4 border-l-primary">
                        <CardHeader className="pb-2">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-base">Estimación #{est.numero}</CardTitle>
                            <Button type="button" variant="ghost" size="icon" onClick={() => eliminarEstimacion(index)} className="text-destructive hover:text-destructive">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                            <div className="space-y-1">
                              <Label className="text-xs">INICIO</Label>
                              <Input type="date" value={est.fechaInicio} onChange={(e) => actualizarEstimacion(index, 'fechaInicio', e.target.value)} className="h-8 text-sm" />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">TÉRMINO</Label>
                              <Input type="date" value={est.fechaTermino} onChange={(e) => actualizarEstimacion(index, 'fechaTermino', e.target.value)} className="h-8 text-sm" />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">IMPORTE CON IVA *</Label>
                              <Input type="number" step="0.01" value={est.importe || ''} onChange={(e) => actualizarEstimacion(index, 'importe', Number(e.target.value))} className="h-8 text-sm" placeholder="$0.00" />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs flex items-center gap-1">5‰ <Calculator className="w-3 h-3" /></Label>
                              <Input type="text" value={formatCurrency(est.cincoPorMillar)} className="h-8 text-sm bg-muted" disabled />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs flex items-center gap-1">2‰ <Calculator className="w-3 h-3" /></Label>
                              <Input type="text" value={formatCurrency(est.dosPorMillar)} className="h-8 text-sm bg-muted" disabled />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs flex items-center gap-1">
                                AMORTIZACIÓN 
                                {anticipo.tieneAnticipo && <Calculator className="w-3 h-3" />}
                              </Label>
                              <Input 
                                type="text" 
                                value={formatCurrency(est.amortizacion)} 
                                className={`h-8 text-sm ${anticipo.tieneAnticipo ? 'bg-muted' : ''}`} 
                                disabled={anticipo.tieneAnticipo}
                                title={anticipo.tieneAnticipo ? `${(porcentajeAnticipo * 100).toFixed(2)}% del importe` : 'Sin anticipo'}
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">TOTAL DEDUCCIONES</Label>
                              <Input type="text" value={formatCurrency(est.totalDeducciones)} className="h-8 text-sm bg-muted" disabled />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">TOTAL A PAGAR</Label>
                              <Input type="text" value={formatCurrency(est.totalAPagar)} className="h-8 text-sm bg-primary/10 font-medium" disabled />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">IMPORTE FACTURA</Label>
                              <Input type="text" value={formatCurrency(est.importeFactura)} className="h-8 text-sm bg-muted" disabled />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">NO. FACTURA</Label>
                              <Input type="text" value={est.numeroFactura} onChange={(e) => actualizarEstimacion(index, 'numeroFactura', e.target.value)} className="h-8 text-sm" placeholder="FACT-001" />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">FECHA</Label>
                              <Input type="date" value={est.fecha} onChange={(e) => actualizarEstimacion(index, 'fecha', e.target.value)} className="h-8 text-sm" />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex justify-end pt-4 border-t mt-4">
                <Button type="button" variant="secondary" size="sm" onClick={() => guardarSeccion('Estimaciones')} className="gap-2">
                  <Save className="w-4 h-4" />
                  Guardar Sección
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* ==========================================
              SECCIÓN 15: CONAGUA (Toggle opcional)
              ========================================== */}
          <AccordionItem value="seccion-15" className="border rounded-lg px-4">
            <AccordionTrigger className="text-lg font-semibold">
              <div className="flex items-center gap-2">
                <Landmark className="w-5 h-5 text-blue-700" />
                15. CONAGUA (Opcional)
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-6 pt-4">
                <div className="flex items-center gap-3 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
                  <Switch checked={datosConagua.aplicaConagua} onCheckedChange={(checked) => setDatosConagua({ ...datosConagua, aplicaConagua: checked })} />
                  <Label className="cursor-pointer font-medium">Esta obra tiene recursos CONAGUA (Federal)</Label>
                </div>
                {datosConagua.aplicaConagua && (
                  <>
                    <div className={`grid grid-cols-${fuentesActivas.length} gap-4`}>
                      {fuentesActivas.map(f => (
                        <div key={f.key} className="space-y-2">
                          <Label>% {f.label.toUpperCase()}</Label>
                          <Input type="text" value={`${(f.pct * 100).toFixed(2)}%`} className="bg-muted" disabled />
                        </div>
                      ))}
                    </div>
                    <div className="space-y-2">
                      <Label className="text-base font-medium">Ahorros (Autorizado - Modificado)</Label>
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        <div className="space-y-1"><Label className="text-xs">FEDERAL</Label><Input type="text" value={formatCurrency(datosConagua.ahorroFederal)} className="bg-muted text-sm" disabled /></div>
                        <div className="space-y-1"><Label className="text-xs">ESTATAL</Label><Input type="text" value={formatCurrency(datosConagua.ahorroEstatal)} className="bg-muted text-sm" disabled /></div>
                        <div className="space-y-1"><Label className="text-xs">MUNICIPAL</Label><Input type="text" value={formatCurrency(datosConagua.ahorroMunicipal)} className="bg-muted text-sm" disabled /></div>
                        <div className="space-y-1"><Label className="text-xs">BENEFICIARIO</Label><Input type="text" value={formatCurrency(datosConagua.ahorroBeneficiario)} className="bg-muted text-sm" disabled /></div>
                        <div className="space-y-1"><Label className="text-xs font-semibold">TOTAL AHORRO</Label><Input type="text" value={formatCurrency(datosConagua.totalAhorro)} className="bg-primary/10 text-sm font-medium" disabled /></div>
                      </div>
                    </div>
                    {/* 5 AL MILLAR - dinámico por fuentes activas */}
                    <div className="space-y-2">
                      <Label className="text-base font-medium">5 AL MILLAR</Label>
                      <div className={`grid grid-cols-${fuentesActivas.length + 1} gap-4`}>
                        <div className="space-y-1"><Label className="text-xs">TOTAL</Label><Input type="text" value={formatCurrency(datosConagua.cincoPorMillarTotal)} className="bg-muted text-sm" disabled /></div>
                        {fuentesActivas.map(f => {
                          const val = datosConagua[`cincoPorMillar${f.label}` as keyof DatosConagua] as number;
                          return <div key={f.key} className="space-y-1"><Label className="text-xs">{f.label.toUpperCase()}</Label><Input type="text" value={formatCurrency(val || 0)} className="bg-muted text-sm" disabled /></div>;
                        })}
                      </div>
                    </div>
                    {/* 2 AL MILLAR - dinámico por fuentes activas */}
                    <div className="space-y-2">
                      <Label className="text-base font-medium">2 AL MILLAR</Label>
                      <div className={`grid grid-cols-${fuentesActivas.length + 1} gap-4`}>
                        <div className="space-y-1"><Label className="text-xs">TOTAL</Label><Input type="text" value={formatCurrency(datosConagua.dosPorMillarTotal)} className="bg-muted text-sm" disabled /></div>
                        {fuentesActivas.map(f => {
                          const val = datosConagua[`dosPorMillar${f.label}` as keyof DatosConagua] as number;
                          return <div key={f.key} className="space-y-1"><Label className="text-xs">{f.label.toUpperCase()}</Label><Input type="text" value={formatCurrency(val || 0)} className="bg-muted text-sm" disabled /></div>;
                        })}
                      </div>
                    </div>
                    {/* ANTICIPO - dinámico por fuentes activas */}
                    <div className="space-y-2">
                      <Label className="text-base font-medium">ANTICIPO</Label>
                      <div className={`grid grid-cols-${fuentesActivas.length + 1} gap-4`}>
                        <div className="space-y-1"><Label className="text-xs">TOTAL</Label><Input type="text" value={formatCurrency(datosConagua.anticipoTotal)} className="bg-muted text-sm" disabled /></div>
                        {fuentesActivas.map(f => {
                          const val = datosConagua[`anticipo${f.label}` as keyof DatosConagua] as number;
                          return <div key={f.key} className="space-y-1"><Label className="text-xs">{f.label.toUpperCase()}</Label><Input type="text" value={formatCurrency(val || 0)} className="bg-muted text-sm" disabled /></div>;
                        })}
                      </div>
                    </div>
                    {/* TOTAL A PAGAR - dinámico por fuentes activas */}
                    <div className="space-y-2">
                      <Label className="text-base font-medium">TOTAL A PAGAR (Gran Total - 5‰ - 2‰)</Label>
                      <div className={`grid grid-cols-${fuentesActivas.length + 1} gap-4`}>
                        <div className="space-y-1"><Label className="text-xs">TOTAL</Label><Input type="text" value={formatCurrency(datosConagua.totalAPagarTotal)} className="bg-muted text-sm font-medium" disabled /></div>
                        {fuentesActivas.map(f => {
                          const val = datosConagua[`totalAPagar${f.label}` as keyof DatosConagua] as number;
                          return <div key={f.key} className="space-y-1"><Label className="text-xs">{f.label.toUpperCase()}</Label><Input type="text" value={formatCurrency(val || 0)} className="bg-muted text-sm" disabled /></div>;
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>
              <div className="flex justify-end pt-4 border-t mt-4">
                <Button type="button" variant="secondary" size="sm" onClick={() => guardarSeccion('CONAGUA')} className="gap-2">
                  <Save className="w-4 h-4" />
                  Guardar Sección
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* ==========================================
              SECCIÓN 16: CONTROL DE RECURSOS Y PAGOS
              ========================================== */}
          <AccordionItem value="seccion-16" className="border rounded-lg px-4 border-primary/30">
            <AccordionTrigger className="text-lg font-semibold">
              <div className="flex items-center gap-2">
                <Banknote className="w-5 h-5 text-emerald-600" />
                16. Control de Recursos y Pagos
                {resumenPagos.obraLiquidada && (
                  <span className="ml-2 text-xs bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full">LIQUIDADA</span>
                )}
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-6 pt-4">
                {/* Resumen de Recursos */}
                <div className="p-4 bg-gradient-to-r from-primary/5 to-primary/10 rounded-lg border">
                  <h4 className="text-sm font-semibold mb-3">RESUMEN DE RECURSOS</h4>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Gran Total con Ampliación</Label>
                      <p className="text-lg font-bold">{formatCurrency(granTotalConAmpliacion)}</p>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Total a Pagar</Label>
                      <p className="text-lg font-semibold">{formatCurrency(resumenPagos.totalAPagar)}</p>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Total Pagado</Label>
                      <p className="text-lg font-semibold text-emerald-600">{formatCurrency(resumenPagos.totalPagado)}</p>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Pendiente</Label>
                      <p className={`text-lg font-semibold ${resumenPagos.pendiente > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {formatCurrency(resumenPagos.pendiente)}
                        {resumenPagos.pendiente > 0 && ' ⚠️'}
                      </p>
                    </div>
                  </div>
                  {fuentesActivas.length > 1 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {fuentesActivas.map(f => (
                        <Badge key={f.key} variant="outline" className={
                          f.key === 'federal' ? 'bg-blue-50 text-blue-700 border-blue-300' :
                          f.key === 'estatal' ? 'bg-green-50 text-green-700 border-green-300' :
                          f.key === 'municipal' ? 'bg-orange-50 text-orange-700 border-orange-300' :
                          'bg-purple-50 text-purple-700 border-purple-300'
                        }>
                          {f.label}: {(f.pct * 100).toFixed(1)}%
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                {/* Tabla de Pagos */}
                {pagosRecursos.length > 0 ? (
                  <div className="space-y-4">
                    {/* Anticipo */}
                    {pagosRecursos.filter(p => p.tipo === 'anticipo').length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-sm font-semibold text-muted-foreground border-b pb-1">ANTICIPO</h4>
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b bg-muted/50">
                                <th className="text-left py-2 px-2">Concepto</th>
                                {fuentesActivas.length > 1 && <th className="text-left py-2 px-2">Fuente</th>}
                                <th className="text-left py-2 px-2">Destinatario</th>
                                <th className="text-right py-2 px-2">A Pagar</th>
                                <th className="text-right py-2 px-2">Pagado</th>
                                <th className="text-left py-2 px-2">Fecha</th>
                                <th className="text-left py-2 px-2">Referencia</th>
                              </tr>
                            </thead>
                            <tbody>
                              {pagosRecursos.filter(p => p.tipo === 'anticipo').map((pago) => {
                                const totalComplementarios = (pago.pagosComplementarios || []).reduce((s, c) => s + (c.montoPagado || 0), 0);
                                const totalPagadoPago = (pago.montoPagado || 0) + totalComplementarios;
                                const necesitaComplemento = pago.montoPagado > 0 && totalPagadoPago < pago.monto - 0.01;
                                return (
                                  <React.Fragment key={pago.id}>
                                    <tr className="border-b hover:bg-muted/50">
                                      <td className="py-2 px-2 font-medium">{pago.fuenteRecurso ? `Anticipo (30%)` : pago.concepto}</td>
                                      {fuentesActivas.length > 1 && (
                                        <td className="py-2 px-2">
                                          {pago.fuenteRecurso && (
                                            <Badge variant="outline" className={
                                              pago.fuenteRecurso === 'Federal' ? 'bg-blue-50 text-blue-700 border-blue-300' :
                                              pago.fuenteRecurso === 'Estatal' ? 'bg-green-50 text-green-700 border-green-300' :
                                              pago.fuenteRecurso === 'Municipal' ? 'bg-orange-50 text-orange-700 border-orange-300' :
                                              'bg-purple-50 text-purple-700 border-purple-300'
                                            }>
                                              {pago.fuenteRecurso}
                                            </Badge>
                                          )}
                                        </td>
                                      )}
                                      <td className="py-2 px-2">{pago.destinatario}</td>
                                      <td className="py-2 px-2 text-right font-medium">{formatCurrency(pago.monto)}</td>
                                      <td className="py-2 px-2">
                                        <Input type="number" step="0.01" value={pago.montoPagado || ''} onChange={(e) => actualizarPago(pago.id, 'montoPagado', Number(e.target.value))} placeholder="$0.00" className="h-7 text-xs w-28 text-right" />
                                      </td>
                                      <td className="py-2 px-2">
                                        <Input type="date" value={pago.fechaPago} onChange={(e) => actualizarPago(pago.id, 'fechaPago', e.target.value)} className="h-7 text-xs w-32" />
                                      </td>
                                      <td className="py-2 px-2">
                                        <div className="flex gap-1">
                                          <Input type="text" value={pago.referenciaPago} onChange={(e) => actualizarPago(pago.id, 'referenciaPago', e.target.value)} placeholder="No. transferencia" className="h-7 text-xs w-28" />
                                          {necesitaComplemento && (
                                            <Button type="button" variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => agregarPagoComplementario(pago.id)} title="Agregar pago complementario">
                                              <Plus className="w-3 h-3" />
                                            </Button>
                                          )}
                                        </div>
                                      </td>
                                    </tr>
                                    {(pago.pagosComplementarios || []).map((comp, ci) => (
                                      <tr key={`${pago.id}-comp-${ci}`} className="border-b bg-amber-50/50">
                                        <td className="py-1 px-2 text-xs text-muted-foreground pl-6" colSpan={fuentesActivas.length > 1 ? 3 : 2}>↳ Pago complementario #{ci + 1}</td>
                                        <td className="py-1 px-2 text-right text-xs text-muted-foreground">{formatCurrency(pago.monto - (pago.montoPagado || 0) - (pago.pagosComplementarios || []).slice(0, ci).reduce((s, c) => s + (c.montoPagado || 0), 0))}</td>
                                        <td className="py-1 px-2"><Input type="number" step="0.01" value={comp.montoPagado || ''} onChange={(e) => actualizarPagoComplementario(pago.id, ci, 'montoPagado', Number(e.target.value))} placeholder="$0.00" className="h-6 text-xs w-28 text-right" /></td>
                                        <td className="py-1 px-2"><Input type="date" value={comp.fechaPago} onChange={(e) => actualizarPagoComplementario(pago.id, ci, 'fechaPago', e.target.value)} className="h-6 text-xs w-32" /></td>
                                        <td className="py-1 px-2"><Input type="text" value={comp.referenciaPago} onChange={(e) => actualizarPagoComplementario(pago.id, ci, 'referenciaPago', e.target.value)} placeholder="Ref." className="h-6 text-xs w-28" /></td>
                                      </tr>
                                    ))}
                                  </React.Fragment>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Estimaciones agrupadas */}
                    {(() => {
                      const estimacionNumeros = [...new Set(pagosRecursos.filter(p => p.estimacionNumero).map(p => p.estimacionNumero))].sort((a, b) => (a || 0) - (b || 0));
                      return estimacionNumeros.map(numEst => (
                        <div key={`est-group-${numEst}`} className="space-y-2">
                          <h4 className="text-sm font-semibold text-muted-foreground border-b pb-1">ESTIMACIÓN #{numEst}</h4>
                          <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="border-b bg-muted/50">
                                  <th className="text-left py-2 px-2">Concepto</th>
                                  {fuentesActivas.length > 1 && <th className="text-left py-2 px-2">Fuente</th>}
                                  <th className="text-left py-2 px-2">Destinatario</th>
                                  <th className="text-right py-2 px-2">A Pagar</th>
                                  <th className="text-right py-2 px-2">Pagado</th>
                                  <th className="text-left py-2 px-2">Fecha</th>
                                  <th className="text-left py-2 px-2">Referencia</th>
                                </tr>
                              </thead>
                              <tbody>
                                {pagosRecursos.filter(p => p.estimacionNumero === numEst).map((pago) => {
                                  const totalComplementarios = (pago.pagosComplementarios || []).reduce((s, c) => s + (c.montoPagado || 0), 0);
                                  const totalPagadoPago = (pago.montoPagado || 0) + totalComplementarios;
                                  const necesitaComplemento = pago.montoPagado > 0 && totalPagadoPago < pago.monto - 0.01;
                                  return (
                                    <React.Fragment key={pago.id}>
                                      <tr className={`border-b hover:bg-muted/50 ${pago.tipo === 'estimacion_contratista' ? 'font-medium' : ''}`}>
                                        <td className="py-2 px-2">
                                          {pago.tipo === 'estimacion_contratista' ? 'Pago Contratista' : 
                                           pago.tipo === 'cinco_millar' ? '5 al Millar' : '2 al Millar'}
                                        </td>
                                        {fuentesActivas.length > 1 && (
                                          <td className="py-2 px-2">
                                            {pago.fuenteRecurso && (
                                              <Badge variant="outline" className={
                                                pago.fuenteRecurso === 'Federal' ? 'bg-blue-50 text-blue-700 border-blue-300' :
                                                pago.fuenteRecurso === 'Estatal' ? 'bg-green-50 text-green-700 border-green-300' :
                                                pago.fuenteRecurso === 'Municipal' ? 'bg-orange-50 text-orange-700 border-orange-300' :
                                                'bg-purple-50 text-purple-700 border-purple-300'
                                              }>
                                                {pago.fuenteRecurso}
                                              </Badge>
                                            )}
                                          </td>
                                        )}
                                        <td className="py-2 px-2">
                                          <span className={`text-xs px-1.5 py-0.5 rounded ${
                                            pago.destinatario === 'Contratista' ? 'bg-blue-100 text-blue-700' :
                                            pago.destinatario === 'Contraloría' ? 'bg-amber-100 text-amber-700' :
                                            'bg-purple-100 text-purple-700'
                                          }`}>
                                            {pago.destinatario}
                                          </span>
                                        </td>
                                        <td className="py-2 px-2 text-right">{formatCurrency(pago.monto)}</td>
                                        <td className="py-2 px-2">
                                          <Input type="number" step="0.01" value={pago.montoPagado || ''} onChange={(e) => actualizarPago(pago.id, 'montoPagado', Number(e.target.value))} placeholder="$0.00" className="h-7 text-xs w-28 text-right" />
                                        </td>
                                        <td className="py-2 px-2">
                                          <Input type="date" value={pago.fechaPago} onChange={(e) => actualizarPago(pago.id, 'fechaPago', e.target.value)} className="h-7 text-xs w-32" />
                                        </td>
                                        <td className="py-2 px-2">
                                          <div className="flex gap-1">
                                            <Input type="text" value={pago.referenciaPago} onChange={(e) => actualizarPago(pago.id, 'referenciaPago', e.target.value)} placeholder="No. transferencia" className="h-7 text-xs w-28" />
                                            {necesitaComplemento && (
                                              <Button type="button" variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => agregarPagoComplementario(pago.id)} title="Agregar pago complementario">
                                                <Plus className="w-3 h-3" />
                                              </Button>
                                            )}
                                          </div>
                                        </td>
                                      </tr>
                                      {(pago.pagosComplementarios || []).map((comp, ci) => (
                                        <tr key={`${pago.id}-comp-${ci}`} className="border-b bg-amber-50/50">
                                          <td className="py-1 px-2 text-xs text-muted-foreground pl-6" colSpan={fuentesActivas.length > 1 ? 3 : 2}>↳ Complementario #{ci + 1}</td>
                                          <td className="py-1 px-2 text-right text-xs text-muted-foreground">{formatCurrency(pago.monto - (pago.montoPagado || 0) - (pago.pagosComplementarios || []).slice(0, ci).reduce((s, c) => s + (c.montoPagado || 0), 0))}</td>
                                          <td className="py-1 px-2"><Input type="number" step="0.01" value={comp.montoPagado || ''} onChange={(e) => actualizarPagoComplementario(pago.id, ci, 'montoPagado', Number(e.target.value))} placeholder="$0.00" className="h-6 text-xs w-28 text-right" /></td>
                                          <td className="py-1 px-2"><Input type="date" value={comp.fechaPago} onChange={(e) => actualizarPagoComplementario(pago.id, ci, 'fechaPago', e.target.value)} className="h-6 text-xs w-32" /></td>
                                          <td className="py-1 px-2"><Input type="text" value={comp.referenciaPago} onChange={(e) => actualizarPagoComplementario(pago.id, ci, 'referenciaPago', e.target.value)} placeholder="Ref." className="h-6 text-xs w-28" /></td>
                                        </tr>
                                      ))}
                                    </React.Fragment>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ));
                    })()}

                    {/* Validación Final */}
                    <div className={`p-4 rounded-lg border ${resumenPagos.obraLiquidada ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
                      <h4 className="text-sm font-semibold mb-3">VALIDACIÓN FINAL</h4>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">Total a Pagar</Label>
                          <p className="font-medium">{formatCurrency(resumenPagos.totalAPagar)}</p>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">Total Pagado</Label>
                          <p className="font-medium text-emerald-600">{formatCurrency(resumenPagos.totalPagado)}</p>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">Pendiente</Label>
                          <p className={`font-bold ${resumenPagos.pendiente < 1 ? 'text-emerald-600' : 'text-amber-600'}`}>
                            {formatCurrency(resumenPagos.pendiente)}
                            {resumenPagos.pendiente < 1 ? ' ✓' : ''}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">Diferencia vs Gran Total</Label>
                          <p className={`font-medium ${Math.abs(resumenPagos.diferencia) < 1 ? 'text-emerald-600' : 'text-amber-600'}`}>
                            {formatCurrency(resumenPagos.diferencia)}
                            {Math.abs(resumenPagos.diferencia) >= 1 && ' ← Faltan estimaciones'}
                          </p>
                        </div>
                      </div>
                      {resumenPagos.obraLiquidada && (
                        <div className="mt-3 flex items-center gap-2 text-emerald-600 font-semibold">
                          <Check className="w-5 h-5" />
                          OBRA LIQUIDADA CORRECTAMENTE
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <div className="flex items-center gap-2 mb-3">
                        <Info className="w-5 h-5 text-blue-600" />
                        <span className="font-semibold text-blue-800">¿Cómo generar pagos?</span>
                      </div>
                      <p className="text-sm text-blue-700 mb-4">
                        Los registros de pago se generan automáticamente. Para activarlos:
                      </p>
                      <div className="flex flex-wrap gap-3">
                        <Button type="button" variant="outline" size="sm"
                          onClick={() => {
                            setOpenSections(prev => prev.includes('seccion-11') ? prev : [...prev, 'seccion-11']);
                            setTimeout(() => { document.querySelector('[value="seccion-11"]')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 300);
                          }}
                          className="border-blue-300 text-blue-700 hover:bg-blue-100"
                        >
                          <Banknote className="w-4 h-4 mr-2" />
                          Ir a Sección 11 - Anticipo
                        </Button>
                        <Button type="button" variant="outline" size="sm"
                          onClick={() => {
                            setOpenSections(prev => prev.includes('seccion-14') ? prev : [...prev, 'seccion-14']);
                            setTimeout(() => { document.querySelector('[value="seccion-14"]')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 300);
                          }}
                          className="border-blue-300 text-blue-700 hover:bg-blue-100"
                        >
                          <Calculator className="w-4 h-4 mr-2" />
                          Ir a Sección 14 - Estimaciones
                        </Button>
                      </div>
                      <p className="text-xs text-blue-600 mt-3">
                        💡 Al habilitar el anticipo o agregar estimaciones, los pagos aparecerán aquí automáticamente.
                      </p>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex justify-end pt-4 border-t mt-4">
                <Button type="button" variant="secondary" size="sm" onClick={() => guardarSeccion('Control de Recursos y Pagos')} className="gap-2">
                  <Save className="w-4 h-4" />
                  Guardar Sección
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* ==========================================
              SECCIÓN 17: RESUMEN (Solo lectura)
              ========================================== */}
          <AccordionItem value="seccion-17" className="border rounded-lg px-4 bg-gradient-to-r from-primary/5 to-primary/10">
            <AccordionTrigger className="text-lg font-semibold">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-primary" />
                17. Resumen
              </div>
            </AccordionTrigger>
            <AccordionContent>
              {(() => {
                const totalPagadoReal = pagosRecursos.length > 0 ? resumenPagos.totalPagado : deduccionesTotales.totalPagado;
                const porPagarResumen = granTotalConAmpliacion - totalPagadoReal;
                const esTerminada = pagosRecursos.length > 0 ? resumenPagos.obraLiquidada : porcentajePagado >= 99.99;
                const estadoTexto = esTerminada ? 'Terminada' : totalPagadoReal > 0 ? 'En proceso' : 'Sin iniciar';
                
                // Desglose por fuente
                const desgloseByFuente = fuentesActivas.map(f => {
                  const pagadoFuente = pagosRecursos.filter(p => p.fuenteRecurso === f.label).reduce((s, p) => s + (p.montoPagado || 0), 0);
                  const granTotalFuente = f.key === 'federal' ? granTotales.granTotalFederal : f.key === 'estatal' ? granTotales.granTotalEstatal : f.key === 'municipal' ? granTotales.granTotalMunicipal : granTotales.granTotalBeneficiarios;
                  return { ...f, pagado: pagadoFuente, pendiente: granTotalFuente - pagadoFuente, total: granTotalFuente };
                });
                
                const coloresLabel: Record<string, string> = { Federal: 'text-blue-700 bg-blue-100', Estatal: 'text-purple-700 bg-purple-100', Municipal: 'text-green-700 bg-green-100', Beneficiario: 'text-orange-700 bg-orange-100' };

                return (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4">
                      <Card>
                        <CardContent className="pt-4">
                          <p className="text-sm text-muted-foreground">% PAGADO</p>
                          <p className="text-2xl font-bold text-primary">{porcentajePagado.toFixed(2)}%</p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="pt-4">
                          <p className="text-sm text-muted-foreground">Total Pagado</p>
                          <p className="text-lg font-semibold">{formatCurrency(totalPagadoReal)}</p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="pt-4">
                          <p className="text-sm text-muted-foreground">Por Pagar</p>
                          <p className="text-lg font-semibold">{formatCurrency(porPagarResumen)}</p>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="pt-4">
                          <p className="text-sm text-muted-foreground">Estado</p>
                          <p className={`text-lg font-semibold ${esTerminada ? 'text-green-600' : totalPagadoReal > 0 ? 'text-amber-600' : 'text-muted-foreground'}`}>
                            {estadoTexto}
                          </p>
                        </CardContent>
                      </Card>
                    </div>
                    {/* Desglose por fuente de recurso */}
                    {fuentesActivas.length > 1 && pagosRecursos.length > 0 && (
                      <div className="mt-4 space-y-2">
                        <Label className="text-base font-medium">Desglose por Fuente de Recurso</Label>
                        <div className={`grid grid-cols-1 md:grid-cols-${fuentesActivas.length} gap-3`}>
                          {desgloseByFuente.map(d => (
                            <Card key={d.key} className="border-l-4" style={{ borderLeftColor: d.label === 'Federal' ? '#1d4ed8' : d.label === 'Estatal' ? '#7c3aed' : d.label === 'Municipal' ? '#16a34a' : '#ea580c' }}>
                              <CardContent className="pt-3 pb-3 space-y-1">
                                <Badge className={coloresLabel[d.label] || ''} variant="outline">{d.label} ({(d.pct * 100).toFixed(1)}%)</Badge>
                                <div className="text-xs text-muted-foreground mt-1">Gran Total: {formatCurrency(d.total)}</div>
                                <div className="text-sm font-medium">Pagado: {formatCurrency(d.pagado)}</div>
                                <div className="text-sm">Pendiente: {formatCurrency(d.pendiente)}</div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
              <div className="flex justify-end pt-4 border-t mt-4">
                <Button type="button" variant="secondary" size="sm" onClick={() => guardarSeccion('Resumen')} className="gap-2">
                  <Save className="w-4 h-4" />
                  Guardar Sección
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>

        {/* Botones de acción */}
        <div className="flex justify-end gap-4 mt-6">
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="submit" className="gap-2"><Save className="w-4 h-4" />{isEditing ? 'Guardar Cambios' : 'Agregar Obra'}</Button>
        </div>
      </form>
    </div>
  );
}

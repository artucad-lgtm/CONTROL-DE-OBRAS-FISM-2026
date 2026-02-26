import * as XLSX from 'xlsx';
import type { Obra, TipoObra, Estimacion, PagosMensuales } from '@/types/obras';

// Normalizar nombre de obra para unificación
export function normalizarNombre(nombre: string): string {
  return nombre
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
}

// Detectar tipo de obra basado en el nombre
export function detectarTipoObra(nombre: string): TipoObra {
  const nombreLower = nombre.toLowerCase();
  
  if (nombreLower.includes('agua potable') || nombreLower.includes('red de agua')) return 'Agua Potable';
  if (nombreLower.includes('drenaje') || nombreLower.includes('alcantarillado')) return 'Drenaje';
  if (nombreLower.includes('concreto') || nombreLower.includes('concreto hidraulico')) return 'Pavimentación Concreto';
  if (nombreLower.includes('asfalto') || nombreLower.includes('carpeta asfaltica')) return 'Pavimentación Asfalto';
  if (nombreLower.includes('paviment') || nombreLower.includes('calle') || nombreLower.includes('vialidad')) return 'Pavimentación Concreto';
  if (nombreLower.includes('electrific') || nombreLower.includes('alumbrado') || nombreLower.includes('luminaria')) return 'Electrificación';
  if (nombreLower.includes('techado') || nombreLower.includes('techumbre') || nombreLower.includes('techo')) return 'Techados';
  if (nombreLower.includes('escuela') || nombreLower.includes('aula') || nombreLower.includes('educativ')) return 'Escuelas/Aulas';
  if (nombreLower.includes('baño') || nombreLower.includes('sanitario') || nombreLower.includes('letrina')) return 'Baños/Sanitarios';
  if (nombreLower.includes('puente') || nombreLower.includes('vado')) return 'Puentes';
  
  return 'Otros';
}

// Leer archivo Excel
export async function leerExcel(file: File): Promise<{ workbook: XLSX.WorkBook; sheetNames: string[] }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        resolve({ workbook, sheetNames: workbook.SheetNames });
      } catch (error) {
        reject(new Error('Error al leer el archivo Excel'));
      }
    };
    reader.onerror = () => reject(new Error('Error al cargar el archivo'));
    reader.readAsArrayBuffer(file);
  });
}

// Obtener vista previa
export function obtenerVistaPrevia(workbook: XLSX.WorkBook, sheetName: string, maxRows: number = 10): any[][] {
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as any[][];
  return data.slice(0, maxRows);
}

// Procesar RECURSOS 2026 y obtener recursos asignados
export function procesarRecursos(workbook: XLSX.WorkBook, sheetName: string): { pagosMap: Map<string, PagosMensuales>; recursosAsignados: number } {
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as any[][];
  const pagosMap = new Map<string, PagosMensuales>();
  
  let recursosAsignados = 0;
  
  // Leer directamente la celda M3 para obtener los recursos municipales
  const cellM3 = sheet['M3'];
  if (cellM3 && typeof cellM3.v === 'number') {
    recursosAsignados = cellM3.v;
    console.log(`Recursos asignados leídos de M3: ${recursosAsignados}`);
  }
  
  let headerRow = -1;
  let nombreCol = -1;
  const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const mesColumns: { [key: string]: number } = {};
  
  for (let i = 0; i < Math.min(data.length, 15); i++) {
    const row = data[i];
    if (!row) continue;
    for (let j = 0; j < row.length; j++) {
      const cell = String(row[j] || '').toLowerCase();
      if (cell.includes('nombre') && cell.includes('obra')) { headerRow = i; nombreCol = j; }
      meses.forEach(mes => { if (cell.includes(mes)) mesColumns[mes] = j; });
    }
    if (headerRow >= 0 && Object.keys(mesColumns).length > 0) break;
  }
  
  if (headerRow < 0 || nombreCol < 0) return { pagosMap, recursosAsignados };
  
  for (let i = headerRow + 1; i < data.length; i++) {
    const row = data[i];
    if (!row || !row[nombreCol]) continue;
    const nombreObra = normalizarNombre(String(row[nombreCol]));
    if (!nombreObra) continue;
    
    pagosMap.set(nombreObra, {
      enero: Number(row[mesColumns['enero']] || 0) || 0,
      febrero: Number(row[mesColumns['febrero']] || 0) || 0,
      marzo: Number(row[mesColumns['marzo']] || 0) || 0,
      abril: Number(row[mesColumns['abril']] || 0) || 0,
      mayo: Number(row[mesColumns['mayo']] || 0) || 0,
      junio: Number(row[mesColumns['junio']] || 0) || 0,
      julio: Number(row[mesColumns['julio']] || 0) || 0,
      agosto: Number(row[mesColumns['agosto']] || 0) || 0,
      septiembre: Number(row[mesColumns['septiembre']] || 0) || 0,
      octubre: Number(row[mesColumns['octubre']] || 0) || 0,
      noviembre: Number(row[mesColumns['noviembre']] || 0) || 0,
      diciembre: Number(row[mesColumns['diciembre']] || 0) || 0,
    });
  }
  
  return { pagosMap, recursosAsignados };
}

// Estructura de columnas para cada estimación (11 columnas por estimación)
const COLUMNAS_POR_ESTIMACION = 11;
const ESTRUCTURA_ESTIMACION = [
  'inicio',      // INICIO
  'termino',     // TERMINO
  'importe',     // IMPORTE DE ESTIMACION CON IVA
  'cincoMillar', // 5 AL MILLAR
  'dosMillar',   // 2 AL MILLAR
  'amortizacion',// AMORTIZACION DE ANTICIPO
  'deducciones', // TOTAL DE DEDUCCIONES
  'totalPagar',  // TOTAL A PAGAR
  'importeFact', // IMPORTE DE LA FACTURA
  'numFactura',  // NO. DE FACTURA
  'fecha'        // FECHA
];

// Detectar columnas de estimaciones buscando patrones en encabezados
function detectarColumnasEstimaciones(headerRow: any[]): { inicio: number; cantidad: number }[] {
  const estimaciones: { inicio: number; cantidad: number }[] = [];
  
  for (let j = 0; j < headerRow.length; j++) {
    const cell = String(headerRow[j] || '').toLowerCase().trim();
    
    // Buscar "IMPORTE DE ESTIMACION" o "IMPORTE DE ESTIMACIÓN" como marcador de inicio de grupo
    if (cell.includes('importe') && (cell.includes('estimacion') || cell.includes('estimación'))) {
      // La estimación comienza 2 columnas antes (INICIO, TERMINO, luego IMPORTE...)
      const inicioEstimacion = Math.max(0, j - 2);
      estimaciones.push({ inicio: inicioEstimacion, cantidad: COLUMNAS_POR_ESTIMACION });
    }
  }
  
  // Si no encontramos con ese patrón, buscar "INICIO" seguido de "TERMINO"
  if (estimaciones.length === 0) {
    for (let j = 0; j < headerRow.length - 1; j++) {
      const cell = String(headerRow[j] || '').toLowerCase().trim();
      const nextCell = String(headerRow[j + 1] || '').toLowerCase().trim();
      
      if (cell === 'inicio' && nextCell === 'termino') {
        estimaciones.push({ inicio: j, cantidad: COLUMNAS_POR_ESTIMACION });
      }
    }
  }
  
  return estimaciones;
}

// Leer una estimación de una fila
function leerEstimacion(row: any[], inicioCol: number, numero: number): Estimacion | null {
  const importe = Number(row[inicioCol + 2] || 0) || 0;
  
  // Si no hay importe, no hay estimación
  if (importe <= 0) return null;
  
  const cincoPorMillar = Number(row[inicioCol + 3] || 0) || 0;
  const dosPorMillar = Number(row[inicioCol + 4] || 0) || 0;
  
  // A Pagar Contratista = Importe - 5‰ - 2‰ (sin descontar amortización)
  const aPagarContratista = importe - cincoPorMillar - dosPorMillar;
  
  return {
    numero,
    fechaInicio: String(row[inicioCol] || '').trim(),
    fechaTermino: String(row[inicioCol + 1] || '').trim(),
    importe,
    cincoPorMillar,
    dosPorMillar,
    amortizacion: Number(row[inicioCol + 5] || 0) || 0,
    totalDeducciones: Number(row[inicioCol + 6] || 0) || 0,
    totalAPagar: Number(row[inicioCol + 7] || 0) || 0,
    aPagarContratista,
    importeFactura: Number(row[inicioCol + 8] || 0) || 0,
    numeroFactura: String(row[inicioCol + 9] || '').trim(),
    fecha: String(row[inicioCol + 10] || '').trim()
  };
}

// Procesar OBRAS-ACCIONES FISM 2026
export function procesarObrasAcciones(workbook: XLSX.WorkBook, sheetName: string, pagosMap: Map<string, PagosMensuales>): { obras: Obra[]; contratadoMunicipal: number } {
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as any[][];
  
  const obras: Obra[] = [];
  
  // Acumulador para sumar GRAN TOTAL MUNICIPAL de cada obra
  let contratadoMunicipal = 0;
  
  const obrasMap = new Map<string, Obra>();
  
  let headerRow = -1;
  const columnMap: { [key: string]: number } = {};
  let estimacionesConfig: { inicio: number; cantidad: number }[] = [];
  
  const columnPatterns: { [key: string]: string[] } = {
    numero: ['no', 'num', 'número', '#'],
    nombre: ['nombre', 'obra', 'descripcion'],
    localidad: ['localidad', 'ubicacion', 'comunidad'],
    supervisor: ['supervisor', 'residente'],
    contratista: ['contratista', 'empresa'],
    federal: ['federal'],
    estatal: ['estatal'],
    municipal: ['municipal'],
    beneficiario: ['beneficiario', 'aportacion'],
    total: ['total', 'monto total'],
    contratado: ['contratado', 'monto contratado', 'adjudicado'],
    metaFisica: ['meta', 'cantidad'],
    unidadMedida: ['unidad', 'medida'],
    numeroContrato: ['contrato', 'no. contrato'],
    fechaInicio: ['fecha inicio'],
    fechaTermino: ['fecha termino', 'fecha término'],
    modalidad: ['modalidad', 'ejecucion'],
    anticipo: ['anticipo'],
    totalModificado: ['modificado', 'total modificado'],
    totalAmpliado: ['ampliado', 'total ampliado'],
    modificadoMunicipal: ['modificado municipal'],
    ampliadoMunicipal: ['ampliado muncipal', 'ampliado municipal'],
    granTotalMunicipal: ['gran total municipal'],
  };
  
  // Buscar encabezados
  for (let i = 0; i < Math.min(data.length, 15); i++) {
    const row = data[i];
    if (!row) continue;
    
    for (let j = 0; j < row.length; j++) {
      const cell = String(row[j] || '').toLowerCase().trim();
      
      Object.entries(columnPatterns).forEach(([key, patterns]) => {
        if (patterns.some(p => cell.includes(p)) && !columnMap[key]) {
          columnMap[key] = j;
          if (headerRow < 0) headerRow = i;
        }
      });
    }
    
    // Detectar columnas de estimaciones en esta fila
    if (row.length > 50) { // Si tiene muchas columnas, probablemente incluye estimaciones
      const estConfig = detectarColumnasEstimaciones(row);
      if (estConfig.length > 0) {
        estimacionesConfig = estConfig;
        if (headerRow < 0) headerRow = i;
      }
    }
    
    if (headerRow >= 0) break;
  }
  
  if (headerRow < 0 || !columnMap.nombre) return { obras, contratadoMunicipal };
  
  // Si no se detectaron estimaciones automáticamente, intentar con posición fija (BY = columna 76)
  if (estimacionesConfig.length === 0) {
    // BY = columna 76 (0-indexed), cada estimación tiene 11 columnas
    for (let est = 0; est < 10; est++) {
      estimacionesConfig.push({ inicio: 76 + (est * COLUMNAS_POR_ESTIMACION), cantidad: COLUMNAS_POR_ESTIMACION });
    }
  }
  
  // Procesar filas de datos
  for (let i = headerRow + 1; i < data.length; i++) {
    const row = data[i];
    if (!row) continue;
    
    const nombreRaw = String(row[columnMap.nombre] || '').trim();
    if (!nombreRaw) continue;
    
    const nombreNormalizado = normalizarNombre(nombreRaw);
    if (obrasMap.has(nombreNormalizado)) continue;
    
    const montoFederal = Number(row[columnMap.federal] || 0) || 0;
    const montoEstatal = Number(row[columnMap.estatal] || 0) || 0;
    const montoMunicipal = Number(row[columnMap.municipal] || 0) || 0;
    const montoBeneficiario = Number(row[columnMap.beneficiario] || 0) || 0;
    const montoTotal = montoFederal + montoEstatal + montoMunicipal + montoBeneficiario;
    const montoContratado = Number(row[columnMap.contratado] || montoTotal) || montoTotal;
    const totalModificado = Number(row[columnMap.totalModificado] || 0) || 0;
    const totalAmpliado = Number(row[columnMap.totalAmpliado] || 0) || 0;
    const modificadoMunicipal = Number(row[columnMap.modificadoMunicipal] || 0) || 0;
    
    // Sumar GRAN TOTAL MUNICIPAL de esta obra al acumulador
    const granTotalMunicipalFila = Number(row[columnMap.granTotalMunicipal] || 0) || 0;
    contratadoMunicipal += granTotalMunicipalFila;
    const ampliadoMunicipal = Number(row[columnMap.ampliadoMunicipal] || 0) || 0;
    
    // Leer anticipo si existe
    const anticipoExcel = Number(row[columnMap.anticipo] || 0) || 0;
    const tieneAnticipo = anticipoExcel > 0;
    const montoAnticipo = tieneAnticipo ? anticipoExcel : 0;
    
    // Leer estimaciones del Excel
    const estimaciones: Estimacion[] = [];
    let totalCincoPorMillar = 0;
    let totalDosPorMillar = 0;
    let totalAmortizacion = 0;
    let totalPagado = 0;
    
    estimacionesConfig.forEach((config, idx) => {
      const est = leerEstimacion(row, config.inicio, idx + 1);
      if (est) {
        estimaciones.push(est);
        totalCincoPorMillar += est.cincoPorMillar;
        totalDosPorMillar += est.dosPorMillar;
        totalAmortizacion += est.amortizacion;
      }
    });
    
    // Total Pagado (Ejercido) = Σ(Importe de estimación con IVA) = Monto BRUTO
    // Incluye las deducciones (5‰, 2‰) porque también son parte del gasto ejercido
    totalPagado = estimaciones.reduce((sum, est) => sum + est.importe, 0);
    
    // Por Pagar = Contratado - Ejercido (bruto)
    const porPagar = montoContratado - totalPagado;
    // % Avance = Ejercido / Contratado × 100
    const porcentajeFinanciero = montoContratado > 0 ? (totalPagado / montoContratado) * 100 : 0;
    
    // Calcular saldo de anticipo
    const saldoAnticipo = Math.max(0, montoAnticipo - totalAmortizacion);
    
    const pagosMensuales = pagosMap.get(nombreNormalizado) || {
      enero: 0, febrero: 0, marzo: 0, abril: 0, mayo: 0, junio: 0,
      julio: 0, agosto: 0, septiembre: 0, octubre: 0, noviembre: 0, diciembre: 0
    };
    
    let estatus: 'En proceso' | 'Terminada' | 'Sin iniciar' = 'Sin iniciar';
    if (porcentajeFinanciero >= 100) estatus = 'Terminada';
    else if (porcentajeFinanciero > 0) estatus = 'En proceso';
    
    const obra: Obra = {
      id: crypto.randomUUID(),
      numeroObra: String(row[columnMap.numero] || i - headerRow).trim(),
      nombre: nombreRaw,
      nombreNormalizado,
      localidad: String(row[columnMap.localidad] || 'Sin especificar').trim(),
      tipoObra: detectarTipoObra(nombreRaw),
      supervisor: String(row[columnMap.supervisor] || 'Sin asignar').trim(),
      contratista: String(row[columnMap.contratista] || 'Sin asignar').trim(),
      metaFisica: Number(row[columnMap.metaFisica] || 0) || 0,
      unidadMedida: String(row[columnMap.unidadMedida] || '').trim(),
      numeroContrato: String(row[columnMap.numeroContrato] || '').trim(),
      modalidadEjecucion: String(row[columnMap.modalidad] || '').trim(),
      montoFederal,
      montoEstatal,
      montoMunicipal,
      montoBeneficiario,
      montoTotal,
      montoContratado,
      totalModificado,
      totalAmpliado,
      modificadoMunicipal,
      ampliadoMunicipal,
      tieneAnticipo,
      montoAnticipo,
      saldoAnticipo,
      cincoPorMillarTotal: totalCincoPorMillar,
      dosPorMillarTotal: totalDosPorMillar,
      amortizacionTotal: totalAmortizacion,
      totalPagado,
      porPagar,
      porcentajeFinanciero,
      estimaciones,
      pagosMensuales,
      fechaInicio: String(row[columnMap.fechaInicio] || '').trim(),
      fechaTermino: String(row[columnMap.fechaTermino] || '').trim(),
      estatus
    };
    
    obrasMap.set(nombreNormalizado, obra);
    obras.push(obra);
  }
  
  return { obras, contratadoMunicipal };
}

// Recalcular obra cuando cambia el anticipo manualmente
export function recalcularObra(obra: Obra, tieneAnticipo: boolean): Obra {
  // Si los datos vienen del Excel, solo actualizamos el flag
  // Las deducciones ya están calculadas en el Excel
  const montoAnticipo = tieneAnticipo ? obra.montoContratado * 0.3 : 0;
  
  return {
    ...obra,
    tieneAnticipo,
    montoAnticipo,
    saldoAnticipo: Math.max(0, montoAnticipo - obra.amortizacionTotal)
  };
}

// Función para combinar obras de Excel con obras manuales existentes
// Evita duplicados comparando por nombreNormalizado
export function mergeObrasExcelConManuales(
  obrasExcel: Obra[], 
  obrasExistentes: Obra[]
): { obrasFinales: Obra[]; actualizadas: number; nuevas: number } {
  const obrasFinales: Obra[] = [];
  const manualesMap = new Map<string, Obra>();
  let actualizadas = 0;
  let nuevas = 0;
  
  // Indexar obras manuales por nombre normalizado
  obrasExistentes
    .filter(o => o.origen === 'manual')
    .forEach(o => manualesMap.set(o.nombreNormalizado, o));
  
  // Mantener obras de Excel existentes que no son manuales
  const excelExistentes = obrasExistentes.filter(o => o.origen !== 'manual');
  
  for (const obraExcel of obrasExcel) {
    const obraManual = manualesMap.get(obraExcel.nombreNormalizado);
    
    if (obraManual) {
      // MERGE: prioridad a datos manuales, pero actualizar financieros del Excel
      const obraMergeada: Obra = {
        ...obraExcel,           // Base del Excel (datos financieros actualizados)
        // Preservar datos manuales que tienen prioridad
        id: obraManual.id,      // Mantener el mismo ID
        origen: 'manual',       // Mantener como manual
        // Datos de identificación manual
        modalidad: obraManual.modalidad || obraExcel.modalidad as any,
        tipoTrabajo: obraManual.tipoTrabajo,
        numeroProcedimiento: obraManual.numeroProcedimiento,
        fechaProcedimiento: obraManual.fechaProcedimiento,
        descripcion: obraManual.descripcion,
        // Datos de contratista manual
        tipoPersona: obraManual.tipoPersona,
        rfc: obraManual.rfc,
        direccionContratista: obraManual.direccionContratista,
        giro: obraManual.giro,
        tipoSociedad: obraManual.tipoSociedad,
        correoContratista: obraManual.correoContratista,
        representanteLegal: obraManual.representanteLegal,
        cuentaBancaria: obraManual.cuentaBancaria,
        clabeInterbancaria: obraManual.clabeInterbancaria,
        banco: obraManual.banco,
        reuc: obraManual.reuc,
        actaConstitutiva: obraManual.actaConstitutiva,
        // Datos de oficio/consejo manual
        oficioAutorizacion: obraManual.oficioAutorizacion,
        fechaOficio: obraManual.fechaOficio,
        actaConsejo: obraManual.actaConsejo,
        fechaConsejo: obraManual.fechaConsejo,
        // Datos de contrato manual
        fechaContrato: obraManual.fechaContrato,
        // Fianzas manuales
        fianzaAnticipo: obraManual.fianzaAnticipo,
        fianzaGarantia: obraManual.fianzaGarantia,
        fianzaVicios: obraManual.fianzaVicios,
        // Datos de anticipo manual
        numeroFacturaAnticipo: obraManual.numeroFacturaAnticipo,
        fechaFacturaAnticipo: obraManual.fechaFacturaAnticipo,
        // CONAGUA manual
        datosConagua: obraManual.datosConagua,
        // Mantener estimaciones y pagos del Excel (siempre actualizados)
        estimaciones: obraExcel.estimaciones,
        pagosMensuales: obraExcel.pagosMensuales,
        // Totales financieros del Excel
        totalPagado: obraExcel.totalPagado,
        porPagar: obraExcel.porPagar,
        porcentajeFinanciero: obraExcel.porcentajeFinanciero,
        cincoPorMillarTotal: obraExcel.cincoPorMillarTotal,
        dosPorMillarTotal: obraExcel.dosPorMillarTotal,
        amortizacionTotal: obraExcel.amortizacionTotal,
      };
      
      obrasFinales.push(obraMergeada);
      manualesMap.delete(obraExcel.nombreNormalizado);
      actualizadas++;
    } else {
      // No existe manual, agregar como obra nueva del Excel
      obrasFinales.push({ ...obraExcel, origen: 'excel' });
      nuevas++;
    }
  }
  
  // Agregar obras manuales que no tienen match en Excel (nuevas obras manuales)
  manualesMap.forEach(obra => obrasFinales.push(obra));
  
  return { obrasFinales, actualizadas, nuevas };
}

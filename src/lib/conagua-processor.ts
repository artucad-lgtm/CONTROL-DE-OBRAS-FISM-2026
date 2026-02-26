import * as XLSX from 'xlsx';
import type { ObraConagua, EstimacionConagua, PagosMensuales } from '@/types/obras';
import { normalizarNombre } from '@/lib/excel-processor';

// ============ REGLA DE NEGOCIO CONAGUA ============
// CONAGUA solo maneja 5 estimaciones (1-5)
// Este límite filtra cualquier número mayor que pueda ser factura/folio
const MAX_NUMERO_ESTIMACION = 5;
const ESTIMACIONES_VALIDAS_CONAGUA = [1, 2, 3, 4, 5];

console.log('📋 CONAGUA: Límite de estimaciones =', MAX_NUMERO_ESTIMACION);
console.log('📋 CONAGUA: Estimaciones válidas =', ESTIMACIONES_VALIDAS_CONAGUA);

// Extraer número de estimación de múltiples formatos
// IMPORTANTE: Solo acepta números pequeños para evitar confundir facturas/folios con estimaciones
function extraerNumeroEstimacion(cell: string): number | null {
  let numero: number | null = null;
  
  // Formato (1), (2), etc.
  let match = cell.match(/\((\d+)\)/);
  if (match) {
    numero = parseInt(match[1]);
    // Solo aceptar si es un número razonable de estimación
    if (numero > 0 && numero <= MAX_NUMERO_ESTIMACION) return numero;
    return null;
  }
  
  // Formato "EST 1", "EST. 1", "EST-1"
  match = cell.match(/est\.?\s*[-]?(\d+)/i);
  if (match) {
    numero = parseInt(match[1]);
    if (numero > 0 && numero <= MAX_NUMERO_ESTIMACION) return numero;
    return null;
  }
  
  // Formato "NO.1", "NO 1", "NUM 1" - SOLO si está en contexto de estimación
  // Evitar "NO. FACTURA 123456"
  if (!cell.includes('factura') && !cell.includes('folio')) {
    match = cell.match(/(?:no|num)\.?\s*(\d+)/i);
    if (match) {
      numero = parseInt(match[1]);
      if (numero > 0 && numero <= MAX_NUMERO_ESTIMACION) return numero;
    }
  }
  
  // Número al final de la cadena: "5 AL MILLAR 1" - SOLO si es pequeño
  match = cell.match(/(\d+)\s*$/);
  if (match) {
    numero = parseInt(match[1]);
    // Solo aceptar números muy pequeños al final (típicamente 1-20)
    if (numero > 0 && numero <= MAX_NUMERO_ESTIMACION) return numero;
  }
  
  return null;
}

// Construir header compuesto de múltiples filas (para manejar merges y headers de 2 niveles)
function construirHeaderCompuesto(data: any[][], headerRowIndex: number, numFilas: number = 3): string[] {
  const headerCompuesto: string[] = [];
  const filas: string[][] = [];
  
  // Extraer las filas del header (headerRow y las siguientes)
  for (let f = 0; f < numFilas; f++) {
    const filaIndex = headerRowIndex + f;
    if (filaIndex >= data.length) break;
    
    const fila = data[filaIndex] || [];
    const filaProcesada: string[] = [];
    let ultimoValor = '';
    
    // Propagar valores hacia la derecha (para celdas mergeadas que quedan vacías)
    for (let j = 0; j < fila.length; j++) {
      const valor = String(fila[j] || '').trim();
      if (valor) {
        ultimoValor = valor;
      }
      filaProcesada[j] = ultimoValor;
    }
    
    filas.push(filaProcesada);
  }
  
  // Combinar las filas en un header compuesto por columna
  const maxCols = Math.max(...filas.map(f => f.length));
  for (let j = 0; j < maxCols; j++) {
    const partes: string[] = [];
    for (const fila of filas) {
      const valor = (fila[j] || '').toLowerCase();
      if (valor && !partes.includes(valor)) {
        partes.push(valor);
      }
    }
    headerCompuesto[j] = partes.join(' ');
  }
  
  return headerCompuesto;
}

// Interfaz para columnas de deducciones por estimación
interface ColumnaDeduccion {
  numero: number;      // Número de estimación
  total?: number;      // Columna del total
  federal?: number;    // Columna federal
  municipal?: number;  // Columna municipal
}

// Detectar columnas de deducciones (5‰ o 2‰) con separación total/federal/municipal
function detectarColumnasDeduccionDetallado(
  headerCompuesto: string[], 
  patrones: string[]
): Map<number, ColumnaDeduccion> {
  const mapa = new Map<number, ColumnaDeduccion>();
  
  for (let j = 0; j < headerCompuesto.length; j++) {
    const cell = headerCompuesto[j];
    
    // Verificar si coincide con algún patrón de la deducción
    const coincide = patrones.some(patron => cell.includes(patron));
    if (!coincide) continue;
    
    // Extraer número de estimación
    const numero = extraerNumeroEstimacion(cell);
    if (numero === null) continue;
    
    // Determinar si es total, federal o municipal
    const esFederal = cell.includes('federal');
    const esMunicipal = cell.includes('municipal');
    
    // Obtener o crear entrada para este número
    if (!mapa.has(numero)) {
      mapa.set(numero, { numero });
    }
    const entrada = mapa.get(numero)!;
    
    if (esFederal) {
      entrada.federal = j;
      console.log(`  Deducción Federal detectada: [${j}] "${cell}" -> est ${numero}`);
    } else if (esMunicipal) {
      entrada.municipal = j;
      console.log(`  Deducción Municipal detectada: [${j}] "${cell}" -> est ${numero}`);
    } else {
      entrada.total = j;
      console.log(`  Deducción Total detectada: [${j}] "${cell}" -> est ${numero}`);
    }
  }
  
  return mapa;
}

// Detectar columnas de IMPORTE DE ESTIMACIÓN (monto bruto con IVA)
function detectarColumnasImporteEstimacion(headerCompuesto: string[]): Map<number, number> {
  const mapa = new Map<number, number>(); // numero estimacion -> columna
  const patrones = ['importe de estimacion', 'importe estimacion', 'importe est'];
  
  for (let j = 0; j < headerCompuesto.length; j++) {
    const cell = headerCompuesto[j];
    // Debe coincidir con patrón pero NO ser "importe de la factura"
    const coincide = patrones.some(patron => cell.includes(patron)) && !cell.includes('factura');
    if (!coincide) continue;
    
    const numero = extraerNumeroEstimacion(cell);
    if (numero !== null && !mapa.has(numero)) {
      mapa.set(numero, j);
      console.log(`  IMPORTE ESTIMACIÓN detectado: [${j}] "${cell}" -> est ${numero}`);
    }
  }
  
  return mapa;
}

// Detectar columnas de AMORTIZACIÓN DE ANTICIPO
function detectarColumnasAmortizacion(headerCompuesto: string[]): Map<number, number> {
  const mapa = new Map<number, number>(); // numero estimacion -> columna
  const patrones = ['amortizacion de anticipo', 'amortizacion anticipo', 'amort. anticipo', 'amort anticipo'];
  
  for (let j = 0; j < headerCompuesto.length; j++) {
    const cell = headerCompuesto[j];
    const coincide = patrones.some(patron => cell.includes(patron));
    if (!coincide) continue;
    
    const numero = extraerNumeroEstimacion(cell);
    if (numero !== null && !mapa.has(numero)) {
      mapa.set(numero, j);
      console.log(`  AMORTIZACIÓN detectada: [${j}] "${cell}" -> est ${numero}`);
    }
  }
  
  return mapa;
}

// Detectar columnas de IMPORTE DE LA FACTURA
function detectarColumnasImporteFactura(headerCompuesto: string[]): Map<number, number> {
  const mapa = new Map<number, number>(); // numero estimacion -> columna
  const patrones = ['importe de la factura', 'importe la factura', 'importe factura'];
  
  for (let j = 0; j < headerCompuesto.length; j++) {
    const cell = headerCompuesto[j];
    const coincide = patrones.some(patron => cell.includes(patron));
    if (!coincide) continue;
    
    const numero = extraerNumeroEstimacion(cell);
    if (numero !== null && !mapa.has(numero)) {
      mapa.set(numero, j);
      console.log(`  IMPORTE FACTURA detectado: [${j}] "${cell}" -> est ${numero}`);
    }
  }
  
  return mapa;
}

// Detectar columnas de TOTAL A PAGAR
function detectarColumnasTotalAPagar(headerCompuesto: string[]): Map<number, number> {
  const mapa = new Map<number, number>(); // numero estimacion -> columna
  const patrones = ['total a pagar', 'total pagar'];
  
  for (let j = 0; j < headerCompuesto.length; j++) {
    const cell = headerCompuesto[j];
    const coincide = patrones.some(patron => cell.includes(patron));
    if (!coincide) continue;
    
    const numero = extraerNumeroEstimacion(cell);
    if (numero !== null && !mapa.has(numero)) {
      mapa.set(numero, j);
      console.log(`  TOTAL A PAGAR detectado: [${j}] "${cell}" -> est ${numero}`);
    }
  }
  
  return mapa;
}

// Patrones para detectar columnas de NÚMERO DE FACTURA
const PATRONES_NUM_FACTURA = [
  'no. factura', 'no factura', 'num factura', 'numero factura',
  'número factura', '# factura', 'factura no', 'folio factura',
  'no.factura', 'num.factura', 'n° factura', 'nº factura'
];

// Detectar columnas de NUMERO DE FACTURA por estimación
function detectarColumnasNumeroFactura(headerCompuesto: string[]): Map<number, number> {
  const mapa = new Map<number, number>(); // numero estimacion -> columna
  
  for (let j = 0; j < headerCompuesto.length; j++) {
    const cell = headerCompuesto[j];
    const coincide = PATRONES_NUM_FACTURA.some(patron => cell.includes(patron));
    if (!coincide) continue;
    
    const numero = extraerNumeroEstimacion(cell);
    if (numero !== null) {
      mapa.set(numero, j);
      console.log(`  NO. FACTURA detectado: [${j}] "${cell}" -> est ${numero}`);
    }
  }
  
  return mapa;
}

// Detectar columna de número de factura del anticipo (cerca de columnas BN/BO)
function detectarColumnaNumeroFacturaAnticipo(headerCompuesto: string[]): number | undefined {
  // Buscar entre columnas 60-70 (cerca de BN=65, BO=66)
  for (let j = 55; j < Math.min(75, headerCompuesto.length); j++) {
    const cell = headerCompuesto[j];
    const esNumFactura = PATRONES_NUM_FACTURA.some(patron => cell.includes(patron));
    const esAnticipo = cell.includes('anticipo');
    
    if (esNumFactura && esAnticipo) {
      console.log(`  NO. FACTURA ANTICIPO detectado: [${j}] "${cell}"`);
      return j;
    }
  }
  
  // Fallback: buscar "no. factura" sin número de estimación cerca de anticipo
  for (let j = 60; j < Math.min(70, headerCompuesto.length); j++) {
    const cell = headerCompuesto[j];
    const esNumFactura = PATRONES_NUM_FACTURA.some(patron => cell.includes(patron));
    const tieneNumEst = extraerNumeroEstimacion(cell) !== null;
    
    if (esNumFactura && !tieneNumEst) {
      console.log(`  NO. FACTURA ANTICIPO (fallback): [${j}] "${cell}"`);
      return j;
    }
  }
  
  return undefined;
}

// Patrones para 5 AL MILLAR (CMIC)
const PATRONES_CINCO_MILLAR = [
  '5 al millar', '5al millar', 'cinco al millar', '5‰', 
  '5 por millar', '5/millar', '5xmillar', '5 millar', 'cmic'
];

// Patrones para 2 AL MILLAR (Contraloría)
const PATRONES_DOS_MILLAR = [
  '2 al millar', '2al millar', 'dos al millar', '2‰',
  '2 por millar', '2/millar', '2xmillar', '2 millar', 
  'contraloria', 'contraloría'
];

// Estructura para columnas de una estimación
interface ColumnasEstimacion {
  numero: number;
  importeEstimacion?: number;
  amortizacion?: number;
  importeFactura?: number;
  totalAPagar?: number;
  numeroFactura?: number;
  cincoPorMillar?: ColumnaDeduccion;
  dosPorMillar?: ColumnaDeduccion;
}

// Leer una estimación completa con deducciones calculadas correctamente
// Flujo: IMPORTE ESTIMACIÓN -> 5‰ y 2‰ (sobre base sin IVA) -> IMPORTE FACTURA = Est - Amort -> TOTAL A PAGAR = Fact - 5‰ - 2‰
function leerEstimacionCompleta(
  row: any[],
  columnas: ColumnasEstimacion,
  porcentajeFederal: number,
  porcentajeMunicipal: number
): EstimacionConagua | null {
  const numero = columnas.numero;
  
  // Intentar leer IMPORTE ESTIMACIÓN primero, luego IMPORTE FACTURA como fallback
  let importeEstimacion = columnas.importeEstimacion !== undefined 
    ? Number(row[columnas.importeEstimacion] || 0) || 0
    : 0;
  
  // Si no hay importe estimación, usar importe factura como base (modo compatibilidad)
  let importeFacturaExcel = columnas.importeFactura !== undefined
    ? Number(row[columnas.importeFactura] || 0) || 0
    : 0;
  
  // Leer amortización del Excel
  const amortizacionAnticipo = columnas.amortizacion !== undefined
    ? Number(row[columnas.amortizacion] || 0) || 0
    : 0;
  
  // Leer total a pagar del Excel (para verificación)
  const totalAPagarExcel = columnas.totalAPagar !== undefined
    ? Number(row[columnas.totalAPagar] || 0) || 0
    : 0;
  
  // Leer número de factura
  const numeroFactura = columnas.numeroFactura !== undefined 
    ? String(row[columnas.numeroFactura] || '').trim() 
    : '';
  
  // Determinar qué valor usar como base
  // Si tenemos importe estimación, usarlo. Si no, calcular desde factura + amortización
  if (importeEstimacion <= 0 && importeFacturaExcel > 0) {
    // Modo compatibilidad: Importe Estimación = Importe Factura + Amortización
    importeEstimacion = importeFacturaExcel + amortizacionAnticipo;
    console.log(`    Est ${numero}: Calculando Importe Estimación desde Factura: ${importeFacturaExcel} + ${amortizacionAnticipo} = ${importeEstimacion}`);
  }
  
  // ============ VALIDACIÓN ESTRICTA DE ESTIMACIÓN REAL ============
  // Solo aceptar estimaciones con datos financieros significativos
  // Esto filtra columnas vacías, residuos, o datos parciales sin sentido
  
  // Criterio 1: Al menos un valor significativo (> $10,000 = claramente una estimación real)
  const tieneValorClaro = importeEstimacion > 10000 || importeFacturaExcel > 10000 || totalAPagarExcel > 10000;
  
  // Criterio 2: Importe moderado (> $1,000) CON total a pagar (confirma que es real)
  const tieneImporteConPago = (importeEstimacion > 1000 || importeFacturaExcel > 1000) && totalAPagarExcel > 100;
  
  const esEstimacionReal = tieneValorClaro || tieneImporteConPago;
  
  if (!esEstimacionReal) {
    // No es una estimación real - columna vacía o con residuos
    return null;
  }
  
  const factorFed = porcentajeFederal / 100;
  const factorMun = porcentajeMunicipal / 100;
  
  // ============ CALCULAR DEDUCCIONES CON FÓRMULA CORRECTA ============
  // Base para deducciones = Importe Estimación sin IVA
  const baseParaMillares = importeEstimacion / 1.16;
  
  // 5 al Millar (CMIC) = base * 0.005
  const cincoPorMillar = baseParaMillares * 0.005;
  const cincoPorMillarFederal = cincoPorMillar * factorFed;
  const cincoPorMillarMunicipal = cincoPorMillar * factorMun;
  
  // 2 al Millar (Contraloría) = base * 0.002
  const dosPorMillar = baseParaMillares * 0.002;
  const dosPorMillarFederal = dosPorMillar * factorFed;
  const dosPorMillarMunicipal = dosPorMillar * factorMun;
  
  // ============ IMPORTE FACTURA ============
  // Importe Factura = Importe Estimación - Amortización
  const importeFactura = importeEstimacion - amortizacionAnticipo;
  const importeFacturaFederal = importeFactura * factorFed;
  const importeFacturaMunicipal = importeFactura * factorMun;
  
  // ============ TOTAL A PAGAR ============
  // Total a Pagar = Importe Factura - 5‰ - 2‰
  const totalAPagar = importeFactura - cincoPorMillar - dosPorMillar;
  const totalAPagarFederal = totalAPagar * factorFed;
  const totalAPagarMunicipal = totalAPagar * factorMun;
  
  // Total deducciones = 5‰ + 2‰ + Amortización
  const totalDeducciones = cincoPorMillar + dosPorMillar + amortizacionAnticipo;
  const totalDeduccionesFederal = totalDeducciones * factorFed;
  const totalDeduccionesMunicipal = totalDeducciones * factorMun;
  
  console.log(`    Est ${numero}: ImpEst=${importeEstimacion.toFixed(2)}, Amort=${amortizacionAnticipo.toFixed(2)}, ImpFact=${importeFactura.toFixed(2)}, 5‰=${cincoPorMillar.toFixed(2)}, 2‰=${dosPorMillar.toFixed(2)}, TotalAPagar=${totalAPagar.toFixed(2)}`);
  
  // Verificar con valor del Excel si está disponible
  if (totalAPagarExcel > 0) {
    const diferencia = Math.abs(totalAPagar - totalAPagarExcel);
    if (diferencia > 1) {
      console.log(`    ⚠️ Diferencia en Total a Pagar: Calculado=${totalAPagar.toFixed(2)}, Excel=${totalAPagarExcel.toFixed(2)}, Dif=${diferencia.toFixed(2)}`);
    }
  }
  
  return {
    numero,
    numeroFactura,
    fecha: '',
    fechaInicio: '',
    fechaTermino: '',
    
    // Importe Estimación (bruto con IVA)
    importeEstimacion,
    importeEstimacionFederal: importeEstimacion * factorFed,
    importeEstimacionMunicipal: importeEstimacion * factorMun,
    
    // Deducciones
    cincoPorMillar,
    cincoPorMillarFederal,
    cincoPorMillarMunicipal,
    dosPorMillar,
    dosPorMillarFederal,
    dosPorMillarMunicipal,
    
    // Amortización
    amortizacionAnticipo,
    amortizacionAnticipoFederal: amortizacionAnticipo * factorFed,
    amortizacionAnticipoMunicipal: amortizacionAnticipo * factorMun,
    
    // Importe Factura
    importeFactura,
    importeFacturaFederal,
    importeFacturaMunicipal,
    
    // Total a Pagar
    totalAPagar,
    totalAPagarFederal,
    totalAPagarMunicipal,
    
    // Total deducciones
    totalDeducciones,
    totalDeduccionesFederal,
    totalDeduccionesMunicipal,
    
    // Campos legacy
    importe: importeFactura,
    importeFederal: importeFacturaFederal,
    importeMunicipal: importeFacturaMunicipal,
    netoContratista: totalAPagar,
    netoContratistaFederal: totalAPagarFederal,
    netoContratistaMunicipal: totalAPagarMunicipal,
    amortizacion: amortizacionAnticipo,
    amortizacionFederal: amortizacionAnticipo * factorFed,
    amortizacionMunicipal: amortizacionAnticipo * factorMun,
  };
}

// Procesar hoja CONAGUA
export function procesarConagua(
  workbook: XLSX.WorkBook, 
  sheetName: string, 
  pagosMap?: Map<string, PagosMensuales>
): ObraConagua[] {
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as any[][];
  
  const obras: ObraConagua[] = [];
  
  let headerRow = -1;
  const columnMap: { [key: string]: number } = {};
  let mapaColumnasImporteEstimacion: Map<number, number> = new Map();
  let mapaColumnasImporteFactura: Map<number, number> = new Map();
  let mapaColumnasAmortizacion: Map<number, number> = new Map();
  let mapaColumnasTotalAPagar: Map<number, number> = new Map();
  let mapaColumnasCinco: Map<number, ColumnaDeduccion> = new Map();
  let mapaColumnasDos: Map<number, ColumnaDeduccion> = new Map();
  
  // Columnas fijas para anticipo (BN = 65, BO = 66 en base 0)
  const COL_ANTICIPO_MUNICIPAL = 65; // BN
  const COL_ANTICIPO_FEDERAL = 66;   // BO
  
  const columnPatterns: { [key: string]: string[] } = {
    nombre: ['nombre', 'obra', 'descripcion'],
    localidad: ['localidad', 'ubicacion', 'comunidad'],
    contratista: ['contratista', 'empresa'],
    granTotalFederal: ['gran total federal'],
    granTotalMunicipal: ['gran total municipal'],
    total: ['total', 'monto total'],
    numeroContrato: ['contrato', 'no. contrato'],
    fechaInicio: ['fecha inicio'],
    fechaTermino: ['fecha termino', 'fecha término'],
  };
  
  // Buscar la fila de encabezados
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
    
    // Detectar si esta fila tiene columnas de IMPORTE FACTURA
    if (row.length > 30) {
      const headerSimple = row.map((c: any) => String(c || '').toLowerCase().trim());
      const tieneImporteFactura = headerSimple.some((c: string) => 
        c.includes('importe factura') || c.includes('importe de factura')
      );
      if (tieneImporteFactura && headerRow < 0) {
        headerRow = i;
      }
    }
    
    if (headerRow >= 0) break;
  }
  
  if (headerRow < 0 || !columnMap.nombre) {
    console.log('No se encontraron encabezados válidos en CONAGUA');
    return obras;
  }
  
  // Construir header compuesto - detectar dinámicamente si usar 2 o 3 filas
  // Verificar si la tercera fila parece ser datos (muchos números grandes)
  console.log(`CONAGUA: Analizando filas de header desde fila ${headerRow}...`);
  
  let numFilasHeader = 3;
  if (headerRow + 2 < data.length) {
    const terceraFila = data[headerRow + 2] || [];
    let numerosGrandes = 0;
    for (let j = 0; j < Math.min(terceraFila.length, 100); j++) {
      const val = Number(terceraFila[j]);
      if (!isNaN(val) && val > 1000) {
        numerosGrandes++;
      }
    }
    // Si hay más de 5 números grandes, probablemente es una fila de datos
    if (numerosGrandes > 5) {
      console.log(`  ⚠️ Tercera fila tiene ${numerosGrandes} números grandes - usando solo 2 filas de header`);
      numFilasHeader = 2;
    }
  }
  
  console.log(`CONAGUA: Construyendo header compuesto con ${numFilasHeader} filas desde fila ${headerRow}...`);
  const headerCompuesto = construirHeaderCompuesto(data, headerRow, numFilasHeader);
  
  // Mostrar muestra del header compuesto para debug (columnas 60-80)
  console.log('Muestra header compuesto (cols 60-80):');
  for (let j = 60; j < Math.min(80, headerCompuesto.length); j++) {
    if (headerCompuesto[j]) {
      console.log(`  [${j}]: "${headerCompuesto[j]}"`);
    }
  }
  
  // Detectar columnas usando el header compuesto
  console.log('Detectando columnas IMPORTE ESTIMACIÓN...');
  mapaColumnasImporteEstimacion = detectarColumnasImporteEstimacion(headerCompuesto);
  console.log(`  Encontradas ${mapaColumnasImporteEstimacion.size} columnas de Importe Estimación`);
  
  console.log('Detectando columnas IMPORTE FACTURA...');
  mapaColumnasImporteFactura = detectarColumnasImporteFactura(headerCompuesto);
  console.log(`  Encontradas ${mapaColumnasImporteFactura.size} columnas de Importe Factura`);
  
  console.log('Detectando columnas AMORTIZACIÓN...');
  mapaColumnasAmortizacion = detectarColumnasAmortizacion(headerCompuesto);
  console.log(`  Encontradas ${mapaColumnasAmortizacion.size} columnas de Amortización`);
  
  console.log('Detectando columnas TOTAL A PAGAR...');
  mapaColumnasTotalAPagar = detectarColumnasTotalAPagar(headerCompuesto);
  console.log(`  Encontradas ${mapaColumnasTotalAPagar.size} columnas de Total a Pagar`);
  
  // Detectar columnas de número de factura
  console.log('Detectando columnas NO. FACTURA...');
  const mapaColumnasNumFactura = detectarColumnasNumeroFactura(headerCompuesto);
  console.log(`  Encontradas ${mapaColumnasNumFactura.size} columnas de No. Factura`);
  
  // Detectar columna de número de factura del anticipo
  const columnaNumFacturaAnticipo = detectarColumnaNumeroFacturaAnticipo(headerCompuesto);
  
  console.log('Detectando columnas 5 AL MILLAR...');
  mapaColumnasCinco = detectarColumnasDeduccionDetallado(headerCompuesto, PATRONES_CINCO_MILLAR);
  console.log(`  Encontradas deducciones 5‰ para ${mapaColumnasCinco.size} estimaciones`);
  
  console.log('Detectando columnas 2 AL MILLAR...');
  mapaColumnasDos = detectarColumnasDeduccionDetallado(headerCompuesto, PATRONES_DOS_MILLAR);
  console.log(`  Encontradas deducciones 2‰ para ${mapaColumnasDos.size} estimaciones`);
  
  // Determinar qué números de estimación tenemos (de cualquier fuente)
  // FILTRAR: Solo aceptar números entre 1 y MAX_NUMERO_ESTIMACION
  const numerosEstimacion = new Set<number>();
  mapaColumnasImporteEstimacion.forEach((_, num) => {
    if (num >= 1 && num <= MAX_NUMERO_ESTIMACION) numerosEstimacion.add(num);
  });
  mapaColumnasImporteFactura.forEach((_, num) => {
    if (num >= 1 && num <= MAX_NUMERO_ESTIMACION) numerosEstimacion.add(num);
  });
  
  console.log(`CONAGUA: Header en fila ${headerRow}, columnas detectadas:`, columnMap);
  console.log(`CONAGUA: Estimaciones válidas (filtradas 1-${MAX_NUMERO_ESTIMACION}): ${Array.from(numerosEstimacion).sort((a, b) => a - b).join(', ')}`);
  
  // Procesar filas de datos
  for (let i = headerRow + 1; i < data.length; i++) {
    const row = data[i];
    if (!row) continue;
    
    const nombreRaw = String(row[columnMap.nombre] || '').trim();
    if (!nombreRaw) continue;
    
    const nombreNormalizado = normalizarNombre(nombreRaw);
    
    // Leer GRAN TOTAL FEDERAL y GRAN TOTAL MUNICIPAL para calcular porcentajes
    const granTotalFederal = Number(row[columnMap.granTotalFederal] || 0) || 0;
    const granTotalMunicipal = Number(row[columnMap.granTotalMunicipal] || 0) || 0;
    const montoTotal = granTotalFederal + granTotalMunicipal;
    
    if (montoTotal <= 0) continue;
    
    // Calcular porcentajes dinámicamente desde GRAN TOTAL
    const porcentajeFederal = (granTotalFederal / montoTotal) * 100;
    const porcentajeMunicipal = (granTotalMunicipal / montoTotal) * 100;
    
    // FILTRO: Solo procesar obras con recursos federales (CONAGUA)
    if (granTotalFederal <= 0) {
      console.log(`⚠️ Obra "${nombreRaw}" omitida: Sin recursos federales (100% municipal)`);
      continue;
    }
    
    console.log(`Obra "${nombreRaw}": Federal=${granTotalFederal} (${porcentajeFederal.toFixed(1)}%), Municipal=${granTotalMunicipal} (${porcentajeMunicipal.toFixed(1)}%)`);
    
    // Leer anticipo desde columnas BN (municipal) y BO (federal)
    const anticipoMunicipal = Number(row[COL_ANTICIPO_MUNICIPAL] || 0) || 0;
    const anticipoFederal = Number(row[COL_ANTICIPO_FEDERAL] || 0) || 0;
    const montoAnticipo = anticipoMunicipal + anticipoFederal;
    const tieneAnticipo = montoAnticipo > 0;
    
    // Leer número de factura del anticipo
    const numeroFacturaAnticipo = columnaNumFacturaAnticipo !== undefined
      ? String(row[columnaNumFacturaAnticipo] || '').trim()
      : '';
    
    console.log(`  Anticipo: Municipal(BN)=${anticipoMunicipal}, Federal(BO)=${anticipoFederal}, Factura=${numeroFacturaAnticipo}`);
    
    // Leer estimaciones desde columnas de IMPORTE FACTURA
    const estimaciones: EstimacionConagua[] = [];
    let totalCincoPorMillar = 0;
    let totalCincoPorMillarFederal = 0;
    let totalCincoPorMillarMunicipal = 0;
    let totalDosPorMillar = 0;
    let totalDosPorMillarFederal = 0;
    let totalDosPorMillarMunicipal = 0;
    let totalAmortizacion = 0;
    
    // Iniciar con anticipos
    let pagadoFederal = anticipoFederal;
    let pagadoMunicipal = anticipoMunicipal;
    
    // Procesar cada estimación detectada
    Array.from(numerosEstimacion).sort((a, b) => a - b).forEach(numero => {
      // Construir objeto de columnas para esta estimación
      const columnasEst: ColumnasEstimacion = {
        numero,
        importeEstimacion: mapaColumnasImporteEstimacion.get(numero),
        amortizacion: mapaColumnasAmortizacion.get(numero),
        importeFactura: mapaColumnasImporteFactura.get(numero),
        totalAPagar: mapaColumnasTotalAPagar.get(numero),
        numeroFactura: mapaColumnasNumFactura.get(numero),
        cincoPorMillar: mapaColumnasCinco.get(numero),
        dosPorMillar: mapaColumnasDos.get(numero),
      };
      
      // Verificar que tenemos al menos una columna de importe
      if (columnasEst.importeEstimacion === undefined && columnasEst.importeFactura === undefined) {
        return; // Saltar si no hay columnas
      }
      
      const est = leerEstimacionCompleta(row, columnasEst, porcentajeFederal, porcentajeMunicipal);
      if (est) {
        estimaciones.push(est);
        // Usar totalAPagar (neto después de deducciones) en lugar de importe bruto
        pagadoFederal += est.totalAPagarFederal;
        pagadoMunicipal += est.totalAPagarMunicipal;
        
        // Acumular deducciones
        totalCincoPorMillar += est.cincoPorMillar;
        totalCincoPorMillarFederal += est.cincoPorMillarFederal;
        totalCincoPorMillarMunicipal += est.cincoPorMillarMunicipal;
        totalDosPorMillar += est.dosPorMillar;
        totalDosPorMillarFederal += est.dosPorMillarFederal;
        totalDosPorMillarMunicipal += est.dosPorMillarMunicipal;
        totalAmortizacion += est.amortizacionAnticipo;
        
        console.log(`    Estimación ${numero}: ImpEst=${est.importeEstimacion.toFixed(2)}, Amort=${est.amortizacionAnticipo.toFixed(2)}, ImpFact=${est.importeFactura.toFixed(2)}, TotalAPagar=${est.totalAPagar.toFixed(2)}`);
      }
    });
    
    const totalPagado = pagadoFederal + pagadoMunicipal;
    
    const porPagar = montoTotal - totalPagado;
    const porPagarFederal = granTotalFederal - pagadoFederal;
    const porPagarMunicipal = granTotalMunicipal - pagadoMunicipal;
    
    const porcentajeAvance = montoTotal > 0 ? (totalPagado / montoTotal) * 100 : 0;
    const porcentajeAvanceFederal = granTotalFederal > 0 ? (pagadoFederal / granTotalFederal) * 100 : 0;
    const porcentajeAvanceMunicipal = granTotalMunicipal > 0 ? (pagadoMunicipal / granTotalMunicipal) * 100 : 0;
    
    const saldoAnticipo = Math.max(0, montoAnticipo - totalAmortizacion);
    
    // Obtener pagos mensuales de la hoja RECURSOS si está disponible
    const pagosMensuales = pagosMap?.get(nombreNormalizado) || {
      enero: 0, febrero: 0, marzo: 0, abril: 0, mayo: 0, junio: 0,
      julio: 0, agosto: 0, septiembre: 0, octubre: 0, noviembre: 0, diciembre: 0
    };
    
    let estatus: 'En proceso' | 'Terminada' | 'Sin iniciar' = 'Sin iniciar';
    if (porcentajeAvance >= 100) estatus = 'Terminada';
    else if (porcentajeAvance > 0) estatus = 'En proceso';
    
    const obra: ObraConagua = {
      id: `conagua-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      nombre: nombreRaw,
      nombreNormalizado,
      localidad: String(row[columnMap.localidad] || 'Sin especificar').trim(),
      contratista: String(row[columnMap.contratista] || 'Sin asignar').trim(),
      numeroContrato: String(row[columnMap.numeroContrato] || '').trim(),
      montoFederal: granTotalFederal,
      montoMunicipal: granTotalMunicipal,
      montoTotal,
      porcentajeFederal,
      porcentajeMunicipal,
      tieneAnticipo,
      montoAnticipo,
      anticipoFederal,
      anticipoMunicipal,
      numeroFacturaAnticipo,
      saldoAnticipo,
      cincoPorMillarTotal: totalCincoPorMillar,
      cincoPorMillarFederal: totalCincoPorMillarFederal,
      cincoPorMillarMunicipal: totalCincoPorMillarMunicipal,
      dosPorMillarTotal: totalDosPorMillar,
      dosPorMillarFederal: totalDosPorMillarFederal,
      dosPorMillarMunicipal: totalDosPorMillarMunicipal,
      amortizacionTotal: totalAmortizacion,
      totalPagado,
      pagadoFederal,
      pagadoMunicipal,
      porPagar,
      porPagarFederal,
      porPagarMunicipal,
      porcentajeAvance,
      porcentajeAvanceFederal,
      porcentajeAvanceMunicipal,
      estimaciones,
      pagosMensuales,
      fechaInicio: String(row[columnMap.fechaInicio] || '').trim(),
      fechaTermino: String(row[columnMap.fechaTermino] || '').trim(),
      estatus
    };
    
    obras.push(obra);
    console.log(`  Total 5‰=${totalCincoPorMillar.toFixed(2)}, Total 2‰=${totalDosPorMillar.toFixed(2)}`);
    console.log(`  Total Pagado: ${totalPagado.toFixed(2)} (Fed: ${pagadoFederal.toFixed(2)}, Mun: ${pagadoMunicipal.toFixed(2)}), Avance: ${porcentajeAvance.toFixed(1)}%`);
  }
  
  console.log(`CONAGUA: ${obras.length} obras procesadas`);
  return obras;
}

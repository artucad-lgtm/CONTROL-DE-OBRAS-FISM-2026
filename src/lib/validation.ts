import { z } from 'zod';
import type { Obra, ObraConagua } from '@/types/obras';

// Schema for PagosMensuales
const PagosMensualesSchema = z.object({
  enero: z.number().finite().default(0),
  febrero: z.number().finite().default(0),
  marzo: z.number().finite().default(0),
  abril: z.number().finite().default(0),
  mayo: z.number().finite().default(0),
  junio: z.number().finite().default(0),
  julio: z.number().finite().default(0),
  agosto: z.number().finite().default(0),
  septiembre: z.number().finite().default(0),
  octubre: z.number().finite().default(0),
  noviembre: z.number().finite().default(0),
  diciembre: z.number().finite().default(0),
});

// Schema for Estimacion
const EstimacionSchema = z.object({
  numero: z.number().int().positive(),
  fechaInicio: z.string(),
  fechaTermino: z.string(),
  importe: z.number().finite().min(0),
  cincoPorMillar: z.number().finite().min(0),
  dosPorMillar: z.number().finite().min(0),
  amortizacion: z.number().finite().min(0),
  totalDeducciones: z.number().finite().min(0),
  totalAPagar: z.number().finite().min(0),
  aPagarContratista: z.number().finite().min(0),
  importeFactura: z.number().finite().min(0),
  numeroFactura: z.string(),
  fecha: z.string(),
});

// Valid TipoObra values
const TipoObraValues = [
  'Agua Potable',
  'Drenaje', 
  'Pavimentación Concreto',
  'Pavimentación Asfalto',
  'Electrificación',
  'Techados',
  'Escuelas/Aulas',
  'Baños/Sanitarios',
  'Puentes',
  'Otros'
] as const;

const TipoObraSchema = z.enum(TipoObraValues);

// Schema for Obra - all fields required
const ObraSchema = z.object({
  id: z.string().min(1),
  numeroObra: z.string(),
  nombre: z.string().min(1),
  nombreNormalizado: z.string(),
  localidad: z.string(),
  tipoObra: TipoObraSchema,
  supervisor: z.string(),
  contratista: z.string(),
  metaFisica: z.number().finite().min(0),
  unidadMedida: z.string(),
  numeroContrato: z.string(),
  modalidadEjecucion: z.string(),
  montoFederal: z.number().finite().min(0),
  montoEstatal: z.number().finite().min(0),
  montoMunicipal: z.number().finite().min(0),
  montoBeneficiario: z.number().finite().min(0),
  montoTotal: z.number().finite().min(0),
  montoContratado: z.number().finite().min(0),
  totalModificado: z.number().finite().min(0),
  totalAmpliado: z.number().finite().min(0),
  modificadoMunicipal: z.number().finite().min(0),
  ampliadoMunicipal: z.number().finite().min(0),
  tieneAnticipo: z.boolean(),
  montoAnticipo: z.number().finite().min(0),
  saldoAnticipo: z.number().finite().min(0),
  cincoPorMillarTotal: z.number().finite().min(0),
  dosPorMillarTotal: z.number().finite().min(0),
  amortizacionTotal: z.number().finite().min(0),
  totalPagado: z.number().finite().min(0),
  porPagar: z.number().finite(),
  porcentajeFinanciero: z.number().finite().min(0).max(200),
  estimaciones: z.array(EstimacionSchema),
  pagosMensuales: PagosMensualesSchema,
  fechaInicio: z.string(),
  fechaTermino: z.string(),
  estatus: z.enum(['En proceso', 'Terminada', 'Sin iniciar']),
  // Campos opcionales agregados para captura manual
  origen: z.enum(['excel', 'manual']).optional(),
  fuenteRecurso: z.string().optional(),
  tipoTrabajo: z.string().optional(),
  numeroProcedimiento: z.string().optional(),
  pagosRecursos: z.any().optional(),
  granTotalFederal: z.number().finite().optional(),
  granTotalMunicipal: z.number().finite().optional(),
  datosConagua: z.any().optional(),
  rfcContratista: z.string().optional(),
  bancoContratista: z.string().optional(),
  cuentaBancaria: z.string().optional(),
  clabeInterbancaria: z.string().optional(),
  tipoSociedad: z.string().optional(),
}).passthrough();

// Schema for EstimacionConagua
const EstimacionConaguaSchema = z.object({
  numero: z.number().int().positive(),
  fechaInicio: z.string(),
  fechaTermino: z.string(),
  // Importe Estimación (nuevos)
  importeEstimacion: z.number().finite().min(0).default(0),
  importeEstimacionFederal: z.number().finite().min(0).default(0),
  importeEstimacionMunicipal: z.number().finite().min(0).default(0),
  // Campos legacy
  importe: z.number().finite().min(0),
  importeFederal: z.number().finite().min(0),
  importeMunicipal: z.number().finite().min(0),
  // Deducciones
  cincoPorMillar: z.number().finite().min(0),
  cincoPorMillarFederal: z.number().finite().min(0),
  cincoPorMillarMunicipal: z.number().finite().min(0),
  dosPorMillar: z.number().finite().min(0),
  dosPorMillarFederal: z.number().finite().min(0),
  dosPorMillarMunicipal: z.number().finite().min(0),
  // Amortización legacy + nuevos
  amortizacion: z.number().finite().min(0),
  amortizacionFederal: z.number().finite().min(0),
  amortizacionMunicipal: z.number().finite().min(0),
  amortizacionAnticipo: z.number().finite().min(0).default(0),
  amortizacionAnticipoFederal: z.number().finite().min(0).default(0),
  amortizacionAnticipoMunicipal: z.number().finite().min(0).default(0),
  // Importe Factura (nuevos)
  importeFactura: z.number().finite().min(0).default(0),
  importeFacturaFederal: z.number().finite().min(0).default(0),
  importeFacturaMunicipal: z.number().finite().min(0).default(0),
  // Totales
  totalDeducciones: z.number().finite().min(0),
  totalDeduccionesFederal: z.number().finite().min(0),
  totalDeduccionesMunicipal: z.number().finite().min(0),
  totalAPagar: z.number().finite().min(0),
  totalAPagarFederal: z.number().finite().min(0),
  totalAPagarMunicipal: z.number().finite().min(0),
  // Neto contratista (nuevos)
  netoContratista: z.number().finite().min(0).default(0),
  netoContratistaFederal: z.number().finite().min(0).default(0),
  netoContratistaMunicipal: z.number().finite().min(0).default(0),
  numeroFactura: z.string(),
  fecha: z.string(),
}).passthrough();

// Schema for ObraConagua - all fields required
const ObraConaguaSchema = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1),
  nombreNormalizado: z.string(),
  localidad: z.string(),
  contratista: z.string(),
  numeroContrato: z.string(),
  montoFederal: z.number().finite().min(0),
  montoMunicipal: z.number().finite().min(0),
  montoTotal: z.number().finite().min(0),
  porcentajeFederal: z.number().finite().min(0).max(100),
  porcentajeMunicipal: z.number().finite().min(0).max(100),
  tieneAnticipo: z.boolean(),
  montoAnticipo: z.number().finite().min(0),
  anticipoFederal: z.number().finite().min(0),
  anticipoMunicipal: z.number().finite().min(0),
  saldoAnticipo: z.number().finite().min(0),
  cincoPorMillarTotal: z.number().finite().min(0),
  cincoPorMillarFederal: z.number().finite().min(0),
  cincoPorMillarMunicipal: z.number().finite().min(0),
  dosPorMillarTotal: z.number().finite().min(0),
  dosPorMillarFederal: z.number().finite().min(0),
  dosPorMillarMunicipal: z.number().finite().min(0),
  amortizacionTotal: z.number().finite().min(0),
  totalPagado: z.number().finite().min(0),
  pagadoFederal: z.number().finite().min(0),
  pagadoMunicipal: z.number().finite().min(0),
  porPagar: z.number().finite(),
  porPagarFederal: z.number().finite(),
  porPagarMunicipal: z.number().finite(),
  porcentajeAvance: z.number().finite().min(0).max(200),
  porcentajeAvanceFederal: z.number().finite().min(0).max(200),
  porcentajeAvanceMunicipal: z.number().finite().min(0).max(200),
  estimaciones: z.array(EstimacionConaguaSchema),
  pagosMensuales: PagosMensualesSchema,
  fechaInicio: z.string(),
  fechaTermino: z.string(),
  estatus: z.enum(['En proceso', 'Terminada', 'Sin iniciar']),
}).passthrough();

// Schema for the localStorage data structure
const StorageDataSchema = z.object({
  obras: z.array(ObraSchema).default([]),
  obrasConagua: z.array(ObraConaguaSchema).default([]),
  recursosAsignados: z.number().finite().min(0).default(0),
  contratadoMunicipal: z.number().finite().min(0).default(0),
  excelLoaded: z.boolean().default(false),
  supervisores: z.array(z.string()).optional(),
});

// Validated storage data with proper typing
export interface ValidatedStorageData {
  obras: Obra[];
  obrasConagua: ObraConagua[];
  recursosAsignados: number;
  contratadoMunicipal: number;
  excelLoaded: boolean;
  supervisores?: string[];
}

/**
 * Validate and parse localStorage data with Zod schema
 * Returns validated data or null if validation fails
 */
export function validateStorageData(data: unknown): ValidatedStorageData | null {
  try {
    const result = StorageDataSchema.safeParse(data);
    if (result.success) {
      return result.data as unknown as ValidatedStorageData;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Safely parse JSON from localStorage with validation
 * Returns validated data or null if parsing/validation fails
 */
export function safeParseStorageJSON(jsonString: string): ValidatedStorageData | null {
  try {
    const parsed = JSON.parse(jsonString);
    return validateStorageData(parsed);
  } catch {
    return null;
  }
}

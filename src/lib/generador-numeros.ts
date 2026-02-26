import type { Modalidad } from '@/types/obras';

export type TipoTrabajo = 'OP' | 'ADQ';

// Constantes del municipio
const MUNICIPIO_NUMERO = '245800023';
const MUNICIPIO_SIGLAS = 'MMC'; // Mexquitic de Carmona
const COORDINACION = 'CDS'; // Coordinación de Desarrollo Social
const FONDO = 'FISM';
const ESTADO = 'EST';

/**
 * Genera el número de procedimiento con formato:
 * {AD|IR|LP}-EST-245800023-FISM-{consecutivo padded 2 digits}-{año}
 * Ejemplo: AD-EST-245800023-FISM-01-2026
 */
export function generarNumeroProcedimiento(
  modalidad: Modalidad,
  consecutivo: number,
  año: number = new Date().getFullYear()
): string {
  const consecutivoStr = consecutivo.toString().padStart(2, '0');
  return `${modalidad}-${ESTADO}-${MUNICIPIO_NUMERO}-${FONDO}-${consecutivoStr}-${año}`;
}

/**
 * Genera el número de contrato con formato:
 * MMC/CDS/FISM/{AD|IR|LP}/{OP|ADQ}-{consecutivo}/{año}
 * Ejemplo: MMC/CDS/FISM/AD/OP-10/2026
 */
export function generarNumeroContrato(
  modalidad: Modalidad,
  tipoTrabajo: TipoTrabajo,
  consecutivo: number,
  año: number = new Date().getFullYear()
): string {
  return `${MUNICIPIO_SIGLAS}/${COORDINACION}/${FONDO}/${modalidad}/${tipoTrabajo}-${consecutivo}/${año}`;
}

/**
 * Extrae el consecutivo de un número de procedimiento existente
 * Ejemplo: "AD-EST-245800023-FISM-01-2026" -> 1
 */
export function extraerConsecutivoDeNumeroProcedimiento(numeroProcedimiento: string): number | null {
  const match = numeroProcedimiento.match(/-(\d+)-\d{4}$/);
  if (match) {
    return parseInt(match[1], 10);
  }
  return null;
}

/**
 * Extrae la modalidad de un número de procedimiento existente
 * Ejemplo: "AD-EST-245800023-FISM-01-2026" -> "AD"
 */
export function extraerModalidadDeNumeroProcedimiento(numeroProcedimiento: string): Modalidad | null {
  const match = numeroProcedimiento.match(/^(AD|IR|LP)-/);
  if (match) {
    return match[1] as Modalidad;
  }
  return null;
}

/**
 * Extrae el tipo de trabajo de un número de contrato existente
 * Ejemplo: "MMC/CDS/FISM/AD/OP-10/2026" -> "OP"
 */
export function extraerTipoTrabajoDeNumeroContrato(numeroContrato: string): TipoTrabajo | null {
  const match = numeroContrato.match(/\/(OP|ADQ)-\d+\//);
  if (match) {
    return match[1] as TipoTrabajo;
  }
  return null;
}

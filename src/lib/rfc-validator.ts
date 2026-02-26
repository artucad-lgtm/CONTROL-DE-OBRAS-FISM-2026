// Validador de RFC según especificaciones del SAT
// Persona Física: 13 caracteres (4 letras + 6 dígitos fecha + 3 homoclave)
// Persona Moral: 12 caracteres (3 letras + 6 dígitos fecha + 3 homoclave)

export type TipoPersonaRFC = 'FISICA' | 'MORAL';

export interface ResultadoValidacionRFC {
  valido: boolean;
  tipoDetectado: TipoPersonaRFC | null;
  mensaje: string;
  errores: string[];
}

// Patrón para Persona Física: 4 letras + 6 dígitos + 3 alfanuméricos = 13 caracteres
// Las primeras 4 letras corresponden a: 2 del apellido paterno + 1 del apellido materno + 1 del nombre
const RFC_PERSONA_FISICA = /^[A-ZÑ&]{4}\d{6}[A-Z0-9]{3}$/;

// Patrón para Persona Moral: 3 letras/caracteres + 6 dígitos + 3 alfanuméricos = 12 caracteres
// Las primeras 3 letras corresponden a las iniciales de la razón social
const RFC_PERSONA_MORAL = /^[A-ZÑ&]{3}\d{6}[A-Z0-9]{3}$/;

// Caracteres válidos para RFC
const CARACTERES_VALIDOS = /^[A-ZÑ&0-9]+$/;

/**
 * Valida un RFC según las especificaciones del SAT
 * @param rfc - El RFC a validar
 * @returns Resultado de la validación con tipo detectado y mensajes
 */
export function validarRFC(rfc: string): ResultadoValidacionRFC {
  const errores: string[] = [];
  
  if (!rfc || typeof rfc !== 'string') {
    return {
      valido: false,
      tipoDetectado: null,
      mensaje: 'RFC vacío',
      errores: ['El RFC es requerido'],
    };
  }
  
  // Limpiar y normalizar el RFC
  const rfcLimpio = rfc.trim().toUpperCase().replace(/\s/g, '');
  
  // Verificar longitud
  if (rfcLimpio.length < 12) {
    return {
      valido: false,
      tipoDetectado: null,
      mensaje: 'RFC incompleto',
      errores: ['El RFC debe tener al menos 12 caracteres'],
    };
  }
  
  if (rfcLimpio.length > 13) {
    return {
      valido: false,
      tipoDetectado: null,
      mensaje: 'RFC demasiado largo',
      errores: ['El RFC no puede tener más de 13 caracteres'],
    };
  }
  
  // Verificar caracteres válidos
  if (!CARACTERES_VALIDOS.test(rfcLimpio)) {
    return {
      valido: false,
      tipoDetectado: null,
      mensaje: 'RFC con caracteres inválidos',
      errores: ['El RFC contiene caracteres no permitidos'],
    };
  }
  
  // Extraer y validar la fecha (posiciones 4-5-6-7-8-9 para persona física, 3-4-5-6-7-8 para moral)
  const fechaInicio = rfcLimpio.length === 13 ? 4 : 3;
  const fechaStr = rfcLimpio.substring(fechaInicio, fechaInicio + 6);
  
  const año = parseInt(fechaStr.substring(0, 2), 10);
  const mes = parseInt(fechaStr.substring(2, 4), 10);
  const dia = parseInt(fechaStr.substring(4, 6), 10);
  
  // Validar mes (01-12)
  if (mes < 1 || mes > 12) {
    errores.push(`Mes inválido en RFC: ${mes}`);
  }
  
  // Validar día (01-31)
  if (dia < 1 || dia > 31) {
    errores.push(`Día inválido en RFC: ${dia}`);
  }
  
  // Verificar formato según longitud
  if (rfcLimpio.length === 13) {
    // Persona Física
    if (RFC_PERSONA_FISICA.test(rfcLimpio)) {
      if (errores.length === 0) {
        return {
          valido: true,
          tipoDetectado: 'FISICA',
          mensaje: 'RFC válido - Persona Física',
          errores: [],
        };
      }
    } else {
      errores.push('El formato no corresponde a Persona Física');
    }
  } else if (rfcLimpio.length === 12) {
    // Persona Moral
    if (RFC_PERSONA_MORAL.test(rfcLimpio)) {
      if (errores.length === 0) {
        return {
          valido: true,
          tipoDetectado: 'MORAL',
          mensaje: 'RFC válido - Persona Moral',
          errores: [],
        };
      }
    } else {
      errores.push('El formato no corresponde a Persona Moral');
    }
  }
  
  // Si hay errores de validación
  if (errores.length > 0) {
    return {
      valido: false,
      tipoDetectado: rfcLimpio.length === 13 ? 'FISICA' : 'MORAL',
      mensaje: 'RFC con formato inválido',
      errores,
    };
  }
  
  return {
    valido: false,
    tipoDetectado: null,
    mensaje: 'RFC con formato no reconocido',
    errores: ['El formato del RFC no es válido'],
  };
}

/**
 * Detecta el tipo de persona basado en la longitud del RFC
 * @param rfc - El RFC a analizar
 * @returns El tipo de persona detectado o null
 */
export function detectarTipoPersonaPorRFC(rfc: string): TipoPersonaRFC | null {
  if (!rfc) return null;
  
  const rfcLimpio = rfc.trim().toUpperCase().replace(/\s/g, '');
  
  if (rfcLimpio.length === 13) return 'FISICA';
  if (rfcLimpio.length === 12) return 'MORAL';
  
  return null;
}

/**
 * Formatea un RFC a mayúsculas y sin espacios
 * @param rfc - El RFC a formatear
 * @returns El RFC formateado
 */
export function formatearRFC(rfc: string): string {
  if (!rfc) return '';
  return rfc.trim().toUpperCase().replace(/\s/g, '');
}

/**
 * Verifica si un RFC corresponde a Persona Física
 * @param rfc - El RFC a verificar
 * @returns true si es Persona Física
 */
export function esPersonaFisica(rfc: string): boolean {
  return detectarTipoPersonaPorRFC(rfc) === 'FISICA';
}

/**
 * Verifica si un RFC corresponde a Persona Moral
 * @param rfc - El RFC a verificar
 * @returns true si es Persona Moral
 */
export function esPersonaMoral(rfc: string): boolean {
  return detectarTipoPersonaPorRFC(rfc) === 'MORAL';
}

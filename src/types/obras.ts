// Tipos de obra disponibles
export type TipoObra = 
  | 'Agua Potable'
  | 'Drenaje'
  | 'Pavimentación Concreto'
  | 'Pavimentación Asfalto'
  | 'Electrificación'
  | 'Techados'
  | 'Escuelas/Aulas'
  | 'Baños/Sanitarios'
  | 'Puentes'
  | 'Otros';

// Supervisores conocidos
export type Supervisor = 'ARQ. FLOR' | 'ARQ. ALAN' | 'ING. RONALDO' | 'Otro';

// Roles del sistema
export type UserRole = 'administrador' | 'presidente' | 'codesol' | 'tesoreria';

// Modalidades de procedimiento
export type Modalidad = 'AD' | 'IR' | 'LP';

// Tipo de trabajo (para número de contrato)
export type TipoTrabajo = 'OP' | 'ADQ';

// Tipo de persona
export type TipoPersona = 'FISICA' | 'MORAL';

// ============= FIANZA =============
export interface Fianza {
  numero: string;
  fecha: string;
  monto: number;
}

// ============= ESTIMACIÓN INDIVIDUAL =============
export interface Estimacion {
  numero: number;
  fechaInicio: string;
  fechaTermino: string;
  importe: number;
  cincoPorMillar: number;
  dosPorMillar: number;
  amortizacion: number;
  totalDeducciones: number;
  totalAPagar: number;
  aPagarContratista: number;
  importeFactura: number;
  numeroFactura: string;
  fecha: string;
}

// ============= PAGOS MENSUALES =============
export interface PagosMensuales {
  enero: number;
  febrero: number;
  marzo: number;
  abril: number;
  mayo: number;
  junio: number;
  julio: number;
  agosto: number;
  septiembre: number;
  octubre: number;
  noviembre: number;
  diciembre: number;
}

// ============= PAGO COMPLEMENTARIO =============
export interface PagoComplementario {
  montoPagado: number;
  fechaPago: string;
  referenciaPago: string;
}

// ============= PAGO DE RECURSO (Control de Pagos) =============
export interface PagoRecurso {
  id: string;
  tipo: 'anticipo' | 'estimacion_contratista' | 'cinco_millar' | 'dos_millar';
  concepto: string;
  destinatario: 'Contratista' | 'Contraloría' | 'CMIC';
  monto: number;           // Monto a pagar (calculado automáticamente)
  montoPagado: number;     // Monto efectivamente pagado (capturado por usuario)
  fechaPago: string;
  referenciaPago: string;
  pagado: boolean;
  estimacionNumero?: number;
  fuenteRecurso?: 'Federal' | 'Estatal' | 'Municipal' | 'Beneficiario';
  pagosComplementarios?: PagoComplementario[];
}

// ============= PAGO MENSUAL DETALLADO (RECURSOS) =============
export interface PagoMensualDetallado {
  mes: string;
  pagadoContratista: number;
  concepto?: string;
  cincoPorMillar: number;
  dosPorMillar: number;
}

// ============= DATOS CONAGUA =============
export interface DatosConagua {
  aplicaConagua: boolean;
  
  // Ahorros (Autorizado - Modificado)
  ahorroFederal: number;
  ahorroEstatal: number;
  ahorroMunicipal: number;
  ahorroBeneficiario: number;
  totalAhorro: number;
  
  // Porcentajes de aportación
  porcentajeFederal: number;
  porcentajeEstatal: number;
  porcentajeMunicipal: number;
  porcentajeBeneficiario: number;
  
  // 5 al Millar dividido
  cincoPorMillarTotal: number;
  cincoPorMillarFederal: number;
  cincoPorMillarEstatal: number;
  cincoPorMillarMunicipal: number;
  cincoPorMillarBeneficiario: number;
  
  // 2 al Millar dividido
  dosPorMillarTotal: number;
  dosPorMillarFederal: number;
  dosPorMillarEstatal: number;
  dosPorMillarMunicipal: number;
  dosPorMillarBeneficiario: number;
  
  // Anticipo dividido
  anticipoTotal: number;
  anticipoFederal: number;
  anticipoEstatal: number;
  anticipoMunicipal: number;
  anticipoBeneficiario: number;
  
  // Total a Pagar dividido
  totalAPagarTotal: number;
  totalAPagarFederal: number;
  totalAPagarEstatal: number;
  totalAPagarMunicipal: number;
  totalAPagarBeneficiario: number;
}

// ============= OBRA PRINCIPAL =============
export interface Obra {
  id: string;
  origen?: 'excel' | 'manual';
  
  // ==========================================
  // SECCION 1: IDENTIFICACION Y PROCEDIMIENTO
  // ==========================================
  numeroObra: string;
  nombre: string;
  nombreNormalizado: string;
  localidad: string;
  modalidad?: Modalidad;
  tipoTrabajo?: TipoTrabajo;
  numeroProcedimiento?: string;
  fechaProcedimiento?: string;
  descripcion?: string;
  supervisor: string;
  tipoObra: TipoObra;
  
  // ==========================================
  // SECCION 2: MONTOS AUTORIZADOS
  // ==========================================
  autorizadoFederal?: number;
  autorizadoEstatal?: number;
  autorizadoMunicipal?: number;
  autorizadoBeneficiario?: number;
  totalAutorizado?: number;
  cargosRetenidosAdministrativos?: number;
  
  // ==========================================
  // SECCION 3: OFICIO Y CONSEJO
  // ==========================================
  oficioAutorizacion?: string;
  fechaOficio?: string;
  actaConsejo?: string;
  fechaConsejo?: string;
  
  // ==========================================
  // SECCION 4: MONTOS MODIFICADOS
  // ==========================================
  montoFederal: number;
  montoEstatal: number;
  montoMunicipal: number;
  montoBeneficiario: number;
  montoTotal: number;
  
  // ==========================================
  // SECCION 5: DATOS DEL CONTRATO
  // ==========================================
  numeroContrato: string;
  fechaContrato?: string;
  
  // ==========================================
  // SECCION 6: DATOS DEL CONTRATISTA
  // ==========================================
  contratista: string;
  tipoPersona?: TipoPersona;
  reuc?: string;
  actaConstitutiva?: string;
  rfc?: string;
  direccionContratista?: string;
  giro?: string;
  tipoSociedad?: string;
  correoContratista?: string;
  representanteLegal?: string;
  cuentaBancaria?: string;
  clabeInterbancaria?: string;
  banco?: string;
  
  // ==========================================
  // SECCION 7: MONTOS ADJUDICADOS
  // ==========================================
  montoAdjudicadoConIva?: number;
  iva?: number;
  montoAdjudicadoSinIva?: number;
  montoContratado: number;
  
  // ==========================================
  // SECCION 8: AMPLIACIONES
  // ==========================================
  ampliacionFederal?: number;
  ampliacionEstatal?: number;
  ampliacionMunicipal?: number;
  ampliacionBeneficiario?: number;
  ampliacionContratoConIva?: number;
  convenioModificatorio?: string;
  fechaConvenio?: string;
  totalModificado: number;
  totalAmpliado: number;
  modificadoMunicipal: number;
  ampliadoMunicipal: number;
  
  // ==========================================
  // SECCION 9: GRAN TOTALES (calculados)
  // ==========================================
  granTotalFederal?: number;
  granTotalEstatal?: number;
  granTotalMunicipal?: number;
  granTotalBeneficiarios?: number;
  granTotalConAmpliacion?: number;
  
  // ==========================================
  // SECCION 10: DEDUCCIONES GENERALES
  // ==========================================
  aplicaCincoPorMillar?: boolean;
  aplicaDosPorMillar?: boolean;
  cincoPorMillarTotal: number;
  dosPorMillarTotal: number;
  amortizacionTotal: number;
  
  // ==========================================
  // SECCION 11: ANTICIPO
  // ==========================================
  tieneAnticipo: boolean;
  montoAnticipo: number;
  numeroFacturaAnticipo?: string;
  fechaFacturaAnticipo?: string;
  totalAPagarAnticipo?: number;
  saldoAnticipo: number;
  
  // ==========================================
  // SECCION 12: FECHAS DEL PROYECTO
  // ==========================================
  fechaInicio: string;
  fechaTermino: string;
  numeroDias?: number;
  
  // ==========================================
  // SECCION 13: FIANZAS
  // ==========================================
  fianzaAnticipo?: Fianza;
  fianzaGarantia?: Fianza;
  fianzaVicios?: Fianza;
  
  // ==========================================
  // SECCION 14: ESTIMACIONES (1-10)
  // ==========================================
  estimaciones: Estimacion[];
  
  // ==========================================
  // SECCION 15: CONAGUA (Opcional)
  // ==========================================
  datosConagua?: DatosConagua;
  
  // ==========================================
  // SECCION 16: RECURSOS (Pagos Mensuales)
  // ==========================================
  pagosMensuales: PagosMensuales;
  pagosMensualesDetallados?: PagoMensualDetallado[];
  pagosRecursos?: PagoRecurso[];
  
  // ==========================================
  // SECCION 17: RESUMEN
  // ==========================================
  totalPagado: number;
  porPagar: number;
  porcentajeFinanciero: number;
  porcentajePagado?: number;
  estatus: 'En proceso' | 'Terminada' | 'Sin iniciar';
  
  // ==========================================
  // DATOS ADICIONALES (Legacy)
  // ==========================================
  metaFisica: number;
  unidadMedida: string;
  modalidadEjecucion: string;
}

// Resumen por supervisor
export interface ResumenSupervisor {
  nombre: string;
  obrasAsignadas: number;
  montoTotalContratado: number;
  montoPagado: number;
  saldo: number;
  porcentajeAvance: number;
}

// Resumen por contratista
export interface ResumenContratista {
  nombre: string;
  contratosOtorgados: number;
  montoTotalContratado: number;
  montoPagado: number;
  saldo: number;
  porcentajeAvance: number;
}

// Resumen por tipo de obra
export interface ResumenTipoObra {
  tipo: TipoObra;
  cantidad: number;
  montoTotal: number;
  montoPagado: number;
  saldo: number;
  porcentajeAvance: number;
}

// Resumen financiero municipal
export interface ResumenFinanciero {
  presupuestoTotal: number;
  totalPagado: number;
  disponible: number;
  porcentajeEjecucion: number;
  porFuente: {
    federal: number;
    estatal: number;
    municipal: number;
    beneficiario: number;
  };
  porMes: PagosMensuales;
}

// Permisos por rol
export interface Permisos {
  cargarExcel: boolean;
  verObras: boolean;
  verDashboards: boolean;
  descargarPDF: boolean;
  editarAnticipo: boolean;
  verFinanciero: boolean;
}

// ============= TIPOS CONAGUA =============

// Estimación CONAGUA con división federal/municipal
export interface EstimacionConagua {
  numero: number;
  numeroFactura: string;
  fecha: string;
  fechaInicio: string;
  fechaTermino: string;
  
  // IMPORTE DE ESTIMACIÓN (monto bruto con IVA)
  importeEstimacion: number;
  importeEstimacionFederal: number;
  importeEstimacionMunicipal: number;
  
  // Deducciones calculadas
  cincoPorMillar: number;
  cincoPorMillarFederal: number;
  cincoPorMillarMunicipal: number;
  dosPorMillar: number;
  dosPorMillarFederal: number;
  dosPorMillarMunicipal: number;
  
  // AMORTIZACIÓN DE ANTICIPO
  amortizacionAnticipo: number;
  amortizacionAnticipoFederal: number;
  amortizacionAnticipoMunicipal: number;
  
  // IMPORTE FACTURA = Importe Estimación - Amortización
  importeFactura: number;
  importeFacturaFederal: number;
  importeFacturaMunicipal: number;
  
  // TOTAL A PAGAR = Importe Factura - 5‰ - 2‰
  totalAPagar: number;
  totalAPagarFederal: number;
  totalAPagarMunicipal: number;
  
  // Total deducciones
  totalDeducciones: number;
  totalDeduccionesFederal: number;
  totalDeduccionesMunicipal: number;
  
  // Campos legacy
  importe: number;
  importeFederal: number;
  importeMunicipal: number;
  netoContratista: number;
  netoContratistaFederal: number;
  netoContratistaMunicipal: number;
  amortizacion: number;
  amortizacionFederal: number;
  amortizacionMunicipal: number;
}

// Obra CONAGUA
export interface ObraConagua {
  id: string;
  nombre: string;
  nombreNormalizado: string;
  localidad: string;
  contratista: string;
  numeroContrato: string;
  
  // Aportaciones
  montoFederal: number;
  montoMunicipal: number;
  montoTotal: number;
  porcentajeFederal: number;
  porcentajeMunicipal: number;
  
  // Anticipo
  tieneAnticipo: boolean;
  montoAnticipo: number;
  anticipoFederal: number;
  anticipoMunicipal: number;
  numeroFacturaAnticipo: string;
  saldoAnticipo: number;
  
  // Totales de deducciones
  cincoPorMillarTotal: number;
  cincoPorMillarFederal: number;
  cincoPorMillarMunicipal: number;
  dosPorMillarTotal: number;
  dosPorMillarFederal: number;
  dosPorMillarMunicipal: number;
  amortizacionTotal: number;
  
  // Pagos
  totalPagado: number;
  pagadoFederal: number;
  pagadoMunicipal: number;
  porPagar: number;
  porPagarFederal: number;
  porPagarMunicipal: number;
  
  // Avance
  porcentajeAvance: number;
  porcentajeAvanceFederal: number;
  porcentajeAvanceMunicipal: number;
  
  // Estimaciones
  estimaciones: EstimacionConagua[];
  
  // Pagos mensuales
  pagosMensuales: PagosMensuales;
  
  // Fechas
  fechaInicio: string;
  fechaTermino: string;
  estatus: 'En proceso' | 'Terminada' | 'Sin iniciar';
}

// ============= TIPOS DE ALERTAS =============

export type SeveridadAlerta = 'critica' | 'advertencia' | 'info';

export interface Alerta {
  id: string;
  tipo: 'exceso_gasto' | 'recursos_agotados' | 'retraso_pagos' | 'sin_estimaciones' | 'obra_completada' | 'alto_consumo';
  severidad: SeveridadAlerta;
  titulo: string;
  mensaje: string;
  obraId?: string;
  obraNombre?: string;
  valorActual?: number;
  valorLimite?: number;
}

// Configuración del usuario
export interface UserConfig {
  role: UserRole;
  permisos: Permisos;
  logoUrl?: string;
}

// Estado global de la aplicación
export interface AppState {
  obras: Obra[];
  userConfig: UserConfig;
  excelLoaded: boolean;
  selectedSheets: {
    recursos: string | null;
    obrasAcciones: string | null;
  };
}

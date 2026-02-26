import type { Obra, ObraConagua, EstimacionConagua, PagosMensuales } from '@/types/obras';

/**
 * Convierte una Obra con datosConagua.aplicaConagua = true a ObraConagua
 * para que aparezca en el Dashboard CONAGUA
 */
export function convertirObraAConagua(obra: Obra): ObraConagua | null {
  if (!obra.datosConagua?.aplicaConagua) return null;

  const pctFederal = (obra.datosConagua.porcentajeFederal || 0) / 100;
  const pctMunicipal = (obra.datosConagua.porcentajeMunicipal || 0) / 100;

  // Si no hay porcentajes calculados, intentar calcularlos
  let pctFed = pctFederal;
  let pctMun = pctMunicipal;
  
  if (pctFed === 0 && pctMun === 0) {
    const federalPlusMunicipal = obra.montoFederal + obra.montoMunicipal;
    if (federalPlusMunicipal > 0) {
      pctFed = obra.montoFederal / federalPlusMunicipal;
      pctMun = obra.montoMunicipal / federalPlusMunicipal;
    }
  }

  // Convertir estimaciones con desglose federal/municipal
  const estimaciones: EstimacionConagua[] = obra.estimaciones.map(est => {
    const importeEstimacion = est.importe;
    const baseParaMillares = importeEstimacion / 1.16;
    
    // Calcular deducciones correctamente según Excel
    const cincoPorMillar = baseParaMillares * 0.005;
    const dosPorMillar = baseParaMillares * 0.002;
    const amortizacionAnticipo = est.amortizacion;
    
    // Importe Factura = Importe Estimación - Amortización
    const importeFactura = importeEstimacion - amortizacionAnticipo;
    
    // Total a Pagar = Importe Factura - 5‰ - 2‰
    const totalAPagar = importeFactura - cincoPorMillar - dosPorMillar;
    
    // Total deducciones
    const totalDeducciones = cincoPorMillar + dosPorMillar + amortizacionAnticipo;

    return {
      numero: est.numero,
      numeroFactura: est.numeroFactura,
      fecha: est.fecha,
      fechaInicio: est.fechaInicio,
      fechaTermino: est.fechaTermino,
      
      // IMPORTE DE ESTIMACIÓN
      importeEstimacion,
      importeEstimacionFederal: importeEstimacion * pctFed,
      importeEstimacionMunicipal: importeEstimacion * pctMun,
      
      // 5 al Millar
      cincoPorMillar,
      cincoPorMillarFederal: cincoPorMillar * pctFed,
      cincoPorMillarMunicipal: cincoPorMillar * pctMun,
      
      // 2 al Millar
      dosPorMillar,
      dosPorMillarFederal: dosPorMillar * pctFed,
      dosPorMillarMunicipal: dosPorMillar * pctMun,
      
      // AMORTIZACIÓN DE ANTICIPO
      amortizacionAnticipo,
      amortizacionAnticipoFederal: amortizacionAnticipo * pctFed,
      amortizacionAnticipoMunicipal: amortizacionAnticipo * pctMun,
      
      // IMPORTE FACTURA
      importeFactura,
      importeFacturaFederal: importeFactura * pctFed,
      importeFacturaMunicipal: importeFactura * pctMun,
      
      // TOTAL A PAGAR
      totalAPagar,
      totalAPagarFederal: totalAPagar * pctFed,
      totalAPagarMunicipal: totalAPagar * pctMun,
      
      // Total deducciones
      totalDeducciones,
      totalDeduccionesFederal: totalDeducciones * pctFed,
      totalDeduccionesMunicipal: totalDeducciones * pctMun,
      
      // Campos legacy
      importe: importeEstimacion,
      importeFederal: importeEstimacion * pctFed,
      importeMunicipal: importeEstimacion * pctMun,
      netoContratista: totalAPagar,
      netoContratistaFederal: totalAPagar * pctFed,
      netoContratistaMunicipal: totalAPagar * pctMun,
      amortizacion: amortizacionAnticipo,
      amortizacionFederal: amortizacionAnticipo * pctFed,
      amortizacionMunicipal: amortizacionAnticipo * pctMun,
    };
  });

  // Calcular totales de deducciones
  const cincoPorMillarTotal = estimaciones.reduce((sum, e) => sum + e.cincoPorMillar, 0);
  const dosPorMillarTotal = estimaciones.reduce((sum, e) => sum + e.dosPorMillar, 0);
  const amortizacionTotal = estimaciones.reduce((sum, e) => sum + e.amortizacionAnticipo, 0);
  const totalPagado = estimaciones.reduce((sum, e) => sum + e.totalAPagar, 0);

  // Calcular pagados por fuente
  const pagadoFederal = totalPagado * pctFed;
  const pagadoMunicipal = totalPagado * pctMun;

  // Monto total y por pagar
  const montoTotal = obra.montoFederal + obra.montoMunicipal;
  const porPagar = montoTotal - totalPagado - obra.montoAnticipo;

  // Porcentajes de avance
  const porcentajeAvance = montoTotal > 0 ? ((totalPagado + obra.montoAnticipo) / montoTotal) * 100 : 0;

  const pagosMensuales: PagosMensuales = obra.pagosMensuales || {
    enero: 0, febrero: 0, marzo: 0, abril: 0,
    mayo: 0, junio: 0, julio: 0, agosto: 0,
    septiembre: 0, octubre: 0, noviembre: 0, diciembre: 0
  };

  return {
    id: obra.id,
    nombre: obra.nombre,
    nombreNormalizado: obra.nombreNormalizado,
    localidad: obra.localidad,
    contratista: obra.contratista,
    numeroContrato: obra.numeroContrato,
    
    // Aportaciones
    montoFederal: obra.montoFederal,
    montoMunicipal: obra.montoMunicipal,
    montoTotal,
    porcentajeFederal: pctFed * 100,
    porcentajeMunicipal: pctMun * 100,
    
    // Anticipo
    tieneAnticipo: obra.tieneAnticipo,
    montoAnticipo: obra.montoAnticipo,
    anticipoFederal: obra.montoAnticipo * pctFed,
    anticipoMunicipal: obra.montoAnticipo * pctMun,
    numeroFacturaAnticipo: obra.numeroFacturaAnticipo || '',
    saldoAnticipo: obra.saldoAnticipo,
    
    // Totales de deducciones
    cincoPorMillarTotal,
    cincoPorMillarFederal: cincoPorMillarTotal * pctFed,
    cincoPorMillarMunicipal: cincoPorMillarTotal * pctMun,
    dosPorMillarTotal,
    dosPorMillarFederal: dosPorMillarTotal * pctFed,
    dosPorMillarMunicipal: dosPorMillarTotal * pctMun,
    amortizacionTotal,
    
    // Pagos
    totalPagado,
    pagadoFederal,
    pagadoMunicipal,
    porPagar,
    porPagarFederal: porPagar * pctFed,
    porPagarMunicipal: porPagar * pctMun,
    
    // Avance
    porcentajeAvance,
    porcentajeAvanceFederal: porcentajeAvance,
    porcentajeAvanceMunicipal: porcentajeAvance,
    
    // Estimaciones
    estimaciones,
    
    // Pagos mensuales
    pagosMensuales,
    
    // Fechas
    fechaInicio: obra.fechaInicio,
    fechaTermino: obra.fechaTermino,
    estatus: obra.estatus,
  };
}

/**
 * Elimina una obra CONAGUA del array por ID
 */
export function eliminarObraConaguaPorId(
  obrasConagua: ObraConagua[],
  obraId: string
): ObraConagua[] {
  return obrasConagua.filter(o => o.id !== obraId);
}

/**
 * Actualiza o agrega una obra CONAGUA en el array
 */
export function upsertObraConagua(
  obrasConagua: ObraConagua[],
  nuevaObra: ObraConagua
): ObraConagua[] {
  const existente = obrasConagua.findIndex(o => o.id === nuevaObra.id);
  if (existente >= 0) {
    return obrasConagua.map((o, i) => i === existente ? nuevaObra : o);
  }
  return [...obrasConagua, nuevaObra];
}

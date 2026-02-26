import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Obra, ResumenSupervisor, ResumenContratista, ResumenTipoObra, ResumenFinanciero, ObraConagua } from '@/types/obras';

// Formatear moneda
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2
  }).format(value);
}

// Formatear porcentaje
export function formatPercentage(value: number): string {
  return `${value.toFixed(2)}%`;
}

// Configuración base del PDF
function createPDF(title: string, logoUrl?: string): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter'
  });
  
  // Encabezado
  doc.setFillColor(27, 115, 95); // Verde esmeralda institucional FISM 2026
  doc.rect(0, 0, 220, 35, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('H. AYUNTAMIENTO DE MEXQUITIC DE CARMONA', 105, 15, { align: 'center' });
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text('Sistema de Control de Obras Públicas FISM 2026', 105, 23, { align: 'center' });
  
  // Título con wrap automático
  doc.setFontSize(10);
  const titleLines = doc.splitTextToSize(title, 180);
  doc.text(titleLines, 105, 30, { align: 'center' });
  
  // Fecha de generación
  doc.setTextColor(100, 100, 100);
  doc.setFontSize(8);
  const fecha = new Date().toLocaleDateString('es-MX', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  doc.text(`Generado: ${fecha}`, 200, 42, { align: 'right' });
  
  return doc;
}

// Pie de página
function addFooter(doc: jsPDF, pageNumber: number, totalPages: number) {
  const pageHeight = doc.internal.pageSize.height;
  
  doc.setDrawColor(27, 115, 95); // Verde esmeralda
  doc.line(10, pageHeight - 15, 200, pageHeight - 15);
  
  doc.setTextColor(100, 100, 100);
  doc.setFontSize(8);
  doc.text('Presidencia Municipal de Mexquitic de Carmona, S.L.P.', 10, pageHeight - 10);
  doc.text(`Página ${pageNumber} de ${totalPages}`, 200, pageHeight - 10, { align: 'right' });
}

// Generar reporte individual de obra
export function generarReporteObra(obra: Obra, logoUrl?: string): void {
  const doc = createPDF(`Reporte de Obra: ${obra.nombre}`, logoUrl);
  
  let yPos = 50;
  
  // Información general
  doc.setTextColor(26, 54, 93);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('INFORMACIÓN GENERAL', 10, yPos);
  yPos += 8;
  
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  
  const infoGeneral = [
    ['Nombre de la Obra:', obra.nombre],
    ['Localidad:', obra.localidad],
    ['Tipo de Obra:', obra.tipoObra],
    ['Supervisor:', obra.supervisor],
    ['Contratista:', obra.contratista],
    ['Estatus:', obra.estatus],
  ];
  
  infoGeneral.forEach(([label, value]) => {
    doc.setFont('helvetica', 'bold');
    doc.text(label, 10, yPos);
    doc.setFont('helvetica', 'normal');
    
    // Usar splitTextToSize para wrap automático
    const maxWidth = 140;
    const textLines = doc.splitTextToSize(String(value), maxWidth);
    doc.text(textLines, 50, yPos);
    yPos += textLines.length * 5 + 2;
  });
  
  yPos += 5;
  
  // Montos
  doc.setTextColor(26, 54, 93);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('INFORMACIÓN FINANCIERA', 10, yPos);
  yPos += 8;
  
  autoTable(doc, {
    startY: yPos,
    head: [['Concepto', 'Monto']],
    body: [
      ['Monto Federal', formatCurrency(obra.montoFederal)],
      ['Monto Estatal', formatCurrency(obra.montoEstatal)],
      ['Monto Municipal', formatCurrency(obra.montoMunicipal)],
      ['Aportación Beneficiario', formatCurrency(obra.montoBeneficiario)],
      ['MONTO TOTAL', formatCurrency(obra.montoTotal)],
      ['Monto Contratado', formatCurrency(obra.montoContratado)],
      ['Total Pagado', formatCurrency(obra.totalPagado)],
      ['Por Pagar', formatCurrency(obra.porPagar)],
      ['% Avance Financiero', formatPercentage(obra.porcentajeFinanciero)],
    ],
    headStyles: { fillColor: [26, 54, 93] },
    alternateRowStyles: { fillColor: [245, 245, 245] },
    margin: { left: 10, right: 10 },
  });
  
  yPos = (doc as any).lastAutoTable.finalY + 10;
  
  // Anticipo
  if (obra.tieneAnticipo) {
    doc.setTextColor(26, 54, 93);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('ANTICIPO', 10, yPos);
    yPos += 8;
    
    autoTable(doc, {
      startY: yPos,
      head: [['Concepto', 'Monto']],
      body: [
        ['Anticipo (30%)', formatCurrency(obra.montoAnticipo)],
        ['Saldo por Amortizar', formatCurrency(obra.saldoAnticipo)],
        ['Amortizado', formatCurrency(obra.montoAnticipo - obra.saldoAnticipo)],
      ],
      headStyles: { fillColor: [45, 90, 50] },
      margin: { left: 10, right: 10 },
    });
    
    yPos = (doc as any).lastAutoTable.finalY + 10;
  }
  
  // Estimaciones
  if (obra.estimaciones.length > 0) {
    if (yPos > 200) {
      doc.addPage();
      yPos = 20;
    }
    
    doc.setTextColor(26, 54, 93);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('ESTIMACIONES', 10, yPos);
    yPos += 8;
    
    autoTable(doc, {
      startY: yPos,
      head: [['#', 'Importe', '5‰', '2‰', 'Amortización', 'Deducciones', 'A Pagar Contratista']],
      body: obra.estimaciones.map(est => [
        est.numero.toString(),
        formatCurrency(est.importe),
        formatCurrency(est.cincoPorMillar),
        formatCurrency(est.dosPorMillar),
        formatCurrency(est.amortizacion),
        formatCurrency(est.totalDeducciones),
        formatCurrency(est.aPagarContratista),
      ]),
      headStyles: { fillColor: [26, 54, 93], fontSize: 8 },
      bodyStyles: { fontSize: 8 },
      margin: { left: 10, right: 10 },
    });
  }
  
  // Agregar pie de página
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    addFooter(doc, i, pageCount);
  }
  
  // Nombre de archivo más corto pero descriptivo
  const nombreArchivo = obra.numeroObra 
    ? `Obra_${obra.numeroObra}` 
    : `Obra_${obra.nombre.substring(0, 50).replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ\s]/g, '').trim().replace(/\s+/g, '_')}`;
  doc.save(`${nombreArchivo}.pdf`);
}

// Generar reporte por supervisor
export function generarReporteSupervisor(
  supervisor: ResumenSupervisor, 
  obras: Obra[],
  logoUrl?: string
): void {
  const doc = createPDF(`Reporte de Supervisor: ${supervisor.nombre}`, logoUrl);
  
  let yPos = 50;
  
  // Resumen
  doc.setTextColor(26, 54, 93);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('RESUMEN', 10, yPos);
  yPos += 8;
  
  autoTable(doc, {
    startY: yPos,
    head: [['Métrica', 'Valor']],
    body: [
      ['Obras Asignadas', supervisor.obrasAsignadas.toString()],
      ['Monto Total Contratado', formatCurrency(supervisor.montoTotalContratado)],
      ['Monto Pagado', formatCurrency(supervisor.montoPagado)],
      ['Saldo', formatCurrency(supervisor.saldo)],
      ['% Avance', formatPercentage(supervisor.porcentajeAvance)],
    ],
    headStyles: { fillColor: [26, 54, 93] },
    margin: { left: 10, right: 10 },
  });
  
  yPos = (doc as any).lastAutoTable.finalY + 10;
  
  // Lista de obras
  doc.setTextColor(26, 54, 93);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('OBRAS ASIGNADAS', 10, yPos);
  yPos += 8;
  
  autoTable(doc, {
    startY: yPos,
    head: [['Obra', 'Localidad', 'Monto', 'Pagado', '%']],
    body: obras.map(o => [
      o.nombre,
      o.localidad,
      formatCurrency(o.montoTotal),
      formatCurrency(o.totalPagado),
      formatPercentage(o.porcentajeFinanciero),
    ]),
    headStyles: { fillColor: [26, 54, 93], fontSize: 8 },
    bodyStyles: { fontSize: 7 },
    columnStyles: {
      0: { cellWidth: 70 },  // Obra - ancho para wrap
      1: { cellWidth: 30 },  // Localidad
      2: { cellWidth: 30 },  // Monto
      3: { cellWidth: 30 },  // Pagado
      4: { cellWidth: 20 },  // %
    },
    margin: { left: 10, right: 10 },
    styles: { overflow: 'linebreak' },
  });
  
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    addFooter(doc, i, pageCount);
  }
  
  doc.save(`Supervisor_${supervisor.nombre.replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ\s]/g, '').replace(/\s+/g, '_')}.pdf`);
}

// Generar reporte financiero municipal
export function generarReporteFinanciero(
  resumen: ResumenFinanciero,
  obras: Obra[],
  logoUrl?: string
): void {
  const doc = createPDF('Reporte Financiero Municipal', logoUrl);
  
  let yPos = 50;
  
  // Resumen ejecutivo
  doc.setTextColor(26, 54, 93);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('RESUMEN EJECUTIVO', 10, yPos);
  yPos += 8;
  
  autoTable(doc, {
    startY: yPos,
    head: [['Concepto', 'Monto']],
    body: [
      ['Presupuesto Total', formatCurrency(resumen.presupuestoTotal)],
      ['Total Ejercido', formatCurrency(resumen.totalPagado)],
      ['Disponible', formatCurrency(resumen.disponible)],
      ['% Ejecución', formatPercentage(resumen.porcentajeEjecucion)],
    ],
    headStyles: { fillColor: [26, 54, 93] },
    margin: { left: 10, right: 10 },
  });
  
  yPos = (doc as any).lastAutoTable.finalY + 10;
  
  // Por fuente de financiamiento
  doc.setTextColor(26, 54, 93);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('POR FUENTE DE FINANCIAMIENTO', 10, yPos);
  yPos += 8;
  
  autoTable(doc, {
    startY: yPos,
    head: [['Fuente', 'Monto', '%']],
    body: [
      ['Federal', formatCurrency(resumen.porFuente.federal), 
        formatPercentage((resumen.porFuente.federal / resumen.presupuestoTotal) * 100)],
      ['Estatal', formatCurrency(resumen.porFuente.estatal),
        formatPercentage((resumen.porFuente.estatal / resumen.presupuestoTotal) * 100)],
      ['Municipal', formatCurrency(resumen.porFuente.municipal),
        formatPercentage((resumen.porFuente.municipal / resumen.presupuestoTotal) * 100)],
      ['Beneficiarios', formatCurrency(resumen.porFuente.beneficiario),
        formatPercentage((resumen.porFuente.beneficiario / resumen.presupuestoTotal) * 100)],
    ],
    headStyles: { fillColor: [45, 90, 50] },
    margin: { left: 10, right: 10 },
  });
  
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    addFooter(doc, i, pageCount);
  }
  
  doc.save('Reporte_Financiero_Municipal.pdf');
}

// Generar reporte por tipo de obra
export function generarReporteTipoObra(
  tipoObra: ResumenTipoObra,
  obras: Obra[],
  logoUrl?: string
): void {
  const doc = createPDF(`Reporte: ${tipoObra.tipo}`, logoUrl);
  
  let yPos = 50;
  
  // Resumen
  autoTable(doc, {
    startY: yPos,
    head: [['Métrica', 'Valor']],
    body: [
      ['Cantidad de Obras', tipoObra.cantidad.toString()],
      ['Monto Total', formatCurrency(tipoObra.montoTotal)],
      ['Monto Pagado', formatCurrency(tipoObra.montoPagado)],
      ['Saldo', formatCurrency(tipoObra.saldo)],
      ['% Avance', formatPercentage(tipoObra.porcentajeAvance)],
    ],
    headStyles: { fillColor: [26, 54, 93] },
    margin: { left: 10, right: 10 },
  });
  
  yPos = (doc as any).lastAutoTable.finalY + 10;
  
  // Lista de obras
  doc.setTextColor(26, 54, 93);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('DETALLE DE OBRAS', 10, yPos);
  yPos += 8;
  
  autoTable(doc, {
    startY: yPos,
    head: [['Obra', 'Localidad', 'Contratista', 'Monto', '%']],
    body: obras.map(o => [
      o.nombre,
      o.localidad,
      o.contratista,
      formatCurrency(o.montoTotal),
      formatPercentage(o.porcentajeFinanciero),
    ]),
    headStyles: { fillColor: [26, 54, 93], fontSize: 8 },
    bodyStyles: { fontSize: 7 },
    columnStyles: {
      0: { cellWidth: 55 },  // Obra
      1: { cellWidth: 25 },  // Localidad
      2: { cellWidth: 35 },  // Contratista
      3: { cellWidth: 30 },  // Monto
      4: { cellWidth: 20 },  // %
    },
    margin: { left: 10, right: 10 },
    styles: { overflow: 'linebreak' },
  });
  
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    addFooter(doc, i, pageCount);
  }
  
  doc.save(`Tipo_Obra_${tipoObra.tipo.replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ\s]/g, '').replace(/\s+/g, '_')}.pdf`);
}

// ============= NUEVOS REPORTES =============

function createPDFLandscape(title: string): jsPDF {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'letter' });
  doc.setFillColor(27, 115, 95);
  doc.rect(0, 0, 280, 35, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('H. AYUNTAMIENTO DE MEXQUITIC DE CARMONA', 140, 15, { align: 'center' });
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text('Sistema de Control de Obras Públicas FISM 2026', 140, 23, { align: 'center' });
  doc.setFontSize(10);
  const titleLines = doc.splitTextToSize(title, 240);
  doc.text(titleLines, 140, 30, { align: 'center' });
  doc.setTextColor(100, 100, 100);
  doc.setFontSize(8);
  const fecha = new Date().toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  doc.text(`Generado: ${fecha}`, 265, 42, { align: 'right' });
  return doc;
}

function addFooterLandscape(doc: jsPDF, pageNumber: number, totalPages: number) {
  const pageHeight = doc.internal.pageSize.height;
  doc.setDrawColor(27, 115, 95);
  doc.line(10, pageHeight - 15, 270, pageHeight - 15);
  doc.setTextColor(100, 100, 100);
  doc.setFontSize(8);
  doc.text('Presidencia Municipal de Mexquitic de Carmona, S.L.P.', 10, pageHeight - 10);
  doc.text(`Página ${pageNumber} de ${totalPages}`, 270, pageHeight - 10, { align: 'right' });
}

// 1. Reporte Catálogo de Obras (landscape)
export function generarReporteCatalogo(obras: Obra[], recursosAsignados: number): void {
  const doc = createPDFLandscape('Catálogo General de Obras');
  let yPos = 48;

  // Resumen
  const contratadoMunicipal = obras.reduce((s, o) => s + (o.modificadoMunicipal || 0) + (o.ampliadoMunicipal || 0), 0);
  const totalFederal = obras.reduce((s, o) => s + (o.montoFederal || 0), 0);
  const disponible = recursosAsignados - contratadoMunicipal;

  autoTable(doc, {
    startY: yPos,
    head: [['Recursos Municipales (FISM)', 'Contratado Municipal', 'Disponible Municipal', 'Recurso Federal']],
    body: [[formatCurrency(recursosAsignados), formatCurrency(contratadoMunicipal), formatCurrency(disponible), formatCurrency(totalFederal)]],
    headStyles: { fillColor: [26, 54, 93], fontSize: 8 },
    bodyStyles: { fontSize: 8, fontStyle: 'bold' },
    margin: { left: 10, right: 10 },
  });
  yPos = (doc as any).lastAutoTable.finalY + 6;

  // Tabla principal
  autoTable(doc, {
    startY: yPos,
    head: [['No.', 'Nombre', 'Localidad', 'Tipo', 'Supervisor', 'Contratista', 'Monto Total', 'Pagado', '% Avance']],
    body: obras.map(o => [
      o.numeroObra,
      o.nombre,
      o.localidad,
      o.tipoObra,
      o.supervisor,
      o.contratista,
      formatCurrency(o.montoContratado),
      formatCurrency(o.totalPagado),
      formatPercentage(o.porcentajeFinanciero),
    ]),
    headStyles: { fillColor: [26, 54, 93], fontSize: 7 },
    bodyStyles: { fontSize: 6 },
    columnStyles: {
      0: { cellWidth: 15 },
      1: { cellWidth: 50 },
      2: { cellWidth: 25 },
      3: { cellWidth: 25 },
      4: { cellWidth: 30 },
      5: { cellWidth: 35 },
      6: { cellWidth: 28 },
      7: { cellWidth: 28 },
      8: { cellWidth: 18 },
    },
    margin: { left: 10, right: 10 },
    styles: { overflow: 'linebreak' },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) { doc.setPage(i); addFooterLandscape(doc, i, pageCount); }
  doc.save('Catalogo_Obras_FISM_2026.pdf');
}

// 2. Reporte Detalle Financiero General
export function generarReporteDetalleFinancieroGeneral(obras: Obra[], recursosAsignados: number): void {
  const doc = createPDF('Reporte Detalle Financiero General');
  let yPos = 50;

  const ejercido = obras.reduce((s, o) => s + (o.modificadoMunicipal || 0) + (o.ampliadoMunicipal || 0), 0);
  const disponible = recursosAsignados - ejercido;
  const totalCinco = obras.reduce((s, o) => s + (o.cincoPorMillarTotal || o.estimaciones.reduce((se, e) => se + e.cincoPorMillar, 0)), 0);
  const totalDos = obras.reduce((s, o) => s + (o.dosPorMillarTotal || o.estimaciones.reduce((se, e) => se + e.dosPorMillar, 0)), 0);
  const totalTransferido = obras.reduce((s, o) => s + o.estimaciones.reduce((se, e) => se + e.aPagarContratista, 0), 0);

  autoTable(doc, {
    startY: yPos,
    head: [['Concepto', 'Monto']],
    body: [
      ['Recursos Asignados', formatCurrency(recursosAsignados)],
      ['Ejercido (Contratado)', formatCurrency(ejercido)],
      ['Disponible', formatCurrency(disponible)],
      ['5 al Millar (CMIC)', formatCurrency(totalCinco)],
      ['2 al Millar (Contraloría)', formatCurrency(totalDos)],
      ['Transferido a Contratistas', formatCurrency(totalTransferido)],
    ],
    headStyles: { fillColor: [26, 54, 93] },
    margin: { left: 10, right: 10 },
  });
  yPos = (doc as any).lastAutoTable.finalY + 10;

  doc.setTextColor(26, 54, 93);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('DETALLE POR OBRA', 10, yPos);
  yPos += 6;

  autoTable(doc, {
    startY: yPos,
    head: [['No.', 'Nombre', 'Contratado', 'Anticipo', '5‰', '2‰', 'Ejercido', 'Pendiente', '%']],
    body: obras.map(o => {
      const anticipo = o.tieneAnticipo ? o.montoAnticipo : 0;
      const cinco = o.cincoPorMillarTotal || o.estimaciones.reduce((s, e) => s + e.cincoPorMillar, 0);
      const dos = o.dosPorMillarTotal || o.estimaciones.reduce((s, e) => s + e.dosPorMillar, 0);
      const hasReal = o.pagosRecursos && o.pagosRecursos.length > 0;
      const totalEj = hasReal ? o.totalPagado : (anticipo + o.estimaciones.reduce((s, e) => s + e.aPagarContratista, 0) + cinco + dos);
      return [
        o.numeroObra,
        o.nombre,
        formatCurrency(o.montoContratado),
        formatCurrency(anticipo),
        formatCurrency(cinco),
        formatCurrency(dos),
        formatCurrency(totalEj),
        formatCurrency(o.montoContratado - totalEj),
        formatPercentage(o.porcentajeFinanciero),
      ];
    }),
    headStyles: { fillColor: [26, 54, 93], fontSize: 7 },
    bodyStyles: { fontSize: 6 },
    columnStyles: { 1: { cellWidth: 45 } },
    margin: { left: 10, right: 10 },
    styles: { overflow: 'linebreak' },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) { doc.setPage(i); addFooter(doc, i, pageCount); }
  doc.save('Detalle_Financiero_General.pdf');
}

// 3. Reporte CONAGUA
export function generarReporteConagua(obrasConagua: ObraConagua[]): void {
  const doc = createPDFLandscape('Reporte Obras CONAGUA - Mezcla de Recursos');
  let yPos = 48;

  const totalMonto = obrasConagua.reduce((s, o) => s + o.montoTotal, 0);
  const totalFed = obrasConagua.reduce((s, o) => s + o.montoFederal, 0);
  const totalMun = obrasConagua.reduce((s, o) => s + o.montoMunicipal, 0);
  const totalPagado = obrasConagua.reduce((s, o) => s + o.totalPagado, 0);
  const porPagar = obrasConagua.reduce((s, o) => s + o.porPagar, 0);

  autoTable(doc, {
    startY: yPos,
    head: [['Monto Total', 'Federal', 'Municipal', 'Pagado', 'Por Pagar']],
    body: [[formatCurrency(totalMonto), formatCurrency(totalFed), formatCurrency(totalMun), formatCurrency(totalPagado), formatCurrency(porPagar)]],
    headStyles: { fillColor: [26, 54, 93], fontSize: 8 },
    bodyStyles: { fontSize: 8, fontStyle: 'bold' },
    margin: { left: 10, right: 10 },
  });
  yPos = (doc as any).lastAutoTable.finalY + 8;

  // Por cada obra
  obrasConagua.forEach((obra) => {
    if (yPos > 160) { doc.addPage(); yPos = 20; }

    doc.setTextColor(26, 54, 93);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    const obraTitle = doc.splitTextToSize(`${obra.nombre} — ${obra.localidad}`, 250);
    doc.text(obraTitle, 10, yPos);
    yPos += obraTitle.length * 5 + 2;

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text(`Contratista: ${obra.contratista} | Contrato: ${obra.numeroContrato} | Total: ${formatCurrency(obra.montoTotal)} (Fed: ${formatCurrency(obra.montoFederal)} / Mun: ${formatCurrency(obra.montoMunicipal)})`, 10, yPos);
    yPos += 5;

    const estsFiltradas = obra.estimaciones.filter(e => e.numero >= 1 && e.numero <= 5).sort((a, b) => a.numero - b.numero);

    if (estsFiltradas.length > 0) {
      autoTable(doc, {
        startY: yPos,
        head: [['#', 'Factura', 'Imp.Est.Total', 'Imp.Est.Fed', 'Imp.Est.Mun', '5‰ Fed', '5‰ Mun', '2‰ Fed', '2‰ Mun', 'Amort.', 'Imp.Fact.', 'Pago Contrat.', 'Pago Fed', 'Pago Mun']],
        body: estsFiltradas.map(e => [
          e.numero.toString(),
          e.numeroFactura || '-',
          formatCurrency(e.importeEstimacion),
          formatCurrency(e.importeEstimacionFederal),
          formatCurrency(e.importeEstimacionMunicipal),
          formatCurrency(e.cincoPorMillarFederal),
          formatCurrency(e.cincoPorMillarMunicipal),
          formatCurrency(e.dosPorMillarFederal),
          formatCurrency(e.dosPorMillarMunicipal),
          formatCurrency(e.amortizacionAnticipo),
          formatCurrency(e.importeFactura),
          formatCurrency(e.totalAPagar),
          formatCurrency(e.totalAPagarFederal),
          formatCurrency(e.totalAPagarMunicipal),
        ]),
        headStyles: { fillColor: [37, 99, 235], fontSize: 6 },
        bodyStyles: { fontSize: 6 },
        margin: { left: 10, right: 10 },
      });
      yPos = (doc as any).lastAutoTable.finalY + 3;
    }

    // Estado de la obra
    const sumaTotalAPagar = estsFiltradas.reduce((s, e) => s + e.totalAPagar, 0);
    const sumaCinco = estsFiltradas.reduce((s, e) => s + (e.cincoPorMillar || 0), 0);
    const sumaDos = estsFiltradas.reduce((s, e) => s + (e.dosPorMillar || 0), 0);
    const anticipoTotal = obra.tieneAnticipo ? obra.montoAnticipo : 0;
    const ejercidoTotal = anticipoTotal + sumaTotalAPagar + sumaCinco + sumaDos;
    const diferencia = obra.montoTotal - ejercidoTotal;

    autoTable(doc, {
      startY: yPos,
      head: [['', 'Contratado', 'Ejercido', 'Diferencia']],
      body: [['Total', formatCurrency(obra.montoTotal), formatCurrency(ejercidoTotal), formatCurrency(diferencia)]],
      headStyles: { fillColor: [45, 90, 50], fontSize: 7 },
      bodyStyles: { fontSize: 7, fontStyle: 'bold' },
      margin: { left: 10, right: 10 },
    });
    yPos = (doc as any).lastAutoTable.finalY + 8;
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) { doc.setPage(i); addFooterLandscape(doc, i, pageCount); }
  doc.save('Reporte_CONAGUA.pdf');
}

// 4. Reporte Contratistas
export function generarReporteContratistas(contratistas: ResumenContratista[], recursosAsignados: number): void {
  const doc = createPDF('Reporte de Contratistas');
  let yPos = 50;

  const totalContratado = contratistas.reduce((s, c) => s + c.montoTotalContratado, 0);
  const totalPagado = contratistas.reduce((s, c) => s + c.montoPagado, 0);

  autoTable(doc, {
    startY: yPos,
    head: [['Métrica', 'Valor']],
    body: [
      ['Recursos Asignados', formatCurrency(recursosAsignados)],
      ['Total Contratistas', contratistas.length.toString()],
      ['Monto Total Contratado', formatCurrency(totalContratado)],
      ['Total Pagado', formatCurrency(totalPagado)],
    ],
    headStyles: { fillColor: [26, 54, 93] },
    margin: { left: 10, right: 10 },
  });
  yPos = (doc as any).lastAutoTable.finalY + 10;

  doc.setTextColor(26, 54, 93);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('LISTADO DE CONTRATISTAS', 10, yPos);
  yPos += 6;

  autoTable(doc, {
    startY: yPos,
    head: [['Contratista', 'Contratos', 'Monto Contratado', 'Monto Pagado', '%']],
    body: contratistas.map(c => [
      c.nombre,
      c.contratosOtorgados.toString(),
      formatCurrency(c.montoTotalContratado),
      formatCurrency(c.montoPagado),
      formatPercentage(c.porcentajeAvance),
    ]),
    headStyles: { fillColor: [26, 54, 93], fontSize: 8 },
    bodyStyles: { fontSize: 7 },
    columnStyles: { 0: { cellWidth: 60 } },
    margin: { left: 10, right: 10 },
    styles: { overflow: 'linebreak' },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) { doc.setPage(i); addFooter(doc, i, pageCount); }
  doc.save('Reporte_Contratistas.pdf');
}

// 5. Reporte Consolidado Supervisores
export function generarReporteConsolidadoSupervisores(
  supervisores: ResumenSupervisor[],
  getObrasPorSupervisor: (nombre: string) => Obra[]
): void {
  const doc = createPDF('Reporte Consolidado de Supervisores');
  let yPos = 50;

  // Resumen general
  autoTable(doc, {
    startY: yPos,
    head: [['Métrica', 'Valor']],
    body: [
      ['Total Supervisores', supervisores.length.toString()],
      ['Total Obras', supervisores.reduce((s, sup) => s + sup.obrasAsignadas, 0).toString()],
      ['Monto Total', formatCurrency(supervisores.reduce((s, sup) => s + sup.montoTotalContratado, 0))],
      ['Total Pagado', formatCurrency(supervisores.reduce((s, sup) => s + sup.montoPagado, 0))],
      ['Avance Promedio', formatPercentage(supervisores.length > 0 ? supervisores.reduce((s, sup) => s + sup.porcentajeAvance, 0) / supervisores.length : 0)],
    ],
    headStyles: { fillColor: [26, 54, 93] },
    margin: { left: 10, right: 10 },
  });
  yPos = (doc as any).lastAutoTable.finalY + 10;

  // Por cada supervisor
  supervisores.forEach((sup) => {
    if (yPos > 220) { doc.addPage(); yPos = 20; }

    doc.setTextColor(26, 54, 93);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(`${sup.nombre}`, 10, yPos);
    yPos += 5;
    doc.setTextColor(100, 100, 100);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text(`${sup.obrasAsignadas} obras | Contratado: ${formatCurrency(sup.montoTotalContratado)} | Pagado: ${formatCurrency(sup.montoPagado)} | Avance: ${formatPercentage(sup.porcentajeAvance)}`, 10, yPos);
    yPos += 5;

    const obras = getObrasPorSupervisor(sup.nombre);
    autoTable(doc, {
      startY: yPos,
      head: [['No.', 'Obra', 'Localidad', 'Contratado', 'Pagado', '%']],
      body: obras.map(o => [
        o.numeroObra,
        o.nombre,
        o.localidad,
        formatCurrency(o.montoContratado),
        formatCurrency(o.totalPagado),
        formatPercentage(o.porcentajeFinanciero),
      ]),
      headStyles: { fillColor: [45, 90, 50], fontSize: 7 },
      bodyStyles: { fontSize: 7 },
      columnStyles: { 1: { cellWidth: 55 } },
      margin: { left: 10, right: 10 },
      styles: { overflow: 'linebreak' },
    });
    yPos = (doc as any).lastAutoTable.finalY + 8;
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) { doc.setPage(i); addFooter(doc, i, pageCount); }
  doc.save('Reporte_Supervisores_Consolidado.pdf');
}

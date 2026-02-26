import XLSX from 'xlsx-js-style';
import type { Obra, PagosMensuales, ResumenFinanciero, ResumenSupervisor, ResumenContratista } from '@/types/obras';

// ============= STYLES =============

const HEADER_STYLE: any = {
  fill: { fgColor: { rgb: '1F4E79' } },
  font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 11 },
  border: {
    top: { style: 'thin', color: { rgb: '000000' } }, bottom: { style: 'thin', color: { rgb: '000000' } },
    left: { style: 'thin', color: { rgb: '000000' } }, right: { style: 'thin', color: { rgb: '000000' } },
  },
  alignment: { vertical: 'center', horizontal: 'center', wrapText: true },
};

const DATA_BORDER: any = {
  top: { style: 'thin', color: { rgb: 'CCCCCC' } }, bottom: { style: 'thin', color: { rgb: 'CCCCCC' } },
  left: { style: 'thin', color: { rgb: 'CCCCCC' } }, right: { style: 'thin', color: { rgb: 'CCCCCC' } },
};

const ALT_ROW_STYLE: any = {
  fill: { fgColor: { rgb: 'F2F2F2' } },
  border: DATA_BORDER,
};

const NORMAL_ROW_STYLE: any = {
  border: DATA_BORDER,
};

const TOTALS_STYLE: any = {
  fill: { fgColor: { rgb: 'FFF2CC' } },
  font: { bold: true, sz: 11 },
  border: {
    top: { style: 'thin', color: { rgb: '000000' } }, bottom: { style: 'thin', color: { rgb: '000000' } },
    left: { style: 'thin', color: { rgb: '000000' } }, right: { style: 'thin', color: { rgb: '000000' } },
  },
};

const CURRENCY_FMT = '$#,##0.00';
const PERCENT_FMT = '0.00%';

// Apply styles to all cells in the sheet
function styleSheet(ws: XLSX.WorkSheet, dataLength: number, numCols: number, options?: { totalsRow?: boolean }) {
  // Style header row
  for (let c = 0; c < numCols; c++) {
    const addr = XLSX.utils.encode_cell({ r: 0, c });
    if (ws[addr]) ws[addr].s = HEADER_STYLE;
  }
  // Style data rows
  for (let r = 1; r <= dataLength; r++) {
    const isAlt = r % 2 === 0;
    for (let c = 0; c < numCols; c++) {
      const addr = XLSX.utils.encode_cell({ r, c });
      if (ws[addr]) {
        ws[addr].s = { ...(isAlt ? ALT_ROW_STYLE : NORMAL_ROW_STYLE), ...(ws[addr].s || {}) };
        // Preserve numFmt
        if (ws[addr].z) {
          ws[addr].s = { ...ws[addr].s };
        }
      }
    }
  }
  // Style totals row
  if (options?.totalsRow) {
    const totR = dataLength + 1;
    for (let c = 0; c < numCols; c++) {
      const addr = XLSX.utils.encode_cell({ r: totR, c });
      if (ws[addr]) ws[addr].s = TOTALS_STYLE;
    }
  }
}

function applyCurrencyFormat(ws: XLSX.WorkSheet, cols: number[], startRow: number, endRow: number): void {
  for (let r = startRow; r <= endRow; r++) {
    for (const c of cols) {
      const addr = XLSX.utils.encode_cell({ r, c });
      if (ws[addr] && typeof ws[addr].v === 'number') {
        ws[addr].z = CURRENCY_FMT;
        ws[addr].s = { ...(ws[addr].s || {}), numFmt: CURRENCY_FMT, alignment: { horizontal: 'right' } };
      }
    }
  }
}

function applyPercentFormat(ws: XLSX.WorkSheet, cols: number[], startRow: number, endRow: number): void {
  for (let r = startRow; r <= endRow; r++) {
    for (const c of cols) {
      const addr = XLSX.utils.encode_cell({ r, c });
      if (ws[addr] && typeof ws[addr].v === 'number') {
        ws[addr].v = ws[addr].v / 100;
        ws[addr].z = PERCENT_FMT;
        ws[addr].s = { ...(ws[addr].s || {}), numFmt: PERCENT_FMT };
      }
    }
  }
}

function setColumnWidths(ws: XLSX.WorkSheet, widths: number[]): void {
  ws['!cols'] = widths.map(w => ({ wch: w }));
}

function addAutoFilter(ws: XLSX.WorkSheet, range: string): void {
  ws['!autofilter'] = { ref: range };
}

// ============= CALC PAGOS MENSUALES =============

function calcPagosMensuales(o: Obra): PagosMensuales {
  const meses = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'] as const;
  const pm: any = {};
  meses.forEach(m => pm[m] = 0);

  if (!o.pagosRecursos?.length) return o.pagosMensuales || pm;

  o.pagosRecursos.forEach(p => {
    if (p.fechaPago) {
      const idx = new Date(p.fechaPago).getMonth();
      pm[meses[idx]] += (p.montoPagado || 0);
      (p.pagosComplementarios || []).forEach(comp => {
        if (comp.fechaPago) {
          pm[meses[new Date(comp.fechaPago).getMonth()]] += (comp.montoPagado || 0);
        }
      });
    }
  });
  return pm;
}

// ============= RESUMENES =============

function generarResumenSupervisores(obras: Obra[]): ResumenSupervisor[] {
  const map = new Map<string, ResumenSupervisor>();
  obras.forEach(obra => {
    const nombre = obra.supervisor || 'Sin asignar';
    const e = map.get(nombre) || { nombre, obrasAsignadas: 0, montoTotalContratado: 0, montoPagado: 0, saldo: 0, porcentajeAvance: 0 };
    e.obrasAsignadas += 1;
    e.montoTotalContratado += obra.montoContratado;
    e.montoPagado += obra.totalPagado;
    e.saldo += obra.porPagar;
    map.set(nombre, e);
  });
  return Array.from(map.values()).map(s => ({
    ...s,
    porcentajeAvance: s.montoTotalContratado > 0 ? (s.montoPagado / s.montoTotalContratado) * 100 : 0
  }));
}

function generarResumenContratistas(obras: Obra[]): ResumenContratista[] {
  const map = new Map<string, ResumenContratista>();
  obras.forEach(obra => {
    const nombre = obra.contratista || 'Sin asignar';
    const e = map.get(nombre) || { nombre, contratosOtorgados: 0, montoTotalContratado: 0, montoPagado: 0, saldo: 0, porcentajeAvance: 0 };
    e.contratosOtorgados += 1;
    e.montoTotalContratado += obra.montoContratado;
    e.montoPagado += obra.totalPagado;
    e.saldo += obra.porPagar;
    map.set(nombre, e);
  });
  return Array.from(map.values()).map(c => ({
    ...c,
    porcentajeAvance: c.montoTotalContratado > 0 ? (c.montoPagado / c.montoTotalContratado) * 100 : 0
  }));
}

function calcularResumenFinanciero(obras: Obra[], recursosAsignados: number): ResumenFinanciero {
  const mesesKeys = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'] as const;
  const t: any = { federal: 0, estatal: 0, municipal: 0, beneficiario: 0, pagado: 0, contratado: 0 };
  mesesKeys.forEach(m => t[m] = 0);

  obras.forEach(o => {
    t.federal += o.montoFederal; t.estatal += o.montoEstatal;
    t.municipal += o.montoMunicipal; t.beneficiario += o.montoBeneficiario;
    t.pagado += o.totalPagado; t.contratado += o.montoContratado;
    const pm = calcPagosMensuales(o);
    mesesKeys.forEach(m => t[m] += (pm[m] || 0));
  });

  const presupuesto = recursosAsignados > 0 ? recursosAsignados : t.contratado;
  const porMes: any = {};
  mesesKeys.forEach(m => porMes[m] = t[m]);

  return {
    presupuestoTotal: presupuesto, totalPagado: t.pagado,
    disponible: presupuesto - t.pagado,
    porcentajeEjecucion: presupuesto > 0 ? (t.pagado / presupuesto) * 100 : 0,
    porFuente: { federal: t.federal, estatal: t.estatal, municipal: t.municipal, beneficiario: t.beneficiario },
    porMes,
  };
}

// ============= REPORTE DE OBRAS =============

export function generarReporteObras(obras: Obra[], recursosAsignados: number = 0): void {
  const wb = XLSX.utils.book_new();
  const anio = new Date().getFullYear();

  // HOJA 1: Obras
  const datosObras = obras.map((obra, i) => ({
    'No.': i + 1, 'No. Obra': obra.numeroObra, 'Nombre': obra.nombre, 'Localidad': obra.localidad,
    'Tipo': obra.tipoObra, 'Supervisor': obra.supervisor, 'Contratista': obra.contratista,
    'Monto Federal': obra.montoFederal, 'Monto Estatal': obra.montoEstatal,
    'Monto Municipal': obra.montoMunicipal, 'Monto Beneficiario': obra.montoBeneficiario,
    'Monto Total': obra.montoTotal, 'Monto Contratado': obra.montoContratado,
    'Total Pagado': obra.totalPagado, 'Por Pagar': obra.porPagar,
    '% Avance': obra.porcentajeFinanciero, 'Estatus': obra.estatus,
    'Origen': obra.origen === 'manual' ? 'Manual' : 'Excel',
    'No. Contrato': obra.numeroContrato, 'Fecha Inicio': obra.fechaInicio, 'Fecha Término': obra.fechaTermino,
  }));
  const wsObras = XLSX.utils.json_to_sheet(datosObras);
  setColumnWidths(wsObras, [6, 12, 50, 20, 20, 20, 30, 15, 15, 15, 15, 15, 15, 15, 15, 10, 12, 10, 20, 12, 12]);
  addAutoFilter(wsObras, `A1:U${datosObras.length + 1}`);
  applyCurrencyFormat(wsObras, [7, 8, 9, 10, 11, 12, 13, 14], 1, datosObras.length);
  applyPercentFormat(wsObras, [15], 1, datosObras.length);
  styleSheet(wsObras, datosObras.length, 21);
  XLSX.utils.book_append_sheet(wb, wsObras, 'Obras');

  // HOJA 2: Resumen Financiero
  const resumen = calcularResumenFinanciero(obras, recursosAsignados);
  const datosResumen = [
    { 'Concepto': 'Presupuesto Total Asignado', 'Monto': resumen.presupuestoTotal, 'Porcentaje': 1 },
    { 'Concepto': 'Total Ejercido (Pagado)', 'Monto': resumen.totalPagado, 'Porcentaje': resumen.porcentajeEjecucion / 100 },
    { 'Concepto': 'Disponible', 'Monto': resumen.disponible, 'Porcentaje': (100 - resumen.porcentajeEjecucion) / 100 },
    { 'Concepto': '', 'Monto': '', 'Porcentaje': '' },
    { 'Concepto': 'Federal', 'Monto': resumen.porFuente.federal, 'Porcentaje': '' },
    { 'Concepto': 'Estatal', 'Monto': resumen.porFuente.estatal, 'Porcentaje': '' },
    { 'Concepto': 'Municipal', 'Monto': resumen.porFuente.municipal, 'Porcentaje': '' },
    { 'Concepto': 'Beneficiarios', 'Monto': resumen.porFuente.beneficiario, 'Porcentaje': '' },
    { 'Concepto': '', 'Monto': '', 'Porcentaje': '' },
    { 'Concepto': 'Total de Obras', 'Monto': obras.length, 'Porcentaje': '' },
    { 'Concepto': 'Obras Terminadas', 'Monto': obras.filter(o => o.estatus === 'Terminada').length, 'Porcentaje': '' },
    { 'Concepto': 'Obras En Proceso', 'Monto': obras.filter(o => o.estatus === 'En proceso').length, 'Porcentaje': '' },
    { 'Concepto': 'Obras Sin Iniciar', 'Monto': obras.filter(o => o.estatus === 'Sin iniciar').length, 'Porcentaje': '' },
  ];
  const wsResumen = XLSX.utils.json_to_sheet(datosResumen);
  setColumnWidths(wsResumen, [35, 20, 15]);
  applyCurrencyFormat(wsResumen, [1], 1, 8);
  for (let r = 1; r <= 3; r++) {
    const addr = XLSX.utils.encode_cell({ r, c: 2 });
    if (wsResumen[addr] && typeof wsResumen[addr].v === 'number') {
      wsResumen[addr].z = PERCENT_FMT;
    }
  }
  styleSheet(wsResumen, datosResumen.length, 3);
  XLSX.utils.book_append_sheet(wb, wsResumen, 'Resumen Financiero');

  // HOJA 3: Por Supervisor
  const supervisores = generarResumenSupervisores(obras);
  const datosSup = supervisores.map((s, i) => ({
    'No.': i + 1, 'Supervisor': s.nombre, 'Obras': s.obrasAsignadas,
    'Monto Contratado': s.montoTotalContratado, 'Pagado': s.montoPagado,
    'Saldo': s.saldo, '% Avance': s.porcentajeAvance
  }));
  const totSup = supervisores.reduce((a, s) => ({ o: a.o + s.obrasAsignadas, c: a.c + s.montoTotalContratado, p: a.p + s.montoPagado, s: a.s + s.saldo }), { o: 0, c: 0, p: 0, s: 0 });
  datosSup.push({ 'No.': 0, 'Supervisor': 'TOTAL', 'Obras': totSup.o, 'Monto Contratado': totSup.c, 'Pagado': totSup.p, 'Saldo': totSup.s, '% Avance': totSup.c > 0 ? (totSup.p / totSup.c) * 100 : 0 });
  const wsSup = XLSX.utils.json_to_sheet(datosSup);
  setColumnWidths(wsSup, [6, 25, 10, 18, 18, 18, 12]);
  addAutoFilter(wsSup, `A1:G${datosSup.length}`);
  applyCurrencyFormat(wsSup, [3, 4, 5], 1, datosSup.length);
  applyPercentFormat(wsSup, [6], 1, datosSup.length);
  styleSheet(wsSup, datosSup.length - 1, 7, { totalsRow: true });
  XLSX.utils.book_append_sheet(wb, wsSup, 'Por Supervisor');

  // HOJA 4: Por Contratista
  const contratistas = generarResumenContratistas(obras);
  const datosCon = contratistas.map((c, i) => ({
    'No.': i + 1, 'Contratista': c.nombre, 'Contratos': c.contratosOtorgados,
    'Monto Contratado': c.montoTotalContratado, 'Pagado': c.montoPagado,
    'Saldo': c.saldo, '% Avance': c.porcentajeAvance
  }));
  const totCon = contratistas.reduce((a, c) => ({ o: a.o + c.contratosOtorgados, c: a.c + c.montoTotalContratado, p: a.p + c.montoPagado, s: a.s + c.saldo }), { o: 0, c: 0, p: 0, s: 0 });
  datosCon.push({ 'No.': 0, 'Contratista': 'TOTAL', 'Contratos': totCon.o, 'Monto Contratado': totCon.c, 'Pagado': totCon.p, 'Saldo': totCon.s, '% Avance': totCon.c > 0 ? (totCon.p / totCon.c) * 100 : 0 });
  const wsCon = XLSX.utils.json_to_sheet(datosCon);
  setColumnWidths(wsCon, [6, 40, 10, 18, 18, 18, 12]);
  addAutoFilter(wsCon, `A1:G${datosCon.length}`);
  applyCurrencyFormat(wsCon, [3, 4, 5], 1, datosCon.length);
  applyPercentFormat(wsCon, [6], 1, datosCon.length);
  styleSheet(wsCon, datosCon.length - 1, 7, { totalsRow: true });
  XLSX.utils.book_append_sheet(wb, wsCon, 'Por Contratista');

  // HOJA 5: Pagos Mensuales
  const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const datosMen = meses.map((mes, i) => {
    const k = mes.toLowerCase() as keyof typeof resumen.porMes;
    return {
      'Mes': mes,
      'Monto Pagado': resumen.porMes[k],
      'Acumulado': meses.slice(0, i + 1).reduce((acc, m) => acc + resumen.porMes[m.toLowerCase() as keyof typeof resumen.porMes], 0)
    };
  });
  const wsMen = XLSX.utils.json_to_sheet(datosMen);
  setColumnWidths(wsMen, [15, 18, 18]);
  applyCurrencyFormat(wsMen, [1, 2], 1, 12);
  styleSheet(wsMen, 12, 3);
  XLSX.utils.book_append_sheet(wb, wsMen, 'Pagos Mensuales');

  XLSX.writeFile(wb, `Reporte_Obras_FISM_${anio}.xlsx`);
}

// ============= REPORTE EJECUTIVO =============

export function generarReporteEjecutivo(obras: Obra[], recursosAsignados: number = 0): void {
  const wb = XLSX.utils.book_new();
  const anio = new Date().getFullYear();
  const fecha = new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' });
  const resumen = calcularResumenFinanciero(obras, recursosAsignados);
  const supervisores = generarResumenSupervisores(obras);
  const contratistas = generarResumenContratistas(obras);

  const rows: any[][] = [
    ['REPORTE EJECUTIVO FISM ' + anio],
    ['Fecha: ' + fecha],
    [],
    ['RESUMEN FINANCIERO', '', '', ''],
    ['Presupuesto FISM:', resumen.presupuestoTotal, '', ''],
    ['Ejercido:', resumen.totalPagado, resumen.porcentajeEjecucion / 100, ''],
    ['Disponible:', resumen.disponible, (100 - resumen.porcentajeEjecucion) / 100, ''],
    [],
    ['ESTADÍSTICAS DE OBRAS', '', '', ''],
    ['Total de obras:', obras.length, '', ''],
    ['Terminadas:', obras.filter(o => o.estatus === 'Terminada').length, '', ''],
    ['En proceso:', obras.filter(o => o.estatus === 'En proceso').length, '', ''],
    ['Sin iniciar:', obras.filter(o => o.estatus === 'Sin iniciar').length, '', ''],
    [],
    ['TOP 5 SUPERVISORES POR MONTO', '', '', ''],
  ];

  supervisores.sort((a, b) => b.montoTotalContratado - a.montoTotalContratado).slice(0, 5).forEach((s, i) => {
    rows.push([`${i + 1}. ${s.nombre}`, s.montoTotalContratado, `${s.obrasAsignadas} obras`, s.porcentajeAvance / 100]);
  });

  rows.push([], ['TOP 5 CONTRATISTAS POR MONTO', '', '', '']);
  contratistas.sort((a, b) => b.montoTotalContratado - a.montoTotalContratado).slice(0, 5).forEach((c, i) => {
    rows.push([`${i + 1}. ${c.nombre}`, c.montoTotalContratado, `${c.contratosOtorgados} contratos`, c.porcentajeAvance / 100]);
  });

  const ws = XLSX.utils.aoa_to_sheet(rows);
  setColumnWidths(ws, [45, 20, 15, 12]);
  // Format currency and percent cells
  [4, 5, 6].forEach(r => {
    const b = XLSX.utils.encode_cell({ r, c: 1 });
    if (ws[b]) ws[b].z = CURRENCY_FMT;
  });
  [5, 6].forEach(r => {
    const c = XLSX.utils.encode_cell({ r, c: 2 });
    if (ws[c]) ws[c].z = PERCENT_FMT;
  });
  for (let r = 15; r < rows.length; r++) {
    const b = XLSX.utils.encode_cell({ r, c: 1 });
    const d = XLSX.utils.encode_cell({ r, c: 3 });
    if (ws[b] && typeof ws[b].v === 'number') ws[b].z = CURRENCY_FMT;
    if (ws[d] && typeof ws[d].v === 'number') ws[d].z = PERCENT_FMT;
  }

  // Style title
  const titleAddr = XLSX.utils.encode_cell({ r: 0, c: 0 });
  if (ws[titleAddr]) ws[titleAddr].s = { font: { bold: true, sz: 14, color: { rgb: '1F4E79' } } };
  ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 3 } }];

  // Style section headers
  [3, 8, 14].forEach(r => {
    const addr = XLSX.utils.encode_cell({ r, c: 0 });
    if (ws[addr]) ws[addr].s = { font: { bold: true, sz: 12, color: { rgb: '1F4E79' } }, fill: { fgColor: { rgb: 'E8F0FE' } } };
  });
  // Find TOP 5 CONTRATISTAS row
  rows.forEach((row, idx) => {
    if (row[0] === 'TOP 5 CONTRATISTAS POR MONTO') {
      const addr = XLSX.utils.encode_cell({ r: idx, c: 0 });
      if (ws[addr]) ws[addr].s = { font: { bold: true, sz: 12, color: { rgb: '1F4E79' } }, fill: { fgColor: { rgb: 'E8F0FE' } } };
    }
  });

  XLSX.utils.book_append_sheet(wb, ws, 'Resumen Ejecutivo');
  XLSX.writeFile(wb, `Reporte_Ejecutivo_FISM_${anio}.xlsx`);
}

// ============= EXPORTAR OBRA INDIVIDUAL =============

export function exportarObraIndividual(obra: Obra): void {
  const wb = XLSX.utils.book_new();
  const datos = [
    { 'Campo': 'No. Obra', 'Valor': obra.numeroObra },
    { 'Campo': 'Nombre', 'Valor': obra.nombre },
    { 'Campo': 'Localidad', 'Valor': obra.localidad },
    { 'Campo': 'Tipo de Obra', 'Valor': obra.tipoObra },
    { 'Campo': 'Supervisor', 'Valor': obra.supervisor },
    { 'Campo': 'Contratista', 'Valor': obra.contratista },
    { 'Campo': 'No. Contrato', 'Valor': obra.numeroContrato },
    { 'Campo': 'Fecha Inicio', 'Valor': obra.fechaInicio },
    { 'Campo': 'Fecha Término', 'Valor': obra.fechaTermino },
    { 'Campo': 'Estatus', 'Valor': obra.estatus },
    { 'Campo': '', 'Valor': '' },
    { 'Campo': 'MONTOS', 'Valor': '' },
    { 'Campo': 'Monto Federal', 'Valor': obra.montoFederal },
    { 'Campo': 'Monto Estatal', 'Valor': obra.montoEstatal },
    { 'Campo': 'Monto Municipal', 'Valor': obra.montoMunicipal },
    { 'Campo': 'Monto Beneficiario', 'Valor': obra.montoBeneficiario },
    { 'Campo': 'Monto Total', 'Valor': obra.montoTotal },
    { 'Campo': 'Monto Contratado', 'Valor': obra.montoContratado },
    { 'Campo': '', 'Valor': '' },
    { 'Campo': 'AVANCE FINANCIERO', 'Valor': '' },
    { 'Campo': 'Total Pagado', 'Valor': obra.totalPagado },
    { 'Campo': 'Por Pagar', 'Valor': obra.porPagar },
    { 'Campo': '% Avance', 'Valor': obra.porcentajeFinanciero / 100 },
  ];
  const wsGen = XLSX.utils.json_to_sheet(datos);
  setColumnWidths(wsGen, [25, 50]);
  [12, 13, 14, 15, 16, 17, 20, 21].forEach(r => {
    const addr = XLSX.utils.encode_cell({ r, c: 1 });
    if (wsGen[addr] && typeof wsGen[addr].v === 'number') wsGen[addr].z = CURRENCY_FMT;
  });
  const pctAddr = XLSX.utils.encode_cell({ r: 22, c: 1 });
  if (wsGen[pctAddr]) wsGen[pctAddr].z = PERCENT_FMT;
  styleSheet(wsGen, datos.length, 2);

  // Style section headers
  [11, 19].forEach(r => {
    const addr = XLSX.utils.encode_cell({ r, c: 0 });
    if (wsGen[addr]) wsGen[addr].s = { font: { bold: true, sz: 11, color: { rgb: '1F4E79' } }, fill: { fgColor: { rgb: 'E8F0FE' } }, border: DATA_BORDER };
  });

  XLSX.utils.book_append_sheet(wb, wsGen, 'Datos Generales');

  if (obra.estimaciones.length > 0) {
    const datosEst = obra.estimaciones.map(est => ({
      'No.': est.numero, 'Fecha Inicio': est.fechaInicio, 'Fecha Término': est.fechaTermino,
      'Importe': est.importe, '5 al Millar': est.cincoPorMillar, '2 al Millar': est.dosPorMillar,
      'Amortización': est.amortizacion, 'Total Deducciones': est.totalDeducciones,
      'Total a Pagar': est.totalAPagar, 'No. Factura': est.numeroFactura, 'Fecha Factura': est.fecha
    }));
    const wsEst = XLSX.utils.json_to_sheet(datosEst);
    setColumnWidths(wsEst, [6, 12, 12, 15, 12, 12, 12, 15, 15, 15, 12]);
    addAutoFilter(wsEst, `A1:K${datosEst.length + 1}`);
    applyCurrencyFormat(wsEst, [3, 4, 5, 6, 7, 8], 1, datosEst.length);
    styleSheet(wsEst, datosEst.length, 11);
    XLSX.utils.book_append_sheet(wb, wsEst, 'Estimaciones');
  }

  const nombreArchivo = obra.numeroObra.replace(/[^a-zA-Z0-9]/g, '_');
  XLSX.writeFile(wb, `Obra_${nombreArchivo}.xlsx`);
}

// ============= EXPORTADOR COMPLETO =============

export function exportarReporteCompleto(obras: Obra[], recursosAsignados: number = 0): void {
  const wb = XLSX.utils.book_new();
  const anio = new Date().getFullYear();

  // HOJA 1: Base de Datos Completa
  const datosBase = obras.map((o, i) => {
    const pm = calcPagosMensuales(o);
    return {
      'No.': i + 1, 'No. Obra': o.numeroObra, 'Nombre': o.nombre, 'Descripción': o.descripcion || '',
      'Localidad': o.localidad, 'Tipo': o.tipoObra, 'Supervisor': o.supervisor,
      'Modalidad': o.modalidad || '', 'Tipo Trabajo': o.tipoTrabajo || '',
      'No. Procedimiento': o.numeroProcedimiento || '', 'Fecha Procedimiento': o.fechaProcedimiento || '',
      'Aut. Federal': o.autorizadoFederal ?? o.montoFederal, 'Aut. Estatal': o.autorizadoEstatal ?? o.montoEstatal,
      'Aut. Municipal': o.autorizadoMunicipal ?? o.montoMunicipal, 'Aut. Beneficiario': o.autorizadoBeneficiario ?? o.montoBeneficiario,
      'Total Autorizado': o.totalAutorizado ?? o.montoTotal,
      'Oficio Autorizacion': o.oficioAutorizacion || '', 'Fecha Oficio': o.fechaOficio || '',
      'Acta Consejo': o.actaConsejo || '', 'Fecha Consejo': o.fechaConsejo || '',
      'Mod. Federal': o.montoFederal, 'Mod. Estatal': o.montoEstatal,
      'Mod. Municipal': o.montoMunicipal, 'Mod. Beneficiario': o.montoBeneficiario,
      'Total Modificado': o.montoTotal, 'No. Contrato': o.numeroContrato,
      'Fecha Contrato': o.fechaContrato || '', 'Contratista': o.contratista,
      'Tipo Persona': o.tipoPersona || '', 'RFC': o.rfc || '', 'REUC': o.reuc || '',
      'Tipo Sociedad': o.tipoSociedad || '', 'Representante Legal': o.representanteLegal || '',
      'Banco': o.banco || '', 'Cuenta Bancaria': o.cuentaBancaria || '', 'CLABE': o.clabeInterbancaria || '',
      'Monto Contratado c/IVA': o.montoContratado, 'Monto sin IVA': o.montoAdjudicadoSinIva ?? 0,
      'IVA': o.iva ?? 0,
      'Amp. Federal': o.ampliacionFederal ?? 0, 'Amp. Estatal': o.ampliacionEstatal ?? 0,
      'Amp. Municipal': o.ampliacionMunicipal ?? 0, 'Amp. Beneficiario': o.ampliacionBeneficiario ?? 0,
      'No. Convenio': o.convenioModificatorio || '', 'Fecha Convenio': o.fechaConvenio || '',
      'Gran Total Federal': o.granTotalFederal ?? o.montoFederal, 'Gran Total Estatal': o.granTotalEstatal ?? o.montoEstatal,
      'Gran Total Municipal': o.granTotalMunicipal ?? o.montoMunicipal,
      'Gran Total Beneficiario': o.granTotalBeneficiarios ?? o.montoBeneficiario,
      'Gran Total': o.granTotalConAmpliacion ?? o.montoTotal,
      '5 al Millar (aplica)': o.aplicaCincoPorMillar !== false ? 'Sí' : 'No',
      '2 al Millar (aplica)': o.aplicaDosPorMillar !== false ? 'Sí' : 'No',
      '5 al Millar Total': o.cincoPorMillarTotal ?? 0, '2 al Millar Total': o.dosPorMillarTotal ?? 0,
      'Tiene Anticipo': o.tieneAnticipo ? 'Sí' : 'No', 'Monto Anticipo': o.montoAnticipo ?? 0,
      'Factura Anticipo': o.numeroFacturaAnticipo || '',
      'Fecha Inicio': o.fechaInicio, 'Fecha Término': o.fechaTermino, 'Días': o.numeroDias ?? 0,
      'Fianza Anticipo No.': o.fianzaAnticipo?.numero || '',
      'Fianza Anticipo Fecha': o.fianzaAnticipo?.fecha || '',
      'Fianza Anticipo Monto': o.fianzaAnticipo?.monto ?? 0,
      'Fianza Garantía No.': o.fianzaGarantia?.numero || '',
      'Fianza Garantía Fecha': o.fianzaGarantia?.fecha || '',
      'Fianza Garantía Monto': o.fianzaGarantia?.monto ?? 0,
      'Fianza Vicios No.': o.fianzaVicios?.numero || '',
      'Fianza Vicios Fecha': o.fianzaVicios?.fecha || '',
      'Fianza Vicios Monto': o.fianzaVicios?.monto ?? 0,
      'Estatus': o.estatus, '% Avance': o.porcentajeFinanciero,
      'Total Pagado': o.totalPagado, 'Por Pagar': o.porPagar,
      'Pago Enero': pm.enero ?? 0, 'Pago Febrero': pm.febrero ?? 0, 'Pago Marzo': pm.marzo ?? 0,
      'Pago Abril': pm.abril ?? 0, 'Pago Mayo': pm.mayo ?? 0, 'Pago Junio': pm.junio ?? 0,
      'Pago Julio': pm.julio ?? 0, 'Pago Agosto': pm.agosto ?? 0, 'Pago Septiembre': pm.septiembre ?? 0,
      'Pago Octubre': pm.octubre ?? 0, 'Pago Noviembre': pm.noviembre ?? 0, 'Pago Diciembre': pm.diciembre ?? 0,
      'Origen': o.origen === 'manual' ? 'Manual' : 'Excel',
    };
  });

  const wsBase = XLSX.utils.json_to_sheet(datosBase);
  const numCols = Object.keys(datosBase[0] || {}).length;
  const lastCol = XLSX.utils.encode_col(numCols - 1);
  setColumnWidths(wsBase, Array(numCols).fill(16).map((w, i) => i === 2 ? 50 : i === 3 ? 40 : i === 27 ? 35 : w));
  addAutoFilter(wsBase, `A1:${lastCol}${datosBase.length + 1}`);
  const currCols = [11,12,13,14,15,20,21,22,23,24,36,37,38,39,40,41,42,45,46,47,48,49,51,52,53,55,61,64,67,70,71,72,73,74,75,76,77,78,79,80,81,82,83];
  applyCurrencyFormat(wsBase, currCols, 1, datosBase.length);
  applyPercentFormat(wsBase, [69], 1, datosBase.length);
  styleSheet(wsBase, datosBase.length, numCols);
  XLSX.utils.book_append_sheet(wb, wsBase, 'Base de Datos');

  // HOJA 2: Estimaciones
  const datosEst: any[] = [];
  obras.forEach(o => {
    (o.estimaciones || []).forEach(est => {
      datosEst.push({
        'No. Obra': o.numeroObra, 'Nombre Obra': o.nombre, 'Est. #': est.numero,
        'Inicio': est.fechaInicio, 'Término': est.fechaTermino, 'Importe': est.importe,
        '5 al Millar': est.cincoPorMillar, '2 al Millar': est.dosPorMillar,
        'Amortización': est.amortizacion, 'Total Deducciones': est.totalDeducciones,
        'Total a Pagar': est.totalAPagar, 'A Pagar Contratista': est.aPagarContratista,
        'Importe Factura': est.importeFactura, 'No. Factura': est.numeroFactura, 'Fecha': est.fecha,
      });
    });
  });
  if (datosEst.length > 0) {
    const wsEst = XLSX.utils.json_to_sheet(datosEst);
    setColumnWidths(wsEst, [12, 50, 6, 12, 12, 15, 12, 12, 12, 15, 15, 15, 15, 15, 12]);
    addAutoFilter(wsEst, `A1:O${datosEst.length + 1}`);
    applyCurrencyFormat(wsEst, [5, 6, 7, 8, 9, 10, 11, 12], 1, datosEst.length);
    styleSheet(wsEst, datosEst.length, 15);
    XLSX.utils.book_append_sheet(wb, wsEst, 'Estimaciones');
  }

  // HOJA 3: Pagos (Sección 16)
  const conceptoLegible = (p: any): string => {
    const num = p.estimacionNumero || 0;
    const fuente = p.fuenteRecurso ? ` (${p.fuenteRecurso})` : '';
    switch (p.tipo) {
      case 'anticipo': return `Anticipo (30%)${fuente}`;
      case 'estimacion_contratista': return `Estimación ${num} - Pago Contratista${fuente}`;
      case 'cinco_millar': return `Estimación ${num} - 5 al Millar${fuente}`;
      case 'dos_millar': return `Estimación ${num} - 2 al Millar${fuente}`;
      default: return p.concepto || p.tipo;
    }
  };
  const estatusPago = (monto: number, pagado: number): string => {
    if (pagado >= monto && monto > 0) return 'Pagado';
    if (pagado > 0) return 'Parcial';
    return 'Pendiente';
  };

  const datosPagos: any[] = [];
  obras.forEach(o => {
    (o.pagosRecursos || []).forEach(p => {
      datosPagos.push({
        'No. Obra': o.numeroObra, 'Nombre Obra': o.nombre, 'Concepto': conceptoLegible(p),
        'Destinatario': p.destinatario, 'Fuente Recurso': p.fuenteRecurso || 'General',
        'Monto A Pagar': p.monto, 'Monto Pagado': p.montoPagado ?? 0,
        'Fecha de Pago': p.fechaPago || '', 'Referencia': p.referenciaPago || '',
        'Estatus': estatusPago(p.monto, p.montoPagado ?? 0),
      });
      (p.pagosComplementarios || []).forEach((comp, ci) => {
        datosPagos.push({
          'No. Obra': o.numeroObra, 'Nombre Obra': o.nombre,
          'Concepto': `  ↳ Pago Complementario #${ci + 1}`,
          'Destinatario': p.destinatario, 'Fuente Recurso': p.fuenteRecurso || 'General',
          'Monto A Pagar': '', 'Monto Pagado': comp.montoPagado ?? 0,
          'Fecha de Pago': comp.fechaPago || '', 'Referencia': comp.referenciaPago || '',
          'Estatus': (comp.montoPagado ?? 0) > 0 ? 'Pagado' : 'Pendiente',
        });
      });
    });
  });
  if (datosPagos.length > 0) {
    const wsPagos = XLSX.utils.json_to_sheet(datosPagos);
    setColumnWidths(wsPagos, [12, 50, 40, 20, 15, 18, 18, 14, 20, 12]);
    addAutoFilter(wsPagos, `A1:J${datosPagos.length + 1}`);
    applyCurrencyFormat(wsPagos, [5, 6], 1, datosPagos.length);
    styleSheet(wsPagos, datosPagos.length, 10);

    // Totals row
    const totalAPagar = datosPagos.reduce((s, p) => s + (typeof p['Monto A Pagar'] === 'number' ? p['Monto A Pagar'] : 0), 0);
    const totalPagado = datosPagos.reduce((s, p) => s + (typeof p['Monto Pagado'] === 'number' ? p['Monto Pagado'] : 0), 0);
    const totRowIdx = datosPagos.length + 1; // 0-indexed row after header + data
    XLSX.utils.sheet_add_aoa(wsPagos, [['', '', 'TOTAL', '', '', totalAPagar, totalPagado, '', '', '']], { origin: totRowIdx });
    // Style totals
    for (let c = 0; c < 10; c++) {
      const addr = XLSX.utils.encode_cell({ r: totRowIdx, c });
      if (wsPagos[addr]) {
        wsPagos[addr].s = TOTALS_STYLE;
        if (c === 5 || c === 6) wsPagos[addr].z = CURRENCY_FMT;
      }
    }
    // Update range
    const range = XLSX.utils.decode_range(wsPagos['!ref'] || 'A1');
    range.e.r = totRowIdx;
    wsPagos['!ref'] = XLSX.utils.encode_range(range);

    XLSX.utils.book_append_sheet(wb, wsPagos, 'Pagos');
  }

  // HOJA 4: Resumen Financiero
  const resumen = calcularResumenFinanciero(obras, recursosAsignados);
  const datosRes = [
    ['RESUMEN FINANCIERO FISM ' + anio, '', ''],
    ['', '', ''],
    ['Concepto', 'Monto', '%'],
    ['Presupuesto Total', resumen.presupuestoTotal, 1],
    ['Ejercido', resumen.totalPagado, resumen.porcentajeEjecucion / 100],
    ['Disponible', resumen.disponible, (100 - resumen.porcentajeEjecucion) / 100],
    ['', '', ''],
    ['Fuente Federal', resumen.porFuente.federal, ''],
    ['Fuente Estatal', resumen.porFuente.estatal, ''],
    ['Fuente Municipal', resumen.porFuente.municipal, ''],
    ['Fuente Beneficiarios', resumen.porFuente.beneficiario, ''],
    ['', '', ''],
    ['Total de Obras', obras.length, ''],
    ['Terminadas', obras.filter(o => o.estatus === 'Terminada').length, ''],
    ['En Proceso', obras.filter(o => o.estatus === 'En proceso').length, ''],
    ['Sin Iniciar', obras.filter(o => o.estatus === 'Sin iniciar').length, ''],
  ];
  const wsRes = XLSX.utils.aoa_to_sheet(datosRes);
  setColumnWidths(wsRes, [35, 20, 15]);
  wsRes['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 2 } }];
  // Title style
  const titleAddr = XLSX.utils.encode_cell({ r: 0, c: 0 });
  if (wsRes[titleAddr]) wsRes[titleAddr].s = { font: { bold: true, sz: 14, color: { rgb: '1F4E79' } } };
  // Header row style
  for (let c = 0; c < 3; c++) {
    const addr = XLSX.utils.encode_cell({ r: 2, c });
    if (wsRes[addr]) wsRes[addr].s = HEADER_STYLE;
  }
  // Data styles
  for (let r = 3; r < datosRes.length; r++) {
    for (let c = 0; c < 3; c++) {
      const addr = XLSX.utils.encode_cell({ r, c });
      if (wsRes[addr]) wsRes[addr].s = r % 2 === 0 ? ALT_ROW_STYLE : NORMAL_ROW_STYLE;
    }
  }
  [3, 4, 5, 7, 8, 9, 10].forEach(r => {
    const addr = XLSX.utils.encode_cell({ r, c: 1 });
    if (wsRes[addr] && typeof wsRes[addr].v === 'number') wsRes[addr].z = CURRENCY_FMT;
  });
  [3, 4, 5].forEach(r => {
    const addr = XLSX.utils.encode_cell({ r, c: 2 });
    if (wsRes[addr] && typeof wsRes[addr].v === 'number') wsRes[addr].z = PERCENT_FMT;
  });
  XLSX.utils.book_append_sheet(wb, wsRes, 'Resumen Financiero');

  XLSX.writeFile(wb, `Reporte_Completo_FISM_${anio}.xlsx`);
}

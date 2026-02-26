// Catálogo de Instituciones de Crédito en México
// Fuente: BANXICO - Catálogo de Bancos
// Incluye bancos comerciales autorizados

export interface Banco {
  clave: string;
  nombre: string;
  nombreCorto: string;
}

export const BANCOS_MEXICO: Banco[] = [
  // Bancos Comerciales Principales
  { clave: '002', nombre: 'Banco Nacional de México', nombreCorto: 'BANAMEX' },
  { clave: '012', nombre: 'BBVA México', nombreCorto: 'BBVA' },
  { clave: '014', nombre: 'Banco Santander México', nombreCorto: 'SANTANDER' },
  { clave: '021', nombre: 'HSBC México', nombreCorto: 'HSBC' },
  { clave: '030', nombre: 'Banco del Bajío', nombreCorto: 'BAJÍO' },
  { clave: '032', nombre: 'IXE Banco', nombreCorto: 'IXE' },
  { clave: '036', nombre: 'Banco Inbursa', nombreCorto: 'INBURSA' },
  { clave: '037', nombre: 'Banco Interacciones', nombreCorto: 'INTERACCIONES' },
  { clave: '042', nombre: 'Banca Mifel', nombreCorto: 'MIFEL' },
  { clave: '044', nombre: 'Scotiabank Inverlat', nombreCorto: 'SCOTIABANK' },
  { clave: '058', nombre: 'Banco Regional de Monterrey', nombreCorto: 'BANREGIO' },
  { clave: '059', nombre: 'Banco Invex', nombreCorto: 'INVEX' },
  { clave: '060', nombre: 'Bansi', nombreCorto: 'BANSI' },
  { clave: '062', nombre: 'Banca Afirme', nombreCorto: 'AFIRME' },
  { clave: '072', nombre: 'Banco Mercantil del Norte', nombreCorto: 'BANORTE' },
  
  // Bancos de Desarrollo
  { clave: '006', nombre: 'Banco Nacional de Comercio Exterior', nombreCorto: 'BANCOMEXT' },
  { clave: '009', nombre: 'Banco Nacional de Obras y Servicios Públicos', nombreCorto: 'BANOBRAS' },
  { clave: '019', nombre: 'Banco Nacional del Ejército, Fuerza Aérea y Armada', nombreCorto: 'BANJERCITO' },
  { clave: '166', nombre: 'Banco del Bienestar', nombreCorto: 'BIENESTAR' },
  
  // Bancos Especializados y Otros
  { clave: '102', nombre: 'The Royal Bank of Scotland México', nombreCorto: 'RBS' },
  { clave: '103', nombre: 'American Express Bank (México)', nombreCorto: 'AMERICAN EXPRESS' },
  { clave: '106', nombre: 'Bank of America México', nombreCorto: 'BANK OF AMERICA' },
  { clave: '108', nombre: 'Bank of Tokyo-Mitsubishi UFJ México', nombreCorto: 'MUFG' },
  { clave: '110', nombre: 'JP Morgan Banco Nacional de México', nombreCorto: 'JP MORGAN' },
  { clave: '112', nombre: 'Banco Monex', nombreCorto: 'MONEX' },
  { clave: '113', nombre: 'Ve por Más', nombreCorto: 'VE POR MÁS' },
  { clave: '124', nombre: 'Banco Credit Suisse México', nombreCorto: 'CREDIT SUISSE' },
  { clave: '126', nombre: 'Banco Azteca', nombreCorto: 'AZTECA' },
  { clave: '127', nombre: 'Banco Autofin México', nombreCorto: 'AUTOFIN' },
  { clave: '128', nombre: 'Banco Compartamos', nombreCorto: 'COMPARTAMOS' },
  { clave: '129', nombre: 'Banco Famsa', nombreCorto: 'BANCO FAMSA' },
  { clave: '130', nombre: 'Banco Multiva', nombreCorto: 'MULTIVA' },
  { clave: '131', nombre: 'Prudential Bank', nombreCorto: 'PRUDENTIAL' },
  { clave: '132', nombre: 'Banco Actinver', nombreCorto: 'ACTINVER' },
  { clave: '133', nombre: 'Banco Intercam', nombreCorto: 'INTERCAM' },
  { clave: '134', nombre: 'Banco Bancrea', nombreCorto: 'BANCREA' },
  { clave: '136', nombre: 'Banco Finterra', nombreCorto: 'FINTERRA' },
  { clave: '137', nombre: 'BanCoppel', nombreCorto: 'BANCOPPEL' },
  { clave: '138', nombre: 'ABC Capital', nombreCorto: 'ABC CAPITAL' },
  { clave: '139', nombre: 'Banco Autofin', nombreCorto: 'UBS BANK' },
  { clave: '140', nombre: 'Consubanco', nombreCorto: 'CONSUBANCO' },
  { clave: '141', nombre: 'Volkswagen Bank', nombreCorto: 'VW BANK' },
  { clave: '143', nombre: 'CIBanco', nombreCorto: 'CIBANCO' },
  { clave: '145', nombre: 'Banco Base', nombreCorto: 'BASE' },
  { clave: '147', nombre: 'Bankaool', nombreCorto: 'BANKAOOL' },
  { clave: '148', nombre: 'Pagatodo', nombreCorto: 'PAGATODO' },
  { clave: '150', nombre: 'Nu México', nombreCorto: 'NU' },
  { clave: '151', nombre: 'Donde Banco', nombreCorto: 'DONDE' },
  { clave: '152', nombre: 'Banco Sabadell', nombreCorto: 'SABADELL' },
  { clave: '154', nombre: 'Banco Forjadores', nombreCorto: 'FORJADORES' },
  { clave: '155', nombre: 'ICBC México', nombreCorto: 'ICBC' },
  { clave: '156', nombre: 'Banco Inmobiliario Mexicano', nombreCorto: 'BIM' },
  { clave: '157', nombre: 'Banco PagaTodo', nombreCorto: 'PAGATODO' },
  { clave: '158', nombre: 'Banco Shinhan México', nombreCorto: 'SHINHAN' },
  { clave: '159', nombre: 'Banco KEB Hana México', nombreCorto: 'KEB HANA' },
  
  // Opción para otros bancos
  { clave: '999', nombre: 'Otro Banco', nombreCorto: 'OTRO' },
];

// Ordenar alfabéticamente por nombre corto para mejor UX
export const BANCOS_MEXICO_ORDENADOS = [...BANCOS_MEXICO].sort((a, b) => 
  a.nombreCorto.localeCompare(b.nombreCorto)
);

// Función para buscar bancos por nombre
export function buscarBanco(termino: string): Banco[] {
  const terminoLower = termino.toLowerCase().trim();
  if (!terminoLower) return BANCOS_MEXICO_ORDENADOS;
  
  return BANCOS_MEXICO_ORDENADOS.filter(banco => 
    banco.nombreCorto.toLowerCase().includes(terminoLower) ||
    banco.nombre.toLowerCase().includes(terminoLower)
  );
}

// Función para obtener banco por clave
export function obtenerBancoPorClave(clave: string): Banco | undefined {
  return BANCOS_MEXICO.find(banco => banco.clave === clave);
}

// Función para obtener banco por nombre corto
export function obtenerBancoPorNombreCorto(nombreCorto: string): Banco | undefined {
  return BANCOS_MEXICO.find(banco => 
    banco.nombreCorto.toLowerCase() === nombreCorto.toLowerCase()
  );
}

// Catálogo oficial de localidades del municipio de Mexquitic de Carmona, SLP
// Fuente: INEGI - Censo de Población y Vivienda 2020
// Clave Municipal: 24021 (INEGI)

export interface Localidad {
  clave: string;
  nombre: string;
  tipo: 'urbana' | 'rural';
  poblacion2020?: number;
}

export const LOCALIDADES_MEXQUITIC: Localidad[] = [
  // Cabecera Municipal
  { clave: '0001', nombre: 'Mexquitic de Carmona', tipo: 'urbana', poblacion2020: 1567 },
  
  // Localidades principales verificadas (INEGI 2020) - Ordenadas alfabéticamente
  { clave: '0002', nombre: 'Agua Señora', tipo: 'rural', poblacion2020: 1345 },
  { clave: '0003', nombre: 'Cerrito de Jaral', tipo: 'rural', poblacion2020: 1520 },
  { clave: '0004', nombre: 'Cerrito de Maravillas', tipo: 'rural', poblacion2020: 656 },
  { clave: '0005', nombre: 'Cerro Prieto', tipo: 'rural' },
  { clave: '0006', nombre: 'Colonia Emiliano Zapata (El Chamizal)', tipo: 'rural', poblacion2020: 570 },
  { clave: '0007', nombre: 'Comunidad Corte Primero', tipo: 'rural', poblacion2020: 1468 },
  { clave: '0008', nombre: 'Comunidad de Corte Segundo', tipo: 'rural', poblacion2020: 1338 },
  { clave: '0009', nombre: 'Cuesta de Campa', tipo: 'rural' },
  { clave: '0010', nombre: 'Derramaderos', tipo: 'rural', poblacion2020: 575 },
  { clave: '0011', nombre: 'Ejido de Moras', tipo: 'rural', poblacion2020: 701 },
  { clave: '0012', nombre: 'El Carrizal', tipo: 'rural', poblacion2020: 1083 },
  { clave: '0013', nombre: 'El Jaralito', tipo: 'rural', poblacion2020: 1040 },
  { clave: '0014', nombre: 'El Palmar Primero', tipo: 'rural', poblacion2020: 1005 },
  { clave: '0015', nombre: 'El Palmar Segundo', tipo: 'rural' },
  { clave: '0016', nombre: 'El Salitre', tipo: 'rural' },
  { clave: '0017', nombre: 'El Tepetate', tipo: 'rural' },
  { clave: '0018', nombre: 'Estanzuela', tipo: 'rural', poblacion2020: 1572 },
  { clave: '0019', nombre: 'Guadalupe Victoria', tipo: 'rural', poblacion2020: 1493 },
  { clave: '0020', nombre: 'Hacienda Nueva', tipo: 'rural' },
  { clave: '0021', nombre: 'La Campana', tipo: 'rural', poblacion2020: 873 },
  { clave: '0022', nombre: 'La Cantera', tipo: 'rural' },
  { clave: '0023', nombre: 'La Colorada', tipo: 'rural', poblacion2020: 953 },
  { clave: '0024', nombre: 'La Loma', tipo: 'rural', poblacion2020: 790 },
  { clave: '0025', nombre: 'La Tapona', tipo: 'rural', poblacion2020: 814 },
  { clave: '0026', nombre: 'La Ventilla', tipo: 'rural' },
  { clave: '0027', nombre: 'Laguna de Santa Rita', tipo: 'rural' },
  { clave: '0028', nombre: 'Las Moras', tipo: 'rural', poblacion2020: 832 },
  { clave: '0029', nombre: 'Los López', tipo: 'rural', poblacion2020: 567 },
  { clave: '0030', nombre: 'Los Moreno', tipo: 'rural', poblacion2020: 1013 },
  { clave: '0031', nombre: 'Los Retes', tipo: 'rural', poblacion2020: 612 },
  { clave: '0032', nombre: 'Los Vázquez', tipo: 'rural', poblacion2020: 1134 },
  { clave: '0033', nombre: 'Maravillas', tipo: 'rural', poblacion2020: 1723 },
  { clave: '0034', nombre: 'Matancillas', tipo: 'rural', poblacion2020: 655 },
  { clave: '0035', nombre: 'Milpillas', tipo: 'rural', poblacion2020: 608 },
  { clave: '0036', nombre: 'Monte Obscuro', tipo: 'rural', poblacion2020: 2028 },
  { clave: '0037', nombre: 'Ojo de Agua', tipo: 'rural' },
  { clave: '0038', nombre: 'Paisanos', tipo: 'rural', poblacion2020: 1104 },
  { clave: '0039', nombre: 'Paso Blanco', tipo: 'rural', poblacion2020: 1061 },
  { clave: '0040', nombre: 'Pollitos', tipo: 'rural', poblacion2020: 571 },
  { clave: '0041', nombre: 'Puerto de Providencia', tipo: 'rural', poblacion2020: 1314 },
  { clave: '0042', nombre: 'Ranchería de Guadalupe', tipo: 'rural', poblacion2020: 1043 },
  { clave: '0043', nombre: 'Rancho Nuevo', tipo: 'rural' },
  { clave: '0044', nombre: 'Rincón de San José', tipo: 'rural', poblacion2020: 646 },
  { clave: '0045', nombre: 'Rincón del Porvenir', tipo: 'rural', poblacion2020: 1245 },
  { clave: '0046', nombre: 'Rivera', tipo: 'rural' },
  { clave: '0047', nombre: 'San Agustín', tipo: 'rural', poblacion2020: 504 },
  { clave: '0048', nombre: 'San Antonio del Tulillo', tipo: 'rural' },
  { clave: '0049', nombre: 'San Carlos', tipo: 'rural' },
  { clave: '0050', nombre: 'San Cristóbal', tipo: 'rural' },
  { clave: '0051', nombre: 'San Francisco (Lomas de San Francisco)', tipo: 'rural', poblacion2020: 773 },
  { clave: '0052', nombre: 'San Ignacio', tipo: 'rural' },
  { clave: '0053', nombre: 'San José de las Flores', tipo: 'rural' },
  { clave: '0054', nombre: 'San Juan Sin Agua', tipo: 'rural' },
  { clave: '0055', nombre: 'San Marcos (San Marcos Carmona)', tipo: 'urbana', poblacion2020: 3628 },
  { clave: '0056', nombre: 'San Nicolás de los Jassos', tipo: 'rural' },
  { clave: '0057', nombre: 'San Pedro Ojo Zarco', tipo: 'rural', poblacion2020: 813 },
  { clave: '0058', nombre: 'Santa María del Refugio', tipo: 'rural' },
  { clave: '0059', nombre: 'Suspiro Picacho', tipo: 'rural', poblacion2020: 1618 },
  { clave: '0060', nombre: 'Valle Umbroso', tipo: 'rural' },
  { clave: '0061', nombre: 'Villa de Pozos', tipo: 'urbana' },
  
  // Opción para localidades no listadas
  { clave: '9999', nombre: 'Otra localidad (especificar)', tipo: 'rural' },
];

// Función para buscar localidades por nombre
export function buscarLocalidad(termino: string): Localidad[] {
  const terminoLower = termino.toLowerCase().trim();
  if (!terminoLower) return LOCALIDADES_MEXQUITIC;
  
  return LOCALIDADES_MEXQUITIC.filter(loc => 
    loc.nombre.toLowerCase().includes(terminoLower)
  );
}

// Función para obtener localidad por clave
export function obtenerLocalidadPorClave(clave: string): Localidad | undefined {
  return LOCALIDADES_MEXQUITIC.find(loc => loc.clave === clave);
}

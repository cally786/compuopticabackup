// Simplified mock list of Colombian departments and cities
// Note: This is a representative subset for demo; expand as needed

export const colombianDepartments: string[] = [
  'Amazonas','Antioquia','Arauca','Atlántico','Bogotá D.C.','Bolívar','Boyacá','Caldas','Caquetá','Casanare','Cauca','Cesar','Chocó','Córdoba','Cundinamarca','Guainía','Guaviare','Huila','La Guajira','Magdalena','Meta','Nariño','Norte de Santander','Putumayo','Quindío','Risaralda','San Andrés y Providencia','Santander','Sucre','Tolima','Valle del Cauca','Vaupés','Vichada'
]

export const citiesByDepartment: Record<string, string[]> = {
  'Amazonas': ['Leticia','Puerto Nariño'],
  'Antioquia': ['Medellín','Bello','Itagüí','Envigado','Rionegro','Apartadó','Turbo','Sabaneta','La Estrella','Caldas'],
  'Arauca': ['Arauca','Saravena','Tame','Arauquita'],
  'Atlántico': ['Barranquilla','Soledad','Malambo','Galapa','Puerto Colombia','Sabanalarga'],
  'Bogotá D.C.': ['Bogotá'],
  'Bolívar': ['Cartagena','Magangué','Turbaco','Arjona','El Carmen de Bolívar'],
  'Boyacá': ['Tunja','Duitama','Sogamoso','Chiquinquirá','Paipa'],
  'Caldas': ['Manizales','Chinchiná','Villamaría','La Dorada'],
  'Caquetá': ['Florencia','San Vicente del Caguán'],
  'Casanare': ['Yopal','Aguazul','Villanueva'],
  'Cauca': ['Popayán','Santander de Quilichao','Puerto Tejada'],
  'Cesar': ['Valledupar','Aguachica','Bosconia'],
  'Chocó': ['Quibdó','Istmina','Tadó'],
  'Córdoba': ['Montería','Lorica','Sahagún','Cereté'],
  'Cundinamarca': ['Soacha','Zipaquirá','Chía','Facatativá','Girardot','Funza','Madrid'],
  'Guainía': ['Inírida'],
  'Guaviare': ['San José del Guaviare'],
  'Huila': ['Neiva','Pitalito','Garzón'],
  'La Guajira': ['Riohacha','Maicao','Uribia'],
  'Magdalena': ['Santa Marta','Ciénaga','Fundación'],
  'Meta': ['Villavicencio','Acacías','Granada'],
  'Nariño': ['Pasto','Ipiales','Tumaco'],
  'Norte de Santander': ['Cúcuta','Ocaña','Pamplona','Los Patios'],
  'Putumayo': ['Mocoa','Puerto Asís'],
  'Quindío': ['Armenia','Calarcá','Montenegro'],
  'Risaralda': ['Pereira','Dosquebradas','Santa Rosa de Cabal'],
  'San Andrés y Providencia': ['San Andrés','Providencia'],
  'Santander': ['Bucaramanga','Floridablanca','Girón','Piedecuesta','Barrancabermeja'],
  'Sucre': ['Sincelejo','Corozal','Sampués'],
  'Tolima': ['Ibagué','Espinal','Honda'],
  'Valle del Cauca': ['Cali','Palmira','Buenaventura','Tuluá','Cartago','Buga','Jamundí'],
  'Vaupés': ['Mitú'],
  'Vichada': ['Puerto Carreño']
}

// Helper to get cities safely
export const getCitiesForDepartment = (department?: string): string[] => {
  if (!department) return []
  return citiesByDepartment[department] || []
}

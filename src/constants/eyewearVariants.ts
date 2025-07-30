// ================================================================
// EYEWEAR VARIANTS CONSTANTS - Colores y tallas estándar para gafas
// ================================================================

export interface EyewearColor {
  value: string
  label: string
  hexCode?: string
  cssClass: string
}

export interface EyewearSize {
  value: string
  label: string
  description: string
}

export interface EyewearMaterial {
  value: string
  label: string
  description: string
}

/**
 * Interface for eyewear style configuration
 * @interface EyewearStyle
 * @property {string} value - Unique identifier for the style (e.g., 'aviador', 'wayfarer')
 * @property {string} label - Human-readable display name (e.g., 'Aviador', 'Wayfarer')
 * @property {string} description - Detailed description of the style characteristics
 */
export interface EyewearStyle {
  value: string
  label: string
  description: string
}

// ===== COLORES ESTÁNDAR PARA GAFAS =====
export const EYEWEAR_COLORS: readonly EyewearColor[] = Object.freeze([
  // ===== BÁSICOS CLÁSICOS =====
  { value: 'negro', label: 'Negro', hexCode: '#000000', cssClass: 'bg-black' },
  { value: 'marron', label: 'Marrón', hexCode: '#8B4513', cssClass: 'bg-amber-800' },
  { value: 'transparente', label: 'Transparente', cssClass: 'bg-gray-100 border border-gray-300' },
  { value: 'blanco', label: 'Blanco', hexCode: '#FFFFFF', cssClass: 'bg-white border border-gray-300' },
  
  // ===== CAREY & TORTOISESHELL (COMPLETO) =====
  { value: 'carey_clasico', label: 'Carey Clásico', hexCode: '#A0522D', cssClass: 'bg-gradient-to-br from-amber-800 via-amber-600 to-yellow-700' },
  { value: 'carey_oscuro', label: 'Carey Oscuro', cssClass: 'bg-gradient-to-br from-amber-900 via-amber-800 to-yellow-800' },
  { value: 'carey_claro', label: 'Carey Claro', cssClass: 'bg-gradient-to-br from-amber-400 via-yellow-600 to-orange-500' },
  { value: 'carey_azul', label: 'Carey Azul', cssClass: 'bg-gradient-to-br from-slate-800 via-blue-800 to-slate-700' },
  { value: 'carey_verde', label: 'Carey Verde', cssClass: 'bg-gradient-to-br from-slate-800 via-green-800 to-slate-700' },
  { value: 'carey_gris', label: 'Carey Gris', cssClass: 'bg-gradient-to-br from-gray-800 via-gray-600 to-slate-500' },
  { value: 'carey_rosa', label: 'Carey Rosa', cssClass: 'bg-gradient-to-br from-slate-800 via-pink-800 to-slate-700' },
  { value: 'tortoiseshell_honey', label: 'Tortoiseshell Miel', cssClass: 'bg-gradient-to-br from-amber-600 via-yellow-500 to-orange-400' },
  
  // ===== METÁLICOS COMPLETOS =====
  { value: 'dorado', label: 'Dorado', hexCode: '#FFD700', cssClass: 'bg-yellow-400' },
  { value: 'oro_rosa', label: 'Oro Rosa', hexCode: '#E8B4CB', cssClass: 'bg-pink-300' },
  { value: 'oro_champagne', label: 'Oro Champagne', cssClass: 'bg-yellow-200' },
  { value: 'plateado', label: 'Plateado', hexCode: '#C0C0C0', cssClass: 'bg-gray-300' },
  { value: 'bronce', label: 'Bronce', hexCode: '#CD7F32', cssClass: 'bg-amber-600' },
  { value: 'gunmetal', label: 'Gunmetal', cssClass: 'bg-slate-600' },
  { value: 'titanio', label: 'Titanio', cssClass: 'bg-gray-400' },
  { value: 'cobre', label: 'Cobre', cssClass: 'bg-orange-600' },
  
  // ===== COLORES SÓLIDOS =====
  { value: 'azul_marino', label: 'Azul Marino', cssClass: 'bg-blue-900' },
  { value: 'azul_real', label: 'Azul Real', cssClass: 'bg-blue-600' },
  { value: 'azul_cielo', label: 'Azul Cielo', cssClass: 'bg-blue-400' },
  { value: 'verde_bosque', label: 'Verde Bosque', cssClass: 'bg-green-800' },
  { value: 'verde_esmeralda', label: 'Verde Esmeralda', cssClass: 'bg-green-600' },
  { value: 'verde_oliva', label: 'Verde Oliva', cssClass: 'bg-green-700' },
  { value: 'rojo_vino', label: 'Rojo Vino', cssClass: 'bg-red-800' },
  { value: 'rojo_cereza', label: 'Rojo Cereza', cssClass: 'bg-red-600' },
  { value: 'rosa_polvoso', label: 'Rosa Polvoso', cssClass: 'bg-pink-400' },
  { value: 'rosa_fucsia', label: 'Rosa Fucsia', cssClass: 'bg-pink-600' },
  { value: 'morado_ciruela', label: 'Morado Ciruela', cssClass: 'bg-purple-800' },
  { value: 'morado_lavanda', label: 'Lavanda', cssClass: 'bg-purple-400' },
  
  // ===== GRISES Y NEUTROS =====
  { value: 'gris_carbono', label: 'Gris Carbón', cssClass: 'bg-gray-800' },
  { value: 'gris_perla', label: 'Gris Perla', cssClass: 'bg-gray-400' },
  { value: 'gris_claro', label: 'Gris Claro', cssClass: 'bg-gray-300' },
  { value: 'hueso', label: 'Hueso', hexCode: '#F5F5DC', cssClass: 'bg-stone-200' },
  { value: 'marfil', label: 'Marfil', cssClass: 'bg-yellow-50 border border-gray-300' },
  { value: 'beige', label: 'Beige', cssClass: 'bg-stone-300' },
  
  // ===== COLORES TRANSLÚCIDOS =====
  { value: 'cristal_azul', label: 'Cristal Azul', cssClass: 'bg-blue-100 border border-blue-300' },
  { value: 'cristal_rosa', label: 'Cristal Rosa', cssClass: 'bg-pink-100 border border-pink-300' },
  { value: 'cristal_verde', label: 'Cristal Verde', cssClass: 'bg-green-100 border border-green-300' },
  { value: 'cristal_amarillo', label: 'Cristal Amarillo', cssClass: 'bg-yellow-100 border border-yellow-300' },
  
  // ===== EFECTOS ESPECIALES (LENTES) =====
  { value: 'espejo_azul', label: 'Espejo Azul', cssClass: 'bg-gradient-to-r from-blue-400 to-blue-600' },
  { value: 'espejo_verde', label: 'Espejo Verde', cssClass: 'bg-gradient-to-r from-green-400 to-green-600' },
  { value: 'espejo_dorado', label: 'Espejo Dorado', cssClass: 'bg-gradient-to-r from-yellow-400 to-yellow-600' },
  { value: 'espejo_plata', label: 'Espejo Plata', cssClass: 'bg-gradient-to-r from-gray-300 to-gray-500' },
  { value: 'degradado_gris', label: 'Degradado Gris', cssClass: 'bg-gradient-to-b from-gray-800 to-gray-400' },
  { value: 'degradado_marron', label: 'Degradado Marrón', cssClass: 'bg-gradient-to-b from-amber-800 to-amber-400' },
  
  // ===== COLORES VINTAGE/RETRO =====
  { value: 'salmon', label: 'Salmón', cssClass: 'bg-orange-300' },
  { value: 'turquesa', label: 'Turquesa', cssClass: 'bg-teal-500' },
  { value: 'coral', label: 'Coral', cssClass: 'bg-orange-400' },
  { value: 'menta', label: 'Menta', cssClass: 'bg-green-300' },
  { value: 'lila', label: 'Lila', cssClass: 'bg-purple-300' }
])

// ===== TALLAS ESTÁNDAR PARA GAFAS =====
// Basado en medidas reales de la industria (Lens Width - Bridge Width - Temple Length)
export const EYEWEAR_SIZES: readonly EyewearSize[] = Object.freeze([
  // ===== TALLAS POR CATEGORÍA =====
  { value: 'xs', label: 'XS (47-50mm)', description: 'Extra Pequeña - Cara estrecha, niños' },
  { value: 's', label: 'S (51-53mm)', description: 'Pequeña - Cara delgada, rostro angular' },
  { value: 'm', label: 'M (54-56mm)', description: 'Mediana - Talla más común, rostro promedio' },
  { value: 'l', label: 'L (57-59mm)', description: 'Grande - Cara ancha, rostro cuadrado' },
  { value: 'xl', label: 'XL (60-62mm)', description: 'Extra Grande - Cara muy ancha, oversize' },
  
  // ===== MEDIDAS ESPECÍFICAS DE LENTE =====
  { value: '47', label: '47mm', description: 'Muy pequeño - Niños, cara estrecha' },
  { value: '48', label: '48mm', description: 'Pequeño - Rostro delgado' },
  { value: '49', label: '49mm', description: 'Pequeño-Mediano' },
  { value: '50', label: '50mm', description: 'Pequeño-Mediano' },
  { value: '51', label: '51mm', description: 'Mediano pequeño' },
  { value: '52', label: '52mm', description: 'Mediano' },
  { value: '53', label: '53mm', description: 'Mediano' },
  { value: '54', label: '54mm', description: 'Mediano - Talla más popular' },
  { value: '55', label: '55mm', description: 'Mediano-Grande' },
  { value: '56', label: '56mm', description: 'Grande' },
  { value: '57', label: '57mm', description: 'Grande' },
  { value: '58', label: '58mm', description: 'Grande - Cara ancha' },
  { value: '59', label: '59mm', description: 'Muy grande' },
  { value: '60', label: '60mm', description: 'Extra grande' },
  { value: '61', label: '61mm', description: 'Extra grande - Oversize' },
  { value: '62', label: '62mm', description: 'Máximo estándar - Oversize' },
  
  // ===== FORMATOS COMPLETOS (Lente-Puente-Patilla) =====
  { value: '52-18-140', label: '52-18-140', description: 'Mediano: 52mm lente, 18mm puente, 140mm patilla' },
  { value: '54-16-140', label: '54-16-140', description: 'Mediano: 54mm lente, 16mm puente, 140mm patilla' },
  { value: '56-17-145', label: '56-17-145', description: 'Grande: 56mm lente, 17mm puente, 145mm patilla' },
  { value: '58-15-145', label: '58-15-145', description: 'Grande: 58mm lente, 15mm puente, 145mm patilla' }
])

// ===== MATERIALES ESTÁNDAR PARA GAFAS =====
export const EYEWEAR_MATERIALS: readonly EyewearMaterial[] = Object.freeze([
  // ===== ACETATOS =====
  { value: 'acetato_celulosa', label: 'Acetato de Celulosa', description: 'Material clásico de algodón y fibras de madera, hipoalergénico' },
  { value: 'bio_acetato', label: 'Bio-Acetato', description: 'Acetato ecológico 100% biodegradable en 115 días, libre de BPA' },
  { value: 'acetato_italiano', label: 'Acetato Italiano', description: 'Acetato premium de Mazzucchelli, máxima calidad y durabilidad' },
  { value: 'zyl', label: 'Zyl (Acetato)', description: 'Término común para acetato de celulosa, flexible y personalizable' },
  
  // ===== METALES PUROS =====
  { value: 'titanio_puro', label: 'Titanio Puro', description: 'Metal aeroespacial, 29% más liviano, hipoalergénico, no se oxida' },
  { value: 'acero_inoxidable', label: 'Acero Inoxidable', description: 'Resistente a corrosión, duradero, ajustable' },
  { value: 'aluminio', label: 'Aluminio', description: 'Ultra liviano, resistente a corrosión, colores limitados' },
  { value: 'beta_titanio', label: 'Beta Titanio', description: 'Aleación de titanio más flexible y resistente' },
  { value: 'monel', label: 'Monel', description: 'Aleación níquel-cobre, resistente a corrosión marina' },
  
  // ===== ALEACIONES METÁLICAS =====
  { value: 'metal_memoria', label: 'Metal con Memoria', description: 'Aleación que vuelve a su forma original tras deformarse' },
  { value: 'berilio', label: 'Berilio', description: 'Aleación ligera y resistente, uso premium' },
  { value: 'inconel', label: 'Inconel', description: 'Superaleación resistente a altas temperaturas' },
  { value: 'niquel_titanio', label: 'Níquel-Titanio', description: 'Aleación súper elástica con memoria de forma' },
  
  // ===== MATERIALES SINTÉTICOS AVANZADOS =====
  { value: 'tr90', label: 'TR-90', description: 'Termoplástico súper flexible, 60% más liviano, deportivo' },
  { value: 'nylon', label: 'Nylon', description: 'Resistente a impactos, flexible, ideal para deportes' },
  { value: 'ultem', label: 'Ultem (PEI)', description: 'Termoplástico de alta performance, resistente a químicos' },
  { value: 'grilamid', label: 'Grilamid TR-55', description: 'Poliamida translúcida, ultra resistente y liviana' },
  
  // ===== FIBRAS AVANZADAS =====
  { value: 'fibra_carbono', label: 'Fibra de Carbono', description: 'Material aeroespacial, 60% más liviano que metal, súper resistente' },
  { value: 'fibra_vidrio', label: 'Fibra de Vidrio', description: 'Compuesto resistente y liviano, menos costoso que carbono' },
  { value: 'kevlar', label: 'Kevlar', description: 'Fibra aramídica ultra resistente, usada en aplicaciones balísticas' },
  
  // ===== MATERIALES NATURALES =====
  { value: 'cuerno_bufalo', label: 'Cuerno de Búfalo', description: 'Material natural único, patrones irrepetibles, ultra liviano' },
  { value: 'cuerno_genuine', label: 'Cuerno Genuino', description: 'Cuerno animal auténtico, no retiene calor, patrones naturales' },
  { value: 'carey_genuino', label: 'Carey Genuino', description: 'Caparazón de tortuga histórico (prohibido), ahora sintético' },
  
  // ===== MADERAS =====
  { value: 'madera_bambu', label: 'Bambú', description: 'Madera sostenible de crecimiento rápido, liviana y flexible' },
  { value: 'madera_nogal', label: 'Nogal', description: 'Madera premium con vetas hermosas, durable' },
  { value: 'madera_ebano', label: 'Ébano', description: 'Madera oscura y densa, muy durable y elegante' },
  { value: 'madera_roble', label: 'Roble', description: 'Madera clásica resistente, vetas distintivas' },
  { value: 'madera_cerezo', label: 'Cerezo', description: 'Madera rojiza, suave al tacto, envejecimiento hermoso' },
  
  // ===== MATERIALES HÍBRIDOS =====
  { value: 'acetato_metal', label: 'Acetato + Metal', description: 'Combinación: frente acetato, varillas metal, versátil' },
  { value: 'titanio_acetato', label: 'Titanio + Acetato', description: 'Núcleo titanio con recubrimiento acetato, premium' },
  { value: 'madera_metal', label: 'Madera + Metal', description: 'Frente madera con bisagras y detalles metálicos' },
  { value: 'carbono_titanio', label: 'Carbono + Titanio', description: 'Combinación aeroespacial, máximo rendimiento' },
  
  // ===== MATERIALES ECO-FRIENDLY =====
  { value: 'ricino', label: 'Aceite de Ricino', description: 'Bioplástico de aceite de ricino, completamente renovable' },
  { value: 'algas_marinas', label: 'Algas Marinas', description: 'Biomaterial de algas, captura CO2, completamente sostenible' },
  { value: 'corcho', label: 'Corcho', description: 'Material natural portugués, liviano, hipoalergénico' },
  { value: 'pla_3d', label: 'PLA (Ácido Poliláctico)', description: 'Bioplástico de maíz, biodegradable, para impresión 3D' },
  
  // ===== MATERIALES ESPECIALIZADOS =====
  { value: 'policarbonato', label: 'Policarbonato', description: 'Resistente a impactos, lentes de seguridad, deportivo' },
  { value: 'acetato_marino', label: 'Acetato Marino', description: 'Acetato resistente a agua salada, uso náutico' },
  { value: 'titanio_medico', label: 'Titanio Médico', description: 'Grado médico, biocompatible, para pieles sensibles' }
])

// ===== ESTILOS ESTÁNDAR PARA GAFAS =====
/**
 * Standard eyewear styles with comprehensive categorization
 * Organized by: Classic, Geometric, Modern, Sports, Vintage, Specialized, Unique, Minimalist
 * @type {EyewearStyle[]}
 * @readonly
 */
export const EYEWEAR_STYLES: readonly EyewearStyle[] = Object.freeze([
  // ===== CLÁSICOS ATEMPORALES =====
  { value: 'aviador', label: 'Aviador', description: 'Icónico militar, lentes gota invertida, puente doble' },
  { value: 'wayfarer', label: 'Wayfarer', description: 'Ray-Ban clásico, rectangular trapecio, esquinas redondeadas' },
  { value: 'clubmaster', label: 'Clubmaster', description: 'Medio marco, superior grueso, inferior al aire' },
  { value: 'redondo', label: 'Redondo', description: 'Lentes perfectamente circulares, estilo intelectual' },
  { value: 'cat_eye', label: 'Cat Eye', description: 'Esquinas alzadas felinas, glamour vintage años 50' },
  
  // ===== FORMAS GEOMÉTRICAS =====
  { value: 'rectangular', label: 'Rectangular', description: 'Forma horizontal alargada, líneas rectas' },
  { value: 'cuadrado', label: 'Cuadrado', description: 'Ángulos de 90°, forma geométrica pura' },
  { value: 'hexagonal', label: 'Hexagonal', description: 'Seis lados, forma innovadora y moderna' },
  { value: 'octagonal', label: 'Octagonal', description: 'Ocho lados, vintage único años 70' },
  { value: 'ovalado', label: 'Ovalado', description: 'Forma suave elíptica, favorece rostros angulares' },
  
  // ===== ESTILOS MODERNOS =====
  { value: 'shield', label: 'Shield/Pantalla', description: 'Lente única envolvente, futurista deportivo' },
  { value: 'wraparound', label: 'Envolvente', description: 'Curva alrededor de la cara, deportivo extremo' },
  { value: 'rimless', label: 'Al Aire (Rimless)', description: 'Sin marco, solo lentes y varillas, minimalista' },
  { value: 'semi_rimless', label: 'Semi Al Aire', description: 'Marco superior, inferior al aire, elegante' },
  { value: 'oversized', label: 'Oversize', description: 'Extra grandes, cobertura máxima, glamour' },
  
  // ===== ESTILOS DEPORTIVOS =====
  { value: 'deportivo_racing', label: 'Racing Deportivo', description: 'Aerodinámico, ventilación, alta performance' },
  { value: 'ciclismo', label: 'Ciclismo', description: 'Curvo, aerodinámico, lentes intercambiables' },
  { value: 'running', label: 'Running', description: 'Liviano, antideslizante, resistente al sudor' },
  { value: 'acuatico', label: 'Acuático', description: 'Flotante, resistente agua salada, polarizado' },
  { value: 'montana', label: 'Montañismo', description: 'Protección lateral, cordón seguridad, UV extremo' },
  
  // ===== VINTAGE/RETRO =====
  { value: 'vintage_50s', label: 'Vintage Años 50', description: 'Cat eye pronunciado, colores pasteles' },
  { value: 'vintage_60s', label: 'Vintage Años 60', description: 'Formas geométricas, colores vivos' },
  { value: 'vintage_70s', label: 'Vintage Años 70', description: 'Oversize, formas redondeadas, tonos tierra' },
  { value: 'vintage_80s', label: 'Vintage Años 80', description: 'Formas angulares, colores neón' },
  { value: 'steampunk', label: 'Steampunk', description: 'Estilo victoriano industrial, detalles metálicos' },
  
  // ===== ESTILOS ESPECIALIZADOS =====
  { value: 'piloto', label: 'Piloto', description: 'Aviador extremo, protección máxima, profesional' },
  { value: 'motociclista', label: 'Motociclista', description: 'Envolvente, anti-viento, resistente a impactos' },
  { value: 'pescador', label: 'Pescador', description: 'Polarizado, flotante, resistente agua salada' },
  { value: 'esqui', label: 'Esquí/Nieve', description: 'Protección lateral, anti-reflejo nieve, cordón' },
  { value: 'seguridad', label: 'Seguridad Industrial', description: 'Certificado ANSI, resistente impactos, lateral cerrado' },
  
  // ===== FORMAS ÚNICAS =====
  { value: 'mariposa', label: 'Mariposa', description: 'Forma orgánica de alas, femenino elegante' },
  { value: 'corazon', label: 'Corazón', description: 'Forma romántica, parte superior más ancha' },
  { value: 'gota', label: 'Gota', description: 'Forma lágrima, suave y orgánica' },
  { value: 'diamante', label: 'Diamante', description: 'Forma romboidal, ángulos suaves' },
  
  // ===== MODERNOS MINIMALISTAS =====
  { value: 'bauhaus', label: 'Bauhaus', description: 'Diseño funcional puro, líneas limpias' },
  { value: 'escandinavo', label: 'Escandinavo', description: 'Minimalista nórdico, materiales naturales' },
  { value: 'futurista', label: 'Futurista', description: 'Formas innovadoras, materiales avanzados' },
  { value: 'arquitectonico', label: 'Arquitectónico', description: 'Inspirado en estructuras, líneas constructivistas' }
])

// ===== PERFORMANCE-OPTIMIZED LOOKUP MAPS =====
// Internal caches for O(1) lookups while preserving original array-based API

/**
 * Internal performance cache for color lookups - O(1) vs O(n)
 * @private
 */
const COLOR_LOOKUP_MAP = new Map<string, EyewearColor>(
  EYEWEAR_COLORS.map(color => [color.value, color])
)

/**
 * Internal performance cache for size lookups - O(1) vs O(n)
 * @private
 */
const SIZE_LOOKUP_MAP = new Map<string, EyewearSize>(
  EYEWEAR_SIZES.map(size => [size.value, size])
)

/**
 * Internal performance cache for material lookups - O(1) vs O(n)
 * @private
 */
const MATERIAL_LOOKUP_MAP = new Map<string, EyewearMaterial>(
  EYEWEAR_MATERIALS.map(material => [material.value, material])
)

/**
 * Internal performance cache for style lookups - O(1) vs O(n)
 * @private
 */
const STYLE_LOOKUP_MAP = new Map<string, EyewearStyle>(
  EYEWEAR_STYLES.map(style => [style.value, style])
)

// ===== HELPER FUNCTIONS =====

/**
 * Retrieves eyewear color configuration by value identifier
 * @param {string} value - The color value identifier (e.g., 'negro', 'carey_clasico')
 * @returns {EyewearColor | undefined} Color configuration object or undefined if not found
 * @example
 * const blackColor = getColorByValue('negro')
 * // Returns: { value: 'negro', label: 'Negro', hexCode: '#000000', cssClass: 'bg-black' }
 */
export function getColorByValue(value: string): EyewearColor | undefined {
  return COLOR_LOOKUP_MAP.get(value)
}

/**
 * Retrieves eyewear size configuration by value identifier
 * @param {string} value - The size value identifier (e.g., 'xs', '54', '52-18-140')
 * @returns {EyewearSize | undefined} Size configuration object or undefined if not found
 * @example
 * const mediumSize = getSizeByValue('m')
 * // Returns: { value: 'm', label: 'M (54-56mm)', description: 'Mediana - Talla más común, rostro promedio' }
 */
export function getSizeByValue(value: string): EyewearSize | undefined {
  return SIZE_LOOKUP_MAP.get(value)
}

/**
 * Retrieves eyewear material configuration by value identifier
 * @param {string} value - The material value identifier (e.g., 'acetato_celulosa', 'titanio_puro')
 * @returns {EyewearMaterial | undefined} Material configuration object or undefined if not found
 * @example
 * const titanium = getMaterialByValue('titanio_puro')
 * // Returns: { value: 'titanio_puro', label: 'Titanio Puro', description: 'Metal aeroespacial...' }
 */
export function getMaterialByValue(value: string): EyewearMaterial | undefined {
  return MATERIAL_LOOKUP_MAP.get(value)
}

/**
 * Retrieves eyewear style configuration by value identifier
 * @param {string} value - The style value identifier (e.g., 'aviador', 'wayfarer', 'cat_eye')
 * @returns {EyewearStyle | undefined} Style configuration object or undefined if not found
 * @example
 * const aviator = getStyleByValue('aviador')
 * // Returns: { value: 'aviador', label: 'Aviador', description: 'Icónico militar, lentes gota invertida...' }
 */
export function getStyleByValue(value: string): EyewearStyle | undefined {
  return STYLE_LOOKUP_MAP.get(value)
}

// ===== VALIDATION FUNCTIONS =====

/**
 * Validates if a color value exists in the eyewear colors collection
 * @param {string} color - The color value to validate
 * @returns {boolean} True if the color exists, false otherwise
 * @example
 * isValidColor('negro') // Returns: true
 * isValidColor('invalid_color') // Returns: false
 */
export function isValidColor(color: string): boolean {
  return COLOR_LOOKUP_MAP.has(color)
}

/**
 * Validates if a size value exists in the eyewear sizes collection
 * @param {string} size - The size value to validate
 * @returns {boolean} True if the size exists, false otherwise
 * @example
 * isValidSize('m') // Returns: true
 * isValidSize('invalid_size') // Returns: false
 */
export function isValidSize(size: string): boolean {
  return SIZE_LOOKUP_MAP.has(size)
}

/**
 * Validates if a material value exists in the eyewear materials collection
 * @param {string} material - The material value to validate
 * @returns {boolean} True if the material exists, false otherwise
 * @example
 * isValidMaterial('titanio_puro') // Returns: true
 * isValidMaterial('invalid_material') // Returns: false
 */
export function isValidMaterial(material: string): boolean {
  return MATERIAL_LOOKUP_MAP.has(material)
}

/**
 * Validates if a style value exists in the eyewear styles collection
 * @param {string} style - The style value to validate
 * @returns {boolean} True if the style exists, false otherwise
 * @example
 * isValidStyle('aviador') // Returns: true
 * isValidStyle('invalid_style') // Returns: false
 */
export function isValidStyle(style: string): boolean {
  return STYLE_LOOKUP_MAP.has(style)
}
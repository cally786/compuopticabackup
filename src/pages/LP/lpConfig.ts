export interface ColorOption {
  id: string
  name: string
  hex: string
  available: boolean
}

export interface ProductLPOverrides {
  videos?: Array<{ src: string; poster?: string; title?: string }>
  bullets?: string[]
  badge?: string
  headline?: string
  subheadline?: string
  additionalColors?: ColorOption[]  // Colors to add beyond the real product color
  discountPercent?: number  // Only used for normal offers when no sale_price_cents
  rating?: number
  reviewCount?: number
  useCommercialName?: boolean  // If true, use commercial_name instead of display_name
  useRealStock?: boolean  // If true, use actual stock_quantity from DB
}

// Base additional colors for conversion (escasez artificial)
const baseAdditionalColors: ColorOption[] = [
  { id: "carey-miel", name: "Carey Miel", hex: "#7A5230", available: false },
  { id: "gris-humo", name: "Gris Humo", hex: "#6B7280", available: false },
  { id: "azul-marino", name: "Azul Marino", hex: "#1e3a8a", available: false },
  { id: "vino", name: "Vino", hex: "#7f1d1d", available: false },
  { id: "negro-mate", name: "Negro Mate", hex: "#111827", available: false },
  { id: "dorado", name: "Dorado", hex: "#D4AF37", available: false },
]

// Add per-slug overrides here. Each product gets conversion elements
export const LP_OVERRIDES: Record<string, ProductLPOverrides> = {
  '15-43': {
    additionalColors: baseAdditionalColors.filter(c => c.id !== "transparente"),
    bullets: [
      'Diseño ultra-ligero para máxima comodidad',
      'Lentes anti-reflejo de alta calidad',
      'Protección UV 400 garantizada',
      'Acabados premium resistentes al desgaste'
    ],
    rating: 4.9,
    reviewCount: 189,
    subheadline: "Elegancia transparente que combina con todo. Perfecto para un look sofisticado y natural.",
    useCommercialName: true,  // Usar commercial_name
    useRealStock: true  // Usar stock_quantity real
  },
  '15-46': {
    additionalColors: baseAdditionalColors.filter(c => c.id !== "gris-humo"),
    bullets: [
      'Degradado gris exclusivo y moderno',
      'Patillas ergonómicas para ajuste perfecto',
      'Resistente a rayones y manchas',
      'Diseño unisex versátil'
    ],
    discountPercent: 18,
    rating: 4.7,
    reviewCount: 156,
    subheadline: "Degradado gris sofisticado que aporta personalidad y estilo a cualquier ocasión.",
    useCommercialName: true,
    useRealStock: true
  },
  '15-47': {
    additionalColors: baseAdditionalColors.filter(c => c.id !== "negro-mate"),
    bullets: [
      'Negro clásico que nunca pasa de moda',
      'Marco resistente de acetato premium',
      'Ideal para uso profesional y casual',
      'Protección completa contra rayos UV'
    ],
    discountPercent: 22,
    rating: 4.8,
    reviewCount: 203,
    subheadline: "Negro elegante y atemporal. La elección perfecta para quienes buscan sofisticación sin límites.",
    useCommercialName: true,
    useRealStock: true
  },
  '23-11': {
    additionalColors: baseAdditionalColors.filter(c => c.id !== "azul-marino"),
    bullets: [
      'Diseño ligero (20–25 g) que reduce la fatiga',
      'Patillas flexibles con ajuste seguro',
      'Compatible con lentes graduados y filtro azul',
      'Estructura sólida y acabados premium'
    ],
    discountPercent: 21,
    rating: 4.8,
    reviewCount: 124,
    subheadline: "Ligero y resistente, con ajuste natural desde el primer uso. Ideal para jornadas largas sin molestias.",
    useCommercialName: true,
    useRealStock: true
  },
  '23-12': {
    additionalColors: baseAdditionalColors.filter(c => c.id !== "dorado"),
    bullets: [
      'Oro rosa exclusivo de edición limitada',
      'Acabado mate que no refleja luz',
      'Diseño juvenil y contemporáneo',
      'Materiales hipoalergénicos certificados'
    ],
    discountPercent: 25,
    rating: 4.9,
    reviewCount: 167,
    subheadline: "Oro rosa único que destaca tu personalidad. Perfecto para quienes se atreven a brillar con estilo.",
    useCommercialName: true,
    useRealStock: true
  }
}


/**
 * Design tokens — "Dulce Material v2"
 * Fuente única de la estética de la app. Extraído del handoff de Claude Design
 * (`VALU bakery - Dulce v2.dc.html`). Lo consumen el cliente (Expo) y, si hace
 * falta, la web. Las sombras se documentan aparte (ver docs/design-system.md)
 * porque su forma difiere entre web (CSS string) y RN (objeto).
 *
 * Regla de marca: la "tinta" de las sombras NO es negro, es berry oscuro
 * (rgba(124,29,78,…)) → da el look cálido premium.
 */

/** Colores por rol semántico. */
export const COLOR = {
  // — superficies —
  appBg: '#FBF7F9', // fondo de pantalla (rosa-blanco cálido)
  card: '#FFFFFF',
  cardBorder: '#F4ECF0',
  cardBorderWarm: '#F6E7F0',
  divider: '#F5EEF2',

  // — tinta / texto —
  ink: '#2A1F27', // texto principal
  inkSoft: '#6E6470', // secundario
  muted: '#9B8E96',
  mutedSoft: '#A99CA4',
  navInactive: '#B7AABF',

  // — rosa de marca —
  primary: '#E2479A', // rosa fuerte (acento principal)
  primaryDeep: '#C42E7E',
  primaryLight: '#F277BA',
  pink400: '#F88AC4',
  pink300: '#F58FB0',
  pinkAccent: '#E85DA6', // dots, badge "SUB"
  pinkTint: '#FCE6F1',
  pinkTintSoft: '#FFF4FA',

  // — semánticos —
  success: '#16A06A', // margen, ganancia, "costo en vivo"
  successLight: '#7BE0A8',
  successBg: '#E2F5EC',
  danger: '#E5484D', // suba de costo / alerta
  dangerBg: '#FFEAEB',
  blue: '#5A8AE6', // acento secundario / materiales-packaging
  blueSoft: '#8FB8E6',
  blueBg: '#E7F0FF',
  amber: '#F2C14E', // huevos / pedidos
  amberDeep: '#D98A1F',
  amberBg: '#FFF1DC',
  brown: '#E0B080', // harina

  // — marca —
  logo: '#F5402C', // círculo del logo (la "V" va en pinkTint)
} as const;

/** Gradientes (orden = stops; el ángulo va anotado). */
export const GRADIENT = {
  appBar: ['#F88AC4', '#EC5BA0', '#E2479A'], // 140deg — AppBar, header
  button: ['#F88AC4', '#E2479A'], // 145deg — botón primario, FAB
  berry: ['#C23A86', '#9A2766', '#6E1A48'], // 155deg — hero "precio sugerido"
  subRecipe: ['#FFF4FA', '#FFEAF5'], // 180deg — card de sub-receta
} as const;

/** Paleta de la barra de composición de costo (un color por componente). */
export const COST_PALETTE = ['#F2C14E', '#F58FB0', '#E0B080', '#8FB8E6', '#E85DA6'] as const;

/** Familias tipográficas. */
export const FONT = {
  body: 'Plus Jakarta Sans', // UI / texto (400–800)
  display: 'Hanken Grotesk', // montos, títulos, números (500–800, tracking negativo)
  logo: 'Fredoka', // solo el logo (600–700)
} as const;

/** Radios de esquina. */
export const RADIUS = {
  sm: 8,
  md: 13,
  lg: 16,
  xl: 18,
  hero: 22, // card hero (costo en vivo)
  sheet: 28, // bottom sheet
  appBarBottom: 30,
  pill: 999, // chips, badges, FAB
} as const;

/** Espaciado base (px). */
export const SPACING = {
  screenX: 16, // padding horizontal de pantalla
  cardP: 18, // padding de card hero
  cardPSm: 14,
  gap: 11, // separación entre cards de lista
  bottomNavH: 72,
} as const;

/**
 * Recetas de sombra (tinta berry cálida, no negro). Valores parametrizados
 * para mapear a cada plataforma. Ver docs/design-system.md para el detalle
 * web (CSS) ↔ RN (objeto + elevation).
 */
export const SHADOW = {
  card: { ink: 'rgba(124,29,78,0.22)', y: 12, blur: 26, spread: -20 },
  cardHero: { ink: 'rgba(124,29,78,0.30)', y: 20, blur: 40, spread: -22 },
  appBar: { ink: 'rgba(226,71,154,0.6)', y: 14, blur: 28, spread: -16 },
  fab: { ink: 'rgba(226,71,154,0.65)', y: 14, blur: 26, spread: -10 },
  berry: { ink: 'rgba(154,39,102,0.6)', y: 18, blur: 38, spread: -20 },
} as const;

export type ColorToken = keyof typeof COLOR;

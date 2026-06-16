/**
 * Theme "Dulce v2" — punto único de entrada para los componentes del UI kit.
 * Re-exporta los tokens de @valubakery/shared (fuente de verdad) + los helpers
 * que los traducen a React Native (sombras, gradientes, tipografía).
 *
 * Uso:  import { COLOR, RADIUS, shadow, GRADIENT_BG, TEXT } from '@/theme';
 */

// — Tokens crudos (fuente de verdad, compartida con la web) —
export {
  COLOR,
  GRADIENT,
  COST_PALETTE,
  FONT,
  RADIUS,
  SPACING,
  SHADOW,
  type ColorToken,
} from '@valubakery/shared/design/tokens';

// — Helpers de plataforma (tokens → React Native) —
export { BOX_SHADOW, shadow } from './shadows';
export { gradientProps, angleToStartEnd, APPBAR_LIGHT, type GradientName } from './gradients';
export { FONT_FAMILY, TEXT, tabularNums, type TextVariant } from './typography';

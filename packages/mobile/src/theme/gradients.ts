/**
 * Gradientes "Dulce v2" para expo-linear-gradient.
 *
 * Nota: RN 0.85 trae `experimental_backgroundImage`, pero react-native-web 0.21
 * todavía NO lo traduce a `background-image` (verificado: no renderiza en web).
 * Por eso usamos expo-linear-gradient, que funciona en web + iOS + Android.
 *
 * El diseño define los gradientes por ÁNGULO CSS; expo-linear-gradient usa
 * puntos start/end en el cuadrado [0,1], así que convertimos.
 */
import { GRADIENT } from '@valubakery/shared/design/tokens';

export type GradientName = keyof typeof GRADIENT;

/** Ángulo (deg) de cada gradiente, según docs/design-system.md. */
const ANGLE: Record<GradientName, number> = {
  appBar: 140,
  button: 145,
  berry: 155,
  subRecipe: 180,
};

type Point = { x: number; y: number };

/**
 * Convierte un ángulo CSS (0deg = hacia arriba, sentido horario) a los puntos
 * start/end que espera expo-linear-gradient (origen arriba-izquierda).
 */
export function angleToStartEnd(deg: number): { start: Point; end: Point } {
  const rad = (deg * Math.PI) / 180;
  const dx = Math.sin(rad);
  const dy = -Math.cos(rad);
  return {
    start: { x: 0.5 - dx / 2, y: 0.5 - dy / 2 },
    end: { x: 0.5 + dx / 2, y: 0.5 + dy / 2 },
  };
}

/** Props (`colors` + `start`/`end`) listas para <LinearGradient> / <Gradient>. */
export function gradientProps(name: GradientName) {
  return { colors: GRADIENT[name], ...angleToStartEnd(ANGLE[name]) };
}

/**
 * Luz blanca que va ENCIMA del gradiente del AppBar. Aproxima la "luz radial"
 * del diseño con un linear blanco→transparente desde la esquina sup-izquierda
 * (un radial exacto requeriría react-native-svg).
 */
export const APPBAR_LIGHT = {
  colors: ['rgba(255,255,255,0.5)', 'rgba(255,255,255,0)'] as const,
  start: { x: 0.1, y: -0.05 },
  end: { x: 0.7, y: 0.8 },
  locations: [0, 0.7] as const,
};

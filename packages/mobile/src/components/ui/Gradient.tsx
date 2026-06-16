/**
 * Wrapper de expo-linear-gradient con los gradientes "Dulce v2" por nombre.
 *
 *   <Gradient name="button" style={styles.fab}>…</Gradient>
 */
import { LinearGradient, type LinearGradientProps } from 'expo-linear-gradient';

import { gradientProps, type GradientName } from '@/theme';

export type GradientProps = Omit<LinearGradientProps, 'colors' | 'start' | 'end'> & {
  name: GradientName;
};

export function Gradient({ name, ...rest }: GradientProps) {
  return <LinearGradient {...gradientProps(name)} {...rest} />;
}

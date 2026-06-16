/**
 * <Text> tipado del UI kit "Dulce v2". Aplica un preset de la escala tipográfica
 * (ver theme/typography.ts) + color de marca (default `ink`).
 *
 *   <Text variant="heroAmount" color={COLOR.primary}>$ 12.480</Text>
 */
import { Text as RNText, type TextProps } from 'react-native';

import { COLOR, TEXT, type TextVariant } from '@/theme';

export type DulceTextProps = TextProps & {
  variant?: TextVariant;
  color?: string;
};

export function Text({ variant = 'body', color = COLOR.ink, style, ...rest }: DulceTextProps) {
  return <RNText style={[TEXT[variant], { color }, style]} {...rest} />;
}

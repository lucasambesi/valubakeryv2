/**
 * Card "Dulce v2" — contenedor blanco base (radio 16, borde cálido, sombra
 * `card`). El contenedor implícito de casi todo el kit.
 */
import { View, type ViewProps } from 'react-native';

import { COLOR, RADIUS, SPACING, shadow } from '@/theme';

export type CardProps = ViewProps & {
  padded?: boolean;
  radius?: number;
  elevated?: boolean;
};

export function Card({
  style,
  padded = true,
  radius = RADIUS.lg,
  elevated = true,
  ...rest
}: CardProps) {
  return (
    <View
      style={[
        {
          backgroundColor: COLOR.card,
          borderRadius: radius,
          borderWidth: 1,
          borderColor: COLOR.cardBorder,
          padding: padded ? SPACING.cardP : 0,
        },
        elevated && shadow('card'),
        style,
      ]}
      {...rest}
    />
  );
}

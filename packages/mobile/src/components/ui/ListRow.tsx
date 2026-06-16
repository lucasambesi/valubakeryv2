/**
 * ListRow "Dulce v2": fila de lista (insumo, ingrediente) — dot de color
 * cuadrado, nombre + meta `muted`, monto display a la derecha. Filas separadas
 * por hairline. Pensada para vivir dentro de una <Card>.
 */
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { COLOR, RADIUS } from '@/theme';
import { Money } from './Money';
import { Text } from './Text';

type FeatherName = React.ComponentProps<typeof Feather>['name'];

export type ListRowProps = {
  name: string;
  meta?: string;
  amount?: number;
  decimals?: number;
  dotColor?: string;
  onPress?: () => void;
  /** Contenido a la derecha (reemplaza el monto). */
  right?: React.ReactNode;
  trailingChevron?: boolean;
  /** Hairline inferior (para separar filas). */
  divider?: boolean;
};

export function ListRow({
  name,
  meta,
  amount,
  decimals = 0,
  dotColor,
  onPress,
  right,
  trailingChevron,
  divider,
}: ListRowProps) {
  const content = (
    <View style={[styles.row, divider && styles.divider]}>
      {dotColor ? <View style={[styles.dot, { backgroundColor: dotColor }]} /> : null}
      <View style={styles.texts}>
        <Text variant="bodyBold" color={COLOR.ink} numberOfLines={1}>
          {name}
        </Text>
        {meta ? (
          <Text variant="micro" color={COLOR.muted} numberOfLines={1} style={styles.meta}>
            {meta}
          </Text>
        ) : null}
      </View>
      <View style={styles.right}>
        {right ?? (amount != null ? <Money amount={amount} decimals={decimals} variant="cardAmountSm" /> : null)}
        {trailingChevron ? <Feather name="chevron-right" size={18} color={COLOR.navInactive} /> : null}
      </View>
    </View>
  );

  if (!onPress) return content;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => pressed && styles.pressed} accessibilityRole="button">
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, gap: 12 },
  divider: { borderBottomWidth: 1, borderBottomColor: COLOR.divider },
  dot: { width: 11, height: 11, borderRadius: 3 },
  texts: { flex: 1, gap: 2 },
  meta: { marginTop: 1 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pressed: { opacity: 0.6 },
});

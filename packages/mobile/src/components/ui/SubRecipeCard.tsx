/**
 * SubRecipeCard "Dulce v2": gradiente rosa claro 180° + borde rosa, ícono en
 * cuadrado gradiente, badge "SUB", nombre + "N anidados", monto, chevron.
 */
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { COLOR, RADIUS } from '@/theme';
import { Badge } from './Badge';
import { Gradient } from './Gradient';
import { Money } from './Money';
import { Text } from './Text';

type FeatherName = React.ComponentProps<typeof Feather>['name'];

export type SubRecipeCardProps = {
  name: string;
  nestedCount: number;
  amount: number;
  decimals?: number;
  icon?: FeatherName;
  onPress?: () => void;
};

export function SubRecipeCard({
  name,
  nestedCount,
  amount,
  decimals = 0,
  icon = 'layers',
  onPress,
}: SubRecipeCardProps) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => pressed && styles.pressed}>
      <Gradient name="subRecipe" style={styles.card}>
        <Gradient name="button" style={styles.iconBox}>
          <Feather name={icon} size={18} color="#fff" />
        </Gradient>

        <View style={styles.texts}>
          <View style={styles.titleRow}>
            <Text variant="bodyBold" color={COLOR.ink} numberOfLines={1}>
              {name}
            </Text>
            <Badge label="SUB" tone="sub" uppercase />
          </View>
          <Text variant="micro" color={COLOR.inkSoft}>
            {nestedCount} {nestedCount === 1 ? 'anidado' : 'anidados'}
          </Text>
        </View>

        <View style={styles.right}>
          <Money amount={amount} decimals={decimals} variant="cardAmountSm" />
          <Feather name="chevron-right" size={18} color={COLOR.pinkAccent} />
        </View>
      </Gradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLOR.cardBorderWarm,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pressed: { opacity: 0.85 },
});

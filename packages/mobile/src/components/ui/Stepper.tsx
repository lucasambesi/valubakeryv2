/**
 * Stepper "Dulce v2": −/+ con cantidad. Colapsa a un solo botón "+" cuando el
 * valor es 0 (patrón "agregar a X" del BottomSheet).
 */
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { COLOR, RADIUS } from '@/theme';
import { Gradient } from './Gradient';
import { Text } from './Text';

export type StepperProps = {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  step?: number;
  collapsedAtZero?: boolean;
};

export function Stepper({
  value,
  onChange,
  min = 0,
  max = Infinity,
  step = 1,
  collapsedAtZero = true,
}: StepperProps) {
  const dec = () => onChange(Math.max(min, value - step));
  const inc = () => onChange(Math.min(max, value + step));

  if (collapsedAtZero && value <= 0) {
    return (
      <Pressable onPress={inc} accessibilityRole="button" accessibilityLabel="Agregar" style={({ pressed }) => pressed && styles.pressed}>
        <Gradient name="button" style={styles.addBtn}>
          <Feather name="plus" size={18} color="#fff" />
        </Gradient>
      </Pressable>
    );
  }

  const atMin = value <= min;
  const atMax = value >= max;

  return (
    <View style={styles.row}>
      <Pressable onPress={dec} disabled={atMin} accessibilityRole="button" accessibilityLabel="Quitar uno" style={({ pressed }) => [styles.btn, atMin && styles.btnDisabled, pressed && styles.pressed]}>
        <Feather name="minus" size={16} color={atMin ? COLOR.navInactive : COLOR.primary} />
      </Pressable>
      <Text variant="cardAmountSm" color={COLOR.ink} style={styles.count}>
        {value}
      </Text>
      <Pressable onPress={inc} disabled={atMax} accessibilityRole="button" accessibilityLabel="Agregar uno" style={({ pressed }) => [styles.btn, atMax && styles.btnDisabled, pressed && styles.pressed]}>
        <Feather name="plus" size={16} color={atMax ? COLOR.navInactive : COLOR.primary} />
      </Pressable>
    </View>
  );
}

const SIZE = 32;
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  btn: {
    width: SIZE,
    height: SIZE,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: COLOR.pinkTint,
    backgroundColor: COLOR.pinkTintSoft,
  },
  btnDisabled: { borderColor: COLOR.divider, backgroundColor: 'transparent' },
  count: { minWidth: 26, textAlign: 'center' },
  addBtn: {
    width: SIZE,
    height: SIZE,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.6 },
});

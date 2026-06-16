/**
 * FAB "Dulce v2": gradiente rosa 145°, ícono `+`, sombra rosa + "inset highlight"
 * (borde superior translúcido que simula la luz). Cuadrado-redondeado (19) o
 * círculo.
 */
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { RADIUS, shadow } from '@/theme';
import { Gradient } from './Gradient';

type FeatherName = React.ComponentProps<typeof Feather>['name'];

export type FABProps = {
  onPress?: () => void;
  icon?: FeatherName;
  size?: number;
  shape?: 'rounded' | 'circle';
  accessibilityLabel?: string;
};

export function FAB({
  onPress,
  icon = 'plus',
  size = 56,
  shape = 'rounded',
  accessibilityLabel = 'Agregar',
}: FABProps) {
  const radius = shape === 'circle' ? size / 2 : RADIUS.xl + 1; // 19

  return (
    <View style={[{ borderRadius: radius }, shadow('fab')]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <Gradient name="button" style={[styles.fab, { width: size, height: size, borderRadius: radius }]}>
          <Feather name={icon} size={Math.round(size * 0.46)} color="#fff" />
        </Gradient>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fab: {
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.4)',
    overflow: 'hidden',
  },
  pressed: { opacity: 0.9, transform: [{ scale: 0.97 }] },
});

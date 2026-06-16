/**
 * PrimaryButton "Dulce v2": gradiente rosa 145° + texto Hanken 800 + sombra rosa.
 * Variante `dashed` para "Agregar componente" (borde punteado, sin relleno).
 */
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { COLOR, RADIUS, shadow } from '@/theme';
import { Gradient } from './Gradient';
import { Text } from './Text';

type FeatherName = React.ComponentProps<typeof Feather>['name'];

export type PrimaryButtonProps = {
  label: string;
  onPress?: () => void;
  icon?: FeatherName;
  variant?: 'solid' | 'dashed';
  fullWidth?: boolean;
  style?: ViewStyle;
};

export function PrimaryButton({
  label,
  onPress,
  icon,
  variant = 'solid',
  fullWidth = true,
  style,
}: PrimaryButtonProps) {
  const width = fullWidth ? ('100%' as const) : undefined;

  if (variant === 'dashed') {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => [styles.dashed, { width }, pressed && styles.pressed, style]}
      >
        {icon ? <Feather name={icon} size={17} color={COLOR.primary} style={styles.icon} /> : null}
        <Text variant="button" color={COLOR.primary}>
          {label}
        </Text>
      </Pressable>
    );
  }

  return (
    <View style={[{ width, borderRadius: RADIUS.md }, shadow('fab'), style]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <Gradient name="button" style={styles.solid}>
          {icon ? <Feather name={icon} size={17} color="#fff" style={styles.icon} /> : null}
          <Text variant="button" color="#fff">
            {label}
          </Text>
        </Gradient>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  solid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: RADIUS.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.35)',
    overflow: 'hidden',
  },
  dashed: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLOR.primaryLight,
    backgroundColor: COLOR.pinkTintSoft,
  },
  icon: { marginRight: 8 },
  pressed: { opacity: 0.9 },
});

/**
 * AppBar "Dulce v2": gradiente rosa 140° + luz blanca encima, status bar
 * (safe-area), overline (uppercase) + título display. Esquinas inferiores 30,
 * sombra rosa. Variante con back / acción derecha.
 *
 * La CostCard "flota" −30 sobre el AppBar (firma del diseño): pasá
 * `floatingHeader` para que reserve el espacio inferior necesario.
 */
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { APPBAR_LIGHT, RADIUS, SPACING, shadow } from '@/theme';
import { Gradient } from './Gradient';
import { Text } from './Text';

export type AppBarProps = {
  title: string;
  overline?: string;
  onBack?: () => void;
  /** Acción a la derecha (ej: botón editar). */
  right?: ReactNode;
  /** Reserva espacio inferior para una CostCard que flota −30. */
  floatingHeader?: boolean;
};

const WHITE = '#FFFFFF';
const WHITE_SOFT = 'rgba(255,255,255,0.88)';

export function AppBar({ title, overline, onBack, right, floatingHeader }: AppBarProps) {
  const insets = useSafeAreaInsets();
  const hasActions = Boolean(onBack || right);

  return (
    <View style={[styles.shadowWrap, shadow('appBar')]}>
      <Gradient
        name="appBar"
        style={[styles.bar, { paddingTop: insets.top + 10, paddingBottom: floatingHeader ? 48 : 20 }]}
      >
        {/* Luz blanca (aprox. radial) encima del gradiente. */}
        <LinearGradient {...APPBAR_LIGHT} style={styles.light} />

        {hasActions ? (
          <View style={styles.actions}>
            {onBack ? (
              <Pressable
                onPress={onBack}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Volver"
                style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
              >
                <Feather name="chevron-left" size={26} color={WHITE} />
              </Pressable>
            ) : (
              <View style={styles.iconBtn} />
            )}
            <View style={styles.rightSlot}>{right}</View>
          </View>
        ) : null}

        <View style={styles.titleBlock}>
          {overline ? (
            <Text variant="overline" color={WHITE_SOFT}>
              {overline}
            </Text>
          ) : null}
          <Text variant="appBarTitle" color={WHITE}>
            {title}
          </Text>
        </View>
      </Gradient>
    </View>
  );
}

const styles = StyleSheet.create({
  shadowWrap: {
    borderBottomLeftRadius: RADIUS.appBarBottom,
    borderBottomRightRadius: RADIUS.appBarBottom,
  },
  bar: {
    paddingHorizontal: SPACING.screenX,
    borderBottomLeftRadius: RADIUS.appBarBottom,
    borderBottomRightRadius: RADIUS.appBarBottom,
    overflow: 'hidden',
  },
  light: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'none' },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  iconBtn: {
    width: 44,
    height: 44,
    marginLeft: -10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightSlot: { minWidth: 44, minHeight: 44, alignItems: 'flex-end', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  titleBlock: { gap: 4 },
});

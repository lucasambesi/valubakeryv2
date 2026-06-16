/**
 * BottomSheet "Dulce v2": scrim + handle + tabs segmentados opcionales + área de
 * contenido scrolleable + footer (CTA). Slide-up + fade vía reanimated, con
 * manejo de montaje/desmontaje para animar también el cierre.
 *
 * El contador del CTA lo arma quien la usa (pasándolo en `footer`); los rows con
 * Stepper van como `children`.
 */
import { type ReactNode, useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';

import { COLOR, RADIUS, SPACING } from '@/theme';
import { SegmentedControl, type SegmentItem } from './SegmentedControl';
import { Text } from './Text';

export type BottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  tabs?: { items: SegmentItem[]; value: string; onChange: (key: string) => void };
  children?: ReactNode;
  footer?: ReactNode;
};

export function BottomSheet({ visible, onClose, title, tabs, children, footer }: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      progress.value = withTiming(1, { duration: 220 });
    } else {
      progress.value = withTiming(0, { duration: 180 }, (finished) => {
        if (finished) runOnJS(setMounted)(false);
      });
    }
  }, [visible, progress]);

  const scrimStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const panelStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 80 }],
  }));

  if (!mounted) return null;

  return (
    <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Animated.View style={[styles.scrim, scrimStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Cerrar" />
        <Animated.View style={[styles.panel, panelStyle, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.handle} />

          {title ? (
            <View style={styles.titleRow}>
              <Text variant="appBarTitle" color={COLOR.ink} style={styles.title}>
                {title}
              </Text>
              <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Cerrar" style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
                <Feather name="x" size={20} color={COLOR.inkSoft} />
              </Pressable>
            </View>
          ) : null}

          {tabs ? (
            <View style={styles.tabs}>
              <SegmentedControl items={tabs.items} value={tabs.value} onChange={tabs.onChange} />
            </View>
          ) : null}

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>

          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(42,31,39,0.45)', justifyContent: 'flex-end' },
  panel: {
    backgroundColor: COLOR.appBg,
    borderTopLeftRadius: RADIUS.sheet,
    borderTopRightRadius: RADIUS.sheet,
    paddingHorizontal: SPACING.screenX,
    paddingTop: 10,
    maxHeight: '88%',
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLOR.cardBorder,
    marginBottom: 14,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { flex: 1 },
  close: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  tabs: { marginTop: 14 },
  content: { marginTop: 14 },
  footer: { paddingTop: 12 },
  pressed: { opacity: 0.6 },
});

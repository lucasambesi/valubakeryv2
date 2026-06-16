/**
 * SegmentedControl "Dulce v2": tabs segmentados (ej: Ingrediente / Sub-receta).
 * Contenedor tint, el segmento activo es una pastilla blanca elevada.
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { COLOR, RADIUS, shadow } from '@/theme';
import { Text } from './Text';

export type SegmentItem = { key: string; label: string };

export type SegmentedControlProps = {
  items: SegmentItem[];
  value: string;
  onChange: (key: string) => void;
};

export function SegmentedControl({ items, value, onChange }: SegmentedControlProps) {
  return (
    <View style={styles.track}>
      {items.map((item) => {
        const active = item.key === value;
        return (
          <Pressable
            key={item.key}
            onPress={() => onChange(item.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[styles.segment, active && styles.segmentActive, active && shadow('card')]}
          >
            <Text variant="section" color={active ? COLOR.primary : COLOR.inkSoft}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: COLOR.pinkTintSoft,
    borderRadius: RADIUS.pill,
    padding: 3,
    gap: 3,
  },
  segment: {
    flex: 1,
    height: 38,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: { backgroundColor: COLOR.card },
});

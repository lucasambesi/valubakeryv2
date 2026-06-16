/**
 * CategoryChips "Dulce v2": fila scrolleable de pills; el activo lleva gradiente
 * rosa, los inactivos son blancos con borde.
 */
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { COLOR, RADIUS, SPACING } from '@/theme';
import { Gradient } from './Gradient';
import { Text } from './Text';

export type ChipItem = { key: string; label: string };

export type CategoryChipsProps = {
  items: ChipItem[];
  value: string;
  onChange: (key: string) => void;
};

export function CategoryChips({ items, value, onChange }: CategoryChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
    >
      {items.map((item) => {
        const active = item.key === value;
        const label = (
          <Text variant="section" color={active ? '#fff' : COLOR.inkSoft}>
            {item.label}
          </Text>
        );
        return (
          <Pressable
            key={item.key}
            onPress={() => onChange(item.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={({ pressed }) => pressed && styles.pressed}
          >
            {active ? (
              <Gradient name="button" style={styles.chip}>
                {label}
              </Gradient>
            ) : (
              <View style={[styles.chip, styles.inactive]}>{label}</View>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 8, paddingVertical: 2, paddingRight: SPACING.screenX },
  chip: {
    height: 36,
    paddingHorizontal: 16,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inactive: {
    backgroundColor: COLOR.card,
    borderWidth: 1,
    borderColor: COLOR.cardBorder,
  },
  pressed: { opacity: 0.7 },
});

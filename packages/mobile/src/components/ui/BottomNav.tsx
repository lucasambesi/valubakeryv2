/**
 * BottomNav "Dulce v2": barra de 72px con ítems (activo `primary`, inactivo
 * `navInactive`) y FAB central elevado −26. Los ítems se reparten mitad a la
 * izquierda y mitad a la derecha del FAB.
 *
 * Se usa como `tabBar` custom de expo-router <Tabs> (ver app/(tabs)/_layout).
 */
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLOR, SPACING } from '@/theme';
import { FAB } from './FAB';
import { Text } from './Text';

type FeatherName = React.ComponentProps<typeof Feather>['name'];

export type BottomNavItem = { key: string; label: string; icon: FeatherName };

export type BottomNavProps = {
  items: BottomNavItem[];
  activeKey: string;
  onSelect: (key: string) => void;
  onFabPress?: () => void;
  fabIcon?: FeatherName;
};

export function BottomNav({ items, activeKey, onSelect, onFabPress, fabIcon = 'plus' }: BottomNavProps) {
  const insets = useSafeAreaInsets();
  const mid = Math.ceil(items.length / 2);
  const left = items.slice(0, mid);
  const right = items.slice(mid);

  const renderItem = (item: BottomNavItem) => {
    const active = item.key === activeKey;
    const color = active ? COLOR.primary : COLOR.navInactive;
    return (
      <Pressable
        key={item.key}
        onPress={() => onSelect(item.key)}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        accessibilityLabel={item.label}
        style={styles.item}
      >
        <Feather name={item.icon} size={22} color={color} />
        <Text variant="micro" color={color} style={styles.label}>
          {item.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={[styles.wrap, { paddingBottom: insets.bottom }]}>
      <View style={styles.bar}>
        {left.map(renderItem)}
        <View style={styles.fabSlot}>
          <FAB onPress={onFabPress} icon={fabIcon} size={54} />
        </View>
        {right.map(renderItem)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: COLOR.card,
    borderTopWidth: 1,
    borderTopColor: COLOR.divider,
    boxShadow: '0px -6px 22px -14px rgba(124,29,78,0.22)',
  },
  bar: {
    height: SPACING.bottomNavH,
    flexDirection: 'row',
    alignItems: 'center',
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, height: '100%' },
  label: { fontWeight: '700' },
  fabSlot: {
    width: 72,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -26,
  },
});

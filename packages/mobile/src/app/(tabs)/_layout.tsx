/**
 * Shell de tabs "Dulce v2". expo-router <Tabs> con tabBar custom = <BottomNav>.
 * Tabs visibles: Inicio · Insumos · [FAB] · Recetas · Más. Productos y Pedidos
 * existen como rutas (href:null) reachable desde otras pantallas, pero no son
 * tabs (sigue el diseño de la barra de 5 ítems).
 */
import { Tabs } from 'expo-router';

import { BottomNav, type BottomNavItem } from '@/components/ui';

const NAV: BottomNavItem[] = [
  { key: 'index', label: 'Inicio', icon: 'home' },
  { key: 'insumos', label: 'Insumos', icon: 'package' },
  { key: 'recetas', label: 'Recetas', icon: 'book-open' },
  { key: 'mas', label: 'Más', icon: 'grid' },
];

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => {
        const activeKey = props.state.routes[props.state.index]?.name ?? 'index';
        return (
          <BottomNav
            items={NAV}
            activeKey={activeKey}
            onSelect={(key) => props.navigation.navigate(key as never)}
            onFabPress={() => {
              // TODO (track dominio): abrir BottomSheet "agregar receta/insumo".
            }}
          />
        );
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="insumos" />
      <Tabs.Screen name="recetas" />
      <Tabs.Screen name="mas" />
      <Tabs.Screen name="productos" options={{ href: null }} />
      <Tabs.Screen name="pedidos" options={{ href: null }} />
    </Tabs>
  );
}

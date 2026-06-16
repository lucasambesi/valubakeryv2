import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { COLOR } from '@/theme';

/**
 * Root del shell "Dulce v2". Por ahora un Stack sin header (cada pantalla trae
 * su propio AppBar). El BottomNav con tabs custom se monta en la task de shell.
 */
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: COLOR.appBg },
        }}
      />
    </SafeAreaProvider>
  );
}

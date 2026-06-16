/**
 * Más — ajustes del negocio (placeholder del shell). Por ahora aloja el cierre
 * de sesión; las opciones de dominio las suma el track correspondiente.
 */
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppBar, Card, PrimaryButton, Text } from '@/components/ui';
import { useSession } from '@/lib/session';
import { COLOR, SPACING } from '@/theme';

export default function Mas() {
  const { user, signOut } = useSession();

  return (
    <View style={styles.root}>
      <View style={styles.phone}>
        <AppBar overline="Menú" title="Más" />
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Card style={styles.card}>
            <Text variant="overline" color={COLOR.muted}>
              Sesión
            </Text>
            <Text variant="section" color={COLOR.ink}>
              {user?.username ?? 'repostera'}
            </Text>
            <Text variant="body" color={COLOR.inkSoft}>
              {user?.role === 'owner' ? 'Dueña del negocio' : 'Empleada'}
            </Text>
          </Card>

          <PrimaryButton
            label="Cerrar sesión"
            icon="log-out"
            variant="dashed"
            onPress={signOut}
          />
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLOR.appBg, alignItems: 'center' },
  phone: { flex: 1, width: '100%', maxWidth: 460 },
  content: {
    paddingHorizontal: SPACING.screenX,
    paddingVertical: SPACING.gap,
    gap: SPACING.gap,
  },
  card: { gap: 4 },
});

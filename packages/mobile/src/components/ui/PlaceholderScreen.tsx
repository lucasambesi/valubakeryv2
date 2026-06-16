/**
 * PlaceholderScreen — estado "en construcción" para las rutas del shell que el
 * track de dominio todavía no implementó. AppBar + ícono tint + mensaje.
 */
import { Feather } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { COLOR, RADIUS } from '@/theme';
import { AppBar } from './AppBar';
import { Text } from './Text';

type FeatherName = React.ComponentProps<typeof Feather>['name'];

export type PlaceholderScreenProps = {
  title: string;
  overline?: string;
  icon?: FeatherName;
  message?: string;
};

export function PlaceholderScreen({
  title,
  overline,
  icon = 'clock',
  message = 'Pantalla en construcción',
}: PlaceholderScreenProps) {
  return (
    <View style={styles.root}>
      <View style={styles.phone}>
        <AppBar title={title} overline={overline} />
        <View style={styles.center}>
          <View style={styles.iconWrap}>
            <Feather name={icon} size={28} color={COLOR.primary} />
          </View>
          <Text variant="section" color={COLOR.inkSoft}>
            {message}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLOR.appBg, alignItems: 'center' },
  phone: { flex: 1, width: '100%', maxWidth: 460 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: RADIUS.pill,
    backgroundColor: COLOR.pinkTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

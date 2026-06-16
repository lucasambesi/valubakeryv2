/**
 * Pill / badge "Dulce v2": margen verde, suba roja (↑%), "SUB", categoría,
 * packaging azul, etc. Radio pill, texto chico bold, ícono opcional (Feather).
 */
import { Feather } from '@expo/vector-icons';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { COLOR, RADIUS } from '@/theme';
import { Text } from './Text';

export type BadgeTone = 'success' | 'danger' | 'sub' | 'category' | 'neutral' | 'blue' | 'amber';

type FeatherName = React.ComponentProps<typeof Feather>['name'];

const TONES: Record<BadgeTone, { bg: string; fg: string }> = {
  success: { bg: COLOR.successBg, fg: COLOR.success },
  danger: { bg: COLOR.dangerBg, fg: COLOR.danger },
  sub: { bg: COLOR.pinkTint, fg: COLOR.pinkAccent },
  category: { bg: COLOR.pinkTintSoft, fg: COLOR.inkSoft },
  neutral: { bg: COLOR.divider, fg: COLOR.muted },
  blue: { bg: COLOR.blueBg, fg: COLOR.blue },
  amber: { bg: COLOR.amberBg, fg: COLOR.amberDeep },
};

export type BadgeProps = {
  label: string;
  tone?: BadgeTone;
  icon?: FeatherName;
  uppercase?: boolean;
  style?: ViewStyle;
};

export function Badge({ label, tone = 'neutral', icon, uppercase, style }: BadgeProps) {
  const { bg, fg } = TONES[tone];
  return (
    <View style={[styles.pill, { backgroundColor: bg }, style]}>
      {icon ? <Feather name={icon} size={11} color={fg} style={styles.icon} /> : null}
      <Text
        variant="micro"
        color={fg}
        style={[styles.label, uppercase && styles.uppercase]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  icon: { marginRight: 3, marginLeft: -1 },
  label: { fontWeight: '800', fontSize: 11 },
  uppercase: { textTransform: 'uppercase', letterSpacing: 1 },
});

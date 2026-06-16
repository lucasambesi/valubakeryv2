/**
 * CostCard (hero) ⭐ — la firma del Recetario: card blanca que "flota" −32 sobre
 * el AppBar, con "costo en vivo" (dot verde pulsante), monto display gigante,
 * badge de margen, porciones + precio c/u, y opcionalmente la barra de
 * composición de costo embebida.
 */
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { COLOR, RADIUS, SPACING, shadow } from '@/theme';
import { Badge, type BadgeTone } from './Badge';
import { CostCompositionBar, type CostSegment } from './CostCompositionBar';
import { Money } from './Money';
import { PulsingDot } from './PulsingDot';
import { Text } from './Text';

export type CostCardProps = {
  amount: number;
  decimals?: number;
  liveLabel?: string;
  margin?: { label: string; tone?: BadgeTone };
  portions?: number;
  pricePerPortion?: number;
  /** Si se pasa, embebe la barra de composición bajo un divisor. */
  composition?: CostSegment[];
  /** Aplica el margin-top negativo para flotar sobre el AppBar. */
  floating?: boolean;
  style?: ViewStyle;
};

export function CostCard({
  amount,
  decimals = 0,
  liveLabel = 'Costo en vivo',
  margin,
  portions,
  pricePerPortion,
  composition,
  floating,
  style,
}: CostCardProps) {
  const showFooter = portions != null || pricePerPortion != null;

  return (
    <View style={[styles.card, shadow('cardHero'), floating && styles.floating, style]}>
      <View style={styles.header}>
        <View style={styles.live}>
          <PulsingDot />
          <Text variant="overline" color={COLOR.inkSoft}>
            {liveLabel}
          </Text>
        </View>
        {margin ? <Badge label={margin.label} tone={margin.tone ?? 'success'} /> : null}
      </View>

      <Money amount={amount} decimals={decimals} variant="heroAmount" />

      {showFooter ? (
        <View style={styles.footer}>
          {portions != null ? (
            <Text variant="body" color={COLOR.muted}>
              {portions} {portions === 1 ? 'porción' : 'porciones'}
            </Text>
          ) : (
            <View />
          )}
          {pricePerPortion != null ? (
            <View style={styles.perUnit}>
              <Money amount={pricePerPortion} decimals={decimals} variant="cardAmountSm" color={COLOR.inkSoft} />
              <Text variant="micro" color={COLOR.muted} style={styles.perUnitLabel}>
                c/u
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {composition?.length ? (
        <>
          <View style={styles.divider} />
          <Text variant="overline" color={COLOR.muted} style={styles.compTitle}>
            Composición del costo
          </Text>
          <CostCompositionBar segments={composition} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLOR.card,
    borderRadius: RADIUS.hero,
    borderWidth: 1,
    borderColor: COLOR.cardBorder,
    padding: SPACING.cardP,
  },
  floating: { marginTop: -32 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  live: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  footer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  perUnit: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
  perUnitLabel: { marginBottom: 1 },
  divider: { height: 1, backgroundColor: COLOR.divider, marginTop: 16, marginBottom: 14 },
  compTitle: { marginBottom: 10 },
});

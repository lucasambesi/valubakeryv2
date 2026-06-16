/**
 * CostCompositionBar ⭐ — el elemento distintivo de la herramienta: muestra qué
 * componente pesa más en el costo. Barra segmentada horizontal (redondeada, con
 * gaps) + leyenda con swatches y %. Colores de COST_PALETTE por defecto.
 */
import { StyleSheet, View } from 'react-native';

import { COLOR, COST_PALETTE } from '@/theme';
import { Text } from './Text';

export type CostSegment = {
  label: string;
  /** Peso del componente (en $ o en lo que sea — se normaliza al total). */
  value: number;
  color?: string;
};

export type CostCompositionBarProps = {
  segments: CostSegment[];
  height?: number;
  showLegend?: boolean;
};

/** % enteros que suman exactamente 100 (el último absorbe el redondeo). */
function toPercentages(values: number[]): number[] {
  const total = values.reduce((a, v) => a + v, 0) || 1;
  const raw = values.map((v) => (v / total) * 100);
  const rounded = raw.map((p) => Math.round(p));
  const drift = 100 - rounded.reduce((a, p) => a + p, 0);
  if (rounded.length) rounded[rounded.length - 1] += drift;
  return rounded;
}

export function CostCompositionBar({
  segments,
  height = 9,
  showLegend = true,
}: CostCompositionBarProps) {
  const pcts = toPercentages(segments.map((s) => s.value));
  const colorAt = (i: number) => segments[i].color ?? COST_PALETTE[i % COST_PALETTE.length];

  return (
    <View>
      <View style={[styles.bar, { height }]}>
        {segments.map((s, i) => (
          <View
            key={`${s.label}-${i}`}
            style={{
              flexGrow: Math.max(s.value, 0.0001),
              flexBasis: 0,
              height,
              borderRadius: height / 2,
              backgroundColor: colorAt(i),
            }}
          />
        ))}
      </View>

      {showLegend ? (
        <View style={styles.legend}>
          {segments.map((s, i) => (
            <View key={`leg-${s.label}-${i}`} style={styles.legendItem}>
              <View style={[styles.swatch, { backgroundColor: colorAt(i) }]} />
              <Text variant="micro" color={COLOR.inkSoft} numberOfLines={1}>
                {s.label}
              </Text>
              <Text variant="micro" color={COLOR.ink} style={styles.pct}>
                {pcts[i]}%
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    gap: 2,
    width: '100%',
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
    rowGap: 7,
    columnGap: 14,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  pct: { fontWeight: '800' },
});

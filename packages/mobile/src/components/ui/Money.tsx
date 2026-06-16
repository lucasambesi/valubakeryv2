/**
 * Monto en tipografía display con cifras tabulares. El símbolo `$` va más chico,
 * en superíndice y en rosa apagado (`#C58FAE`), tal como pide el diseño. Formato
 * es-AR: miles con punto, decimales con coma.
 *
 *   <Money amount={12480} variant="heroAmount" />        → $ 12.480
 *   <Money amount={1040.5} decimals={2} variant="cardAmount" />
 */
import { StyleSheet, View, type TextStyle } from 'react-native';

import { COLOR, TEXT, type TextVariant } from '@/theme';
import { Text } from './Text';

const SYMBOL_PINK = '#C58FAE';

/** Formatea un número al estilo es-AR (miles con `.`, decimales con `,`). */
export function formatAmount(value: number, decimals = 0): string {
  const fixed = Math.abs(value).toFixed(decimals);
  const [int, dec] = fixed.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return dec ? `${grouped},${dec}` : grouped;
}

export type MoneyProps = {
  amount: number;
  variant?: TextVariant;
  color?: string;
  decimals?: number;
  symbol?: string;
  symbolColor?: string;
  style?: TextStyle;
};

export function Money({
  amount,
  variant = 'cardAmount',
  color = COLOR.ink,
  decimals = 0,
  symbol = '$',
  symbolColor = SYMBOL_PINK,
  style,
}: MoneyProps) {
  const size = (TEXT[variant].fontSize as number) ?? 16;
  const negative = amount < 0;
  return (
    <View style={styles.row}>
      {negative ? <Text variant={variant} color={color} style={style}>−</Text> : null}
      <Text
        variant={variant}
        color={symbolColor}
        style={[{ fontSize: size * 0.52, marginTop: size * 0.1, marginRight: size * 0.06 }, style]}
      >
        {symbol}
      </Text>
      <Text variant={variant} color={color} style={style}>
        {formatAmount(amount, decimals)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
});

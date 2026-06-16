/**
 * Tipografía "Dulce v2".
 *  - Body / UI  → Plus Jakarta Sans (400–800)
 *  - Display    → Hanken Grotesk (700–800, tracking negativo, cifras tabulares)
 *  - Logo       → Fredoka
 *
 * En web las familias se cargan vía Google Fonts (ver src/app/+html.tsx). En
 * nativo caen a la fuente de sistema hasta que se embeban con el config-plugin
 * de expo-font (TODO del track nativo). La escala sale de docs/design-system.md.
 */
import type { TextStyle } from 'react-native';

import { FONT } from '@valubakery/shared/design/tokens';

export const FONT_FAMILY = {
  body: FONT.body, // 'Plus Jakarta Sans'
  display: FONT.display, // 'Hanken Grotesk'
  logo: FONT.logo, // 'Fredoka'
} as const;

const { body, display } = FONT_FAMILY;

/** Cifras tabulares — obligatorio en todo monto/número (alinea las columnas). */
export const tabularNums: TextStyle = { fontVariant: ['tabular-nums'] };

/** Presets de texto. La clave es el `variant` del componente <Text>. */
export const TEXT = {
  // — Display (Hanken Grotesk): montos, títulos, números —
  heroAmount: {
    fontFamily: display,
    fontSize: 44,
    lineHeight: 48,
    fontWeight: '800',
    letterSpacing: -1.6,
    ...tabularNums,
  },
  marginHome: {
    fontFamily: display,
    fontSize: 40,
    lineHeight: 44,
    fontWeight: '800',
    letterSpacing: -1.4,
    ...tabularNums,
  },
  appBarTitle: {
    fontFamily: display,
    fontSize: 23,
    lineHeight: 28,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  cardAmount: {
    fontFamily: display,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
    ...tabularNums,
  },
  cardAmountSm: {
    fontFamily: display,
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '700',
    letterSpacing: -0.2,
    ...tabularNums,
  },
  button: {
    fontFamily: display,
    fontSize: 15.5,
    lineHeight: 20,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  // — Body (Plus Jakarta Sans): UI y texto —
  section: { fontFamily: body, fontSize: 14.5, lineHeight: 19, fontWeight: '700' },
  body: { fontFamily: body, fontSize: 14, lineHeight: 20, fontWeight: '500' },
  bodyBold: { fontFamily: body, fontSize: 14, lineHeight: 20, fontWeight: '700' },
  overline: {
    fontFamily: body,
    fontSize: 11.5,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  micro: { fontFamily: body, fontSize: 10.5, lineHeight: 13, fontWeight: '600' },
} satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof TEXT;

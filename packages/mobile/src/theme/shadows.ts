/**
 * Sombras "Dulce v2" mapeadas a React Native.
 *
 * El doc (docs/design-system.md) propone aproximar las sombras con
 * `shadowRadius`/`elevation` porque históricamente RN no tenía `spread` ni
 * offset negativo. Pero **RN 0.85 (Expo SDK 56) ya soporta el prop `boxShadow`**
 * (sintaxis CSS, multi-capa, con spread y offset negativo) en web, iOS y Android
 * (new arch). Así que reproducimos las recetas **exactas** del diseño en vez de
 * aproximarlas. Los números salen del token `SHADOW` para no duplicar la fuente.
 *
 * Tinta de marca: NO es negro, es berry oscuro (rgba(124,29,78,…)) → look cálido.
 */
import type { ViewStyle } from 'react-native';

import { SHADOW } from '@valubakery/shared/design/tokens';

type ShadowToken = keyof typeof SHADOW;

/** Capa difusa principal de cada token: `0 {y} {blur} {spread} {ink}`. */
function diffuse(s: (typeof SHADOW)[ShadowToken]): string {
  return `0px ${s.y}px ${s.blur}px ${s.spread}px ${s.ink}`;
}

/**
 * Capa de contacto fina (solo card/cardHero la llevan, según el doc). El token
 * `SHADOW` no la modela porque es un detalle puramente de render, no de spec.
 */
const CONTACT: Partial<Record<ShadowToken, string>> = {
  card: '0px 1px 2px rgba(124,29,78,0.03)',
  cardHero: '0px 1px 2px rgba(124,29,78,0.04)',
};

/** `boxShadow` string por token (capa de contacto + capa difusa). */
export const BOX_SHADOW: Record<ShadowToken, string> = {
  card: `${CONTACT.card}, ${diffuse(SHADOW.card)}`,
  cardHero: `${CONTACT.cardHero}, ${diffuse(SHADOW.cardHero)}`,
  appBar: diffuse(SHADOW.appBar),
  fab: diffuse(SHADOW.fab),
  berry: diffuse(SHADOW.berry),
} as const;

/** Devuelve el estilo de sombra listo para un `<View>`. */
export function shadow(token: ShadowToken): ViewStyle {
  return { boxShadow: BOX_SHADOW[token] };
}

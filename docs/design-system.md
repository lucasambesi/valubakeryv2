# ValuBakery v2 — Sistema de diseño · "Dulce Material v2"

> La estética de la app, extraída del handoff de Claude Design (`VALU bakery - Dulce v2.dc.html`). Los **tokens en código** viven en [`packages/shared/design/tokens.ts`](../packages/shared/design/tokens.ts). Esta guía es la referencia visual para construir cada pantalla **pixel-perfect** en Expo/React Native.

**El ADN:** base cálida (no gris frío), rosa con cuerpo + tinta para el texto, profundidad real (sombras en capas con tinta berry, no negro), montos en tipografía display con cifras tabulares, y una **barra de composición de costo** que muestra qué ingrediente pesa más — el detalle que le da valor de herramienta.

## Paleta

| Rol | Token | Hex |
|---|---|---|
| Fondo de pantalla | `appBg` | `#FBF7F9` |
| Card | `card` / `cardBorder` | `#FFFFFF` / `#F4ECF0` |
| Texto principal | `ink` | `#2A1F27` |
| Texto secundario | `inkSoft` / `muted` | `#6E6470` / `#9B8E96` |
| **Rosa marca** | `primary` | `#E2479A` |
| Rosa profundo / claro | `primaryDeep` / `primaryLight` | `#C42E7E` / `#F277BA` |
| Acento sub-receta | `pinkAccent` | `#E85DA6` |
| Éxito / margen / ganancia | `success` | `#16A06A` |
| Alerta / suba de costo | `danger` | `#E5484D` |
| Acento secundario (packaging) | `blue` | `#5A8AE6` |
| Huevos / pedidos | `amber` | `#F2C14E` |
| Harina | `brown` | `#E0B080` |
| Logo | `logo` | `#F5402C` |

**Gradientes:** AppBar `#F88AC4→#EC5BA0→#E2479A` (140°) · Botón/FAB `#F88AC4→#E2479A` (145°) · Hero precio **berry** `#C23A86→#9A2766→#6E1A48` (155°) · Sub-receta `#FFF4FA→#FFEAF5` (180°).

**Composición de costo:** un color por componente — `#F2C14E` `#F58FB0` `#E0B080` `#8FB8E6` `#E85DA6`.

## Tipografía

- **Body / UI** — `Plus Jakarta Sans` (400–800).
- **Display** (montos, títulos, números) — `Hanken Grotesk` (700–800), **tracking negativo** (−0.4 a −1.8px). Siempre con **cifras tabulares** (`font-variant-numeric: tabular-nums`).
- **Logo** — `Fredoka` (600–700), solo el logotipo.

Escala: monto hero 42–46px · margen home 40px · título AppBar 21–25px · sección 14–15px · monto en card 14.5–19px · body 13–15.5px · overline 11–12.5px (700, uppercase, tracking 1–2px) · micro 10–11px. El símbolo `$` va más chico y en superíndice, en tono rosa apagado (`#C58FAE`).

## Sombras (tinta berry, **no negro**)

Es lo que da el look premium cálido. Capas: una sombra de contacto fina + una difusa amplia con offset negativo.

| Token | Web (CSS) | RN |
|---|---|---|
| `card` | `0 1px 2px rgba(124,29,78,.03), 0 12px 26px -20px rgba(124,29,78,.22)` | `shadowColor:'#7C1D4E', shadowOpacity:.10, shadowRadius:16, shadowOffset:{0,10}, elevation:4` |
| `cardHero` | `0 1px 2px rgba(124,29,78,.04), 0 20px 40px -22px rgba(124,29,78,.30)` | `shadowColor:'#7C1D4E', shadowOpacity:.14, shadowRadius:22, shadowOffset:{0,14}, elevation:8` |
| `appBar` | `0 14px 28px -16px rgba(226,71,154,.6)` | tinte rosa `#E2479A` |
| `fab` | `0 14px 26px -10px rgba(226,71,154,.65)` + inset highlight | + `borderTopColor rgba(255,255,255,.4)` |
| `berry` | `0 18px 38px -20px rgba(154,39,102,.6)` | tinte `#9A2766` |

> En RN no hay `spread` ni offset negativo: se aproxima con `shadowRadius`/`elevation`. El "inset highlight" del FAB se simula con un borde superior translúcido.

## Radios y espaciado

- Radios: card hero **22** · card 16–18 · inner 15–17 · botón/input 13–16 · **pill 999** · AppBar inferior **30** · sheet 28 · ícono-contenedor 11–13 · swatch 3.
- Spacing: padding de pantalla **16** · card 18 (13–15 en lista) · gap entre cards 9–12 · bottom-nav **72**.
- La card hero **flota −28/−32px sobre el AppBar** (margin-top negativo) — firma visual recurrente.

## Iconografía

SVG **outline**, `stroke-width` 2–2.6, `stroke-linecap: round`. Tamaño 17–25px según contexto.

## Catálogo de componentes

> El **PhoneFrame** (bezel oscuro + notch) del mockup es solo para presentación — **no va en la app real**.

- **AppBar** — gradiente rosa 140° + **luz radial** blanca encima + status bar + overline (uppercase) + título display. Esquinas inferiores 30px. Variante con back/edit.
- **CostCard (hero)** ⭐ — card blanca flotando −30px sobre el AppBar. "Costo en vivo" con **dot verde pulsante** (`@keyframes vpulse`), monto display gigante, badge margen verde, porciones + precio c/u.
- **CostCompositionBar** ⭐ — barra segmentada horizontal (alto 7–11px, gap 2px, redondeada) + leyenda con swatches y %. El elemento distintivo de la herramienta.
- **ListRow** — card blanca, dot de color cuadrado, nombre + meta `muted`, monto display a la derecha; filas separadas por hairline `#F5EEF2`.
- **SubRecipeCard** — gradiente rosa claro + borde rosa, ícono en cuadrado gradiente, **badge "SUB"** pill, nombre + "N anidados", monto, chevron.
- **BottomNav** — 72px, 5 ítems (Inicio · Insumos · [FAB] · Recetas · Más), activo `primary`, inactivo `navInactive`, **FAB central elevado** −26px.
- **FAB** — gradiente rosa, ícono `+`, sombra rosa + inset highlight; cuadrado-redondeado (19px) o círculo.
- **PrimaryButton** — gradiente rosa, texto Hanken 800, sombra; variante dashed para "Agregar componente".
- **InsightCard (Home)** — margen display + delta verde + **sparkline** SVG (área + línea).
- **QuickAccessGrid** — 2×2, ícono en cuadrado tint de color + label + count.
- **AlertRow** — "costos que subieron": ícono trending-up rojo, "afecta N recetas", monto + %.
- **SearchBar** flotante · **CategoryChips** (pills; activo gradiente rosa) · **Badges/Pills** (margen verde, suba roja ↑%, "SUB", categoría).
- **PriceHero (Producto)** — gradiente **berry**, "precio sugerido", monto blanco, **flow costo→ganancia** con barra de progreso.
- **CostEvolutionChart** — SVG área + línea + ejes de meses (detalle de insumo).
- **HistoryTimeline** — dots de color (rojo suba / gris inicial) + fecha + razón + delta + monto.
- **BottomSheet** — scrim + handle + **tabs segmentados** (Ingrediente/Sub-receta) + search + rows seleccionables con **Stepper** (−/+) + CTA con contador.

## Pantallas (7, del diseño)

1. **Recetario (hero)** — costo en vivo + composición + ingredientes + sub-receta. *(pantalla núcleo)*
2. **Home** — pulso del negocio: margen + sparkline + costos que subieron + accesos.
3. **Producto / precio** — precio sugerido (berry) + flow costo→ganancia.
4. **Insumos (lista)** — search + chips + filas con aviso de suba + FAB.
5. **Insumo · historial** — costo actual + gráfico de evolución + historial de cambios.
6. **Recetas (lista)** — cards con costo + mini-composición + "dónde se usa".
7. **Agregar componente (sheet)** — el patrón "agregar a X" con selección múltiple + steppers.

## Nota de coherencia con el backlog

El diseño se hizo sobre el **modelo del prototipo viejo**: muestra "**Materiales**" como módulo aparte y "**doble margen** (receta ×3.0 / packaging +50%)". En el backlog ya decidimos **unificar insumos** (E5) y usar **markup único** sobre el costo total (E7). → **Se conserva la estética**; al construir las pantallas, los conceptos siguen el backlog nuevo (la pantalla "Producto" mostrará el markup único, no el doble margen; "Materiales" es la categoría *packaging* de Insumos). La **barra de composición** y el **historial de costo** calzan perfecto con E4 (desglose) y E5 (historial de precios).

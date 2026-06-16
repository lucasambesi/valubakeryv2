/**
 * Inicio — ruta PLACEHOLDER del shell. Por ahora hace de kitchen-sink del UI kit
 * "Dulce v2" (verificación visual). La Home de dominio (pulso del negocio) la
 * construye el track de dominio más adelante.
 */
import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  AppBar,
  Badge,
  BottomSheet,
  Card,
  CategoryChips,
  CostCard,
  CostCompositionBar,
  ListRow,
  Money,
  PrimaryButton,
  SearchBar,
  Stepper,
  SubRecipeCard,
  Text,
  type CostSegment,
} from '@/components/ui';
import { COLOR, COST_PALETTE, SPACING, shadow } from '@/theme';

const COMPOSITION: CostSegment[] = [
  { label: 'Harina', value: 4200 },
  { label: 'Manteca', value: 3100 },
  { label: 'Chocolate', value: 2600 },
  { label: 'Huevos', value: 1580 },
  { label: 'Azúcar', value: 1000 },
];

const INGREDIENTS = [
  { name: 'Harina 0000', meta: '320 g · $1.250/kg', amount: 400 },
  { name: 'Manteca', meta: '200 g · $4.800/kg', amount: 960 },
  { name: 'Chocolate semiamargo', meta: '180 g · $9.200/kg', amount: 1656 },
  { name: 'Huevos', meta: '4 u · $180/u', amount: 720 },
];

const CHIPS = [
  { key: 'todos', label: 'Todos' },
  { key: 'bizcochuelo', label: 'Bizcochuelo' },
  { key: 'relleno', label: 'Relleno' },
  { key: 'cobertura', label: 'Cobertura' },
  { key: 'packaging', label: 'Packaging' },
];

const SHEET_ITEMS = [
  { key: 'leche', name: 'Leche entera', meta: '$1.100/L' },
  { key: 'crema', name: 'Crema de leche', meta: '$3.400/L' },
  { key: 'esencia', name: 'Esencia de vainilla', meta: '$8.900/L' },
];

function RoundButton({ icon, label }: { icon: React.ComponentProps<typeof Feather>['name']; label: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.roundBtn, pressed && { opacity: 0.6 }]}>
      <Feather name={icon} size={17} color="#fff" />
    </Pressable>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card style={styles.section}>
      <Text variant="overline" color={COLOR.muted} style={styles.sectionTitle}>
        {title}
      </Text>
      {children}
    </Card>
  );
}

export default function Inicio() {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('todos');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetTab, setSheetTab] = useState('ingrediente');
  const [counts, setCounts] = useState<Record<string, number>>({});

  const total = Object.values(counts).reduce((a, n) => a + n, 0);
  const setCount = (key: string, n: number) => setCounts((c) => ({ ...c, [key]: n }));

  return (
    <View style={styles.root}>
      <View style={styles.phone}>
        <AppBar
          overline="Recetario"
          title="Torta selva negra"
          floatingHeader
          right={<RoundButton icon="edit-2" label="Editar receta" />}
        />
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <CostCard
            floating
            amount={12480}
            margin={{ label: 'Margen 68%' }}
            portions={12}
            pricePerPortion={1040}
            composition={COMPOSITION}
          />

          <SectionCard title="Ingredientes">
            {INGREDIENTS.map((ing, i) => (
              <ListRow
                key={ing.name}
                name={ing.name}
                meta={ing.meta}
                amount={ing.amount}
                dotColor={COST_PALETTE[i % COST_PALETTE.length]}
                divider={i < INGREDIENTS.length - 1}
                onPress={() => {}}
              />
            ))}
          </SectionCard>

          <SubRecipeCard name="Bizcochuelo de chocolate" nestedCount={6} amount={3240} onPress={() => {}} />

          <SearchBar value={query} onChangeText={setQuery} placeholder="Buscar insumo…" />
          <CategoryChips items={CHIPS} value={cat} onChange={setCat} />

          <View style={styles.buttons}>
            <PrimaryButton label="Guardar receta" icon="check" onPress={() => {}} />
            <PrimaryButton label="Agregar componente" icon="plus" variant="dashed" onPress={() => setSheetOpen(true)} />
          </View>

          <SectionCard title="Badges / Pills">
            <View style={styles.badgeRow}>
              <Badge label="Margen 68%" tone="success" />
              <Badge label="12%" tone="danger" icon="trending-up" />
              <Badge label="SUB" tone="sub" uppercase />
              <Badge label="Packaging" tone="blue" />
              <Badge label="Bizcochuelo" tone="category" />
            </View>
          </SectionCard>

          <SectionCard title="Money — escala display">
            <View style={styles.moneyCol}>
              <Money amount={12480} variant="heroAmount" />
              <Money amount={1040} variant="cardAmount" color={COLOR.primary} />
              <Money amount={325.5} decimals={2} variant="cardAmountSm" color={COLOR.inkSoft} />
            </View>
          </SectionCard>

          <View style={styles.endSpacer} />
        </ScrollView>
      </View>

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Agregar componente"
        tabs={{
          items: [
            { key: 'ingrediente', label: 'Ingrediente' },
            { key: 'subreceta', label: 'Sub-receta' },
          ],
          value: sheetTab,
          onChange: setSheetTab,
        }}
        footer={
          <PrimaryButton
            label={total > 0 ? `Agregar (${total})` : 'Agregar'}
            icon="plus"
            onPress={() => setSheetOpen(false)}
          />
        }
      >
        {SHEET_ITEMS.map((item, i) => (
          <ListRow
            key={item.key}
            name={item.name}
            meta={item.meta}
            dotColor={COST_PALETTE[i % COST_PALETTE.length]}
            divider={i < SHEET_ITEMS.length - 1}
            right={<Stepper value={counts[item.key] ?? 0} onChange={(n) => setCount(item.key, n)} />}
          />
        ))}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLOR.appBg, alignItems: 'center' },
  phone: { flex: 1, width: '100%', maxWidth: 460 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: SPACING.screenX, paddingBottom: 40, gap: SPACING.gap },
  roundBtn: {
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {},
  sectionTitle: { marginBottom: 4 },
  buttons: { gap: 10, marginTop: 2 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  moneyCol: { gap: 10 },
  endSpacer: { height: 8 },
});

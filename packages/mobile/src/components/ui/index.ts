/**
 * UI kit "Dulce v2" — barrel de componentes. Importá desde '@/components/ui'.
 */
// — Primitivos —
export { Text, type DulceTextProps } from './Text';
export { Money, formatAmount, type MoneyProps } from './Money';
export { Gradient, type GradientProps } from './Gradient';
export { Card, type CardProps } from './Card';
export { Badge, type BadgeProps, type BadgeTone } from './Badge';
export { PulsingDot, type PulsingDotProps } from './PulsingDot';

// — Navegación —
export { BottomNav, type BottomNavProps, type BottomNavItem } from './BottomNav';
export { PlaceholderScreen, type PlaceholderScreenProps } from './PlaceholderScreen';

// — Botones —
export { FAB, type FABProps } from './FAB';
export { PrimaryButton, type PrimaryButtonProps } from './PrimaryButton';

// — Hero / recetario —
export { AppBar, type AppBarProps } from './AppBar';
export { CostCard, type CostCardProps } from './CostCard';
export {
  CostCompositionBar,
  type CostCompositionBarProps,
  type CostSegment,
} from './CostCompositionBar';

// — Listas —
export { ListRow, type ListRowProps } from './ListRow';
export { SubRecipeCard, type SubRecipeCardProps } from './SubRecipeCard';

// — Entradas / filtros —
export { SearchBar, type SearchBarProps } from './SearchBar';
export { CategoryChips, type CategoryChipsProps, type ChipItem } from './CategoryChips';
export { Stepper, type StepperProps } from './Stepper';
export { SegmentedControl, type SegmentedControlProps, type SegmentItem } from './SegmentedControl';
export { BottomSheet, type BottomSheetProps } from './BottomSheet';

/**
 * Dot pulsante para "costo en vivo" (el `@keyframes vpulse` del diseño): un
 * punto sólido con un halo que escala y se desvanece en loop. Cross-platform vía
 * reanimated (web + nativo).
 */
import { useEffect } from 'react';
import { View, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { COLOR } from '@/theme';

export type PulsingDotProps = {
  size?: number;
  color?: string;
  style?: ViewStyle;
};

export function PulsingDot({ size = 8, color = COLOR.success, style }: PulsingDotProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration: 1600, easing: Easing.out(Easing.ease) }),
      -1,
      false,
    );
    return () => cancelAnimation(progress);
  }, [progress]);

  const halo = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + progress.value * 2 }],
    opacity: 0.5 * (1 - progress.value),
  }));

  const dot: ViewStyle = {
    width: size,
    height: size,
    borderRadius: size / 2,
    backgroundColor: color,
  };

  return (
    <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Animated.View style={[dot, { position: 'absolute' }, halo]} />
      <View style={dot} />
    </View>
  );
}

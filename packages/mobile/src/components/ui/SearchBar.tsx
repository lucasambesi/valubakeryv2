/**
 * SearchBar "Dulce v2": pill blanca flotante con ícono de lupa + input.
 */
import { Feather } from '@expo/vector-icons';
import { StyleSheet, TextInput, View } from 'react-native';

import { COLOR, FONT_FAMILY, RADIUS, shadow } from '@/theme';

export type SearchBarProps = {
  value?: string;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  onSubmitEditing?: () => void;
  autoFocus?: boolean;
  elevated?: boolean;
};

export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Buscar…',
  onSubmitEditing,
  autoFocus,
  elevated = true,
}: SearchBarProps) {
  return (
    <View style={[styles.bar, elevated && shadow('card')]}>
      <Feather name="search" size={18} color={COLOR.muted} />
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLOR.muted}
        onSubmitEditing={onSubmitEditing}
        autoFocus={autoFocus}
        returnKeyType="search"
        clearButtonMode="while-editing"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    backgroundColor: COLOR.card,
    borderWidth: 1,
    borderColor: COLOR.cardBorder,
  },
  input: {
    flex: 1,
    fontFamily: FONT_FAMILY.body,
    fontSize: 15,
    fontWeight: '500',
    color: COLOR.ink,
    // Quita el outline azul del navegador en web.
    outlineStyle: 'none',
  } as object,
});

import { View, TextInput, TextInputProps, StyleSheet, TextStyle, ViewStyle } from 'react-native';
import { useColorScheme } from 'react-native';
import { Colors } from '../constants/Colors';
import { ThemedText } from './ThemedText';

interface InputProps extends Omit<TextInputProps, 'style' | 'placeholderTextColor'> {
  label?: string;
  placeholder?: string;
  error?: string;
  style?: ViewStyle;
  inputStyle?: TextStyle;
}

export function Input({
  label,
  placeholder,
  error,
  style,
  inputStyle,
  ...props
}: InputProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const hasError = !!error;
  const borderColor = hasError ? colors.error : colors.border;

  return (
    <View style={[{ flex: 1, minWidth: 200 }, style]}>
      {label && (
        <View style={styles.label} accessibilityLiveRegion="polite">
          <ThemedText variant="secondary" style={styles.labelText}>
            {label}
          </ThemedText>
        </View>
      )}
      <TextInput
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        style={[
          styles.input,
          {
            borderColor,
            backgroundColor: colors.bg,
            color: colors.text,
          },
          inputStyle,
        ]}
        {...props}
      />
      {error && <ThemedText style={styles.errorText} variant="error">{error}</ThemedText>}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: 4 },
  labelText: { fontSize: 11, fontWeight: '600', color: '#999', textTransform: 'uppercase' },
  input: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 8,
    fontSize: 16,
    minHeight: 44,
  },
  errorText: { marginTop: 4, fontSize: 12 },
});
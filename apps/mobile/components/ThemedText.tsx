import { Text, TextStyle, useColorScheme } from 'react-native';
import { Colors } from '../constants/Colors';

interface ThemedTextProps {
  style?: TextStyle;
  children: React.ReactNode;
  variant?: 'default' | 'secondary' | 'primary' | 'success' | 'warning' | 'error';
  marginTop?: number;
  marginBottom?: number;
  marginLeft?: number;
  marginRight?: number;
}

export function ThemedText({ style, children, variant = 'default', marginTop, marginBottom, marginLeft, marginRight }: ThemedTextProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const variantColors: Record<string, string> = {
    default: colors.text,
    secondary: colors.textSecondary,
    primary: colors.primary,
    success: colors.success,
    warning: colors.warning,
    error: colors.error,
  };

  const marginStyle = {
    marginTop,
    marginBottom,
    marginLeft,
    marginRight,
  };

  return (
    <Text style={[{ color: variantColors[variant] }, marginStyle, style]}>
      {children}
    </Text>
  );
}
import { Pressable, Text, StyleSheet, TextStyle, ViewStyle } from 'react-native';
import { useColorScheme } from 'react-native';
import { Colors } from '../constants/Colors';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'default' | 'sm';
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'default',
  disabled = false,
  style,
  textStyle
}: ButtonProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const variantStyles: Record<string, ViewStyle> = {
    primary: { backgroundColor: colors.primary },
    secondary: { backgroundColor: colors.bgSecondary, borderWidth: 1, borderColor: colors.border },
    danger: { backgroundColor: colors.error },
  };

  const textColors: Record<string, string> = {
    primary: '#ffffff',
    secondary: colors.text,
    danger: '#ffffff',
  };

  const sizeStyles: Record<string, ViewStyle> = {
    default: { paddingVertical: 12, paddingHorizontal: 20 },
    sm: { paddingVertical: 8, paddingHorizontal: 12 },
  };

  const textSizeStyles: Record<string, TextStyle> = {
    default: { fontSize: 16, fontWeight: '600' },
    sm: { fontSize: 14, fontWeight: '500' },
  };

  const baseStyle: ViewStyle = {
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    ...sizeStyles[size],
    ...variantStyles[variant],
    opacity: disabled ? 0.6 : 1,
  };

  const baseTextStyle: TextStyle = {
    color: textColors[variant],
    ...textSizeStyles[size],
    ...textStyle,
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[{ ...baseStyle }, style]}
      accessibilityRole="button"
    >
      <Text style={baseTextStyle}>{title}</Text>
    </Pressable>
  );
}
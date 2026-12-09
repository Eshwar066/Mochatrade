import { View, Text, ViewStyle, TextStyle, StyleSheet } from 'react-native';
import { useColorScheme } from 'react-native';
import { Colors } from '../constants/Colors';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'buy' | 'sell' | 'connected' | 'disconnected' | 'connecting' | 'primary' | 'error' | 'warning';
  size?: 'default' | 'sm';
  style?: ViewStyle;
  textStyle?: TextStyle;
}

const variantStyles: Record<string, (colors: typeof Colors.light) => ViewStyle> = {
  default: (colors) => ({ backgroundColor: colors.bgSecondary, borderColor: colors.border }),
  buy: (colors) => ({ backgroundColor: `${colors.buy}26`, borderColor: colors.buy }),
  sell: (colors) => ({ backgroundColor: `${colors.sell}26`, borderColor: colors.sell }),
  connected: (colors) => ({ backgroundColor: `${colors.success}26`, borderColor: colors.success }),
  disconnected: (colors) => ({ backgroundColor: `${colors.error}26`, borderColor: colors.error }),
  connecting: (colors) => ({ backgroundColor: `${colors.warning}26`, borderColor: colors.warning }),
  primary: (colors) => ({ backgroundColor: colors.primary, borderColor: colors.primary }),
  error: (colors) => ({ backgroundColor: `${colors.error}26`, borderColor: colors.error }),
  warning: (colors) => ({ backgroundColor: `${colors.warning}26`, borderColor: colors.warning }),
};

const variantTextColors: Record<string, (colors: typeof Colors.light) => string> = {
  default: (colors) => colors.text,
  buy: (colors) => colors.buy,
  sell: (colors) => colors.sell,
  connected: (colors) => colors.success,
  disconnected: (colors) => colors.error,
  connecting: (colors) => colors.warning,
  primary: () => '#ffffff',
  error: (colors) => colors.error,
  warning: (colors) => colors.warning,
};

const sizeStyles: Record<string, ViewStyle> = {
  default: { paddingHorizontal: 8, paddingVertical: 2 },
  sm: { paddingHorizontal: 6, paddingVertical: 1 },
};

const sizeTextStyles: Record<string, TextStyle> = {
  default: { fontSize: 12, fontWeight: '600' },
  sm: { fontSize: 10, fontWeight: '600' },
};

export function Badge({ children, variant = 'default', size = 'default', style, textStyle }: BadgeProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  return (
    <View style={[styles.badge, sizeStyles[size], variantStyles[variant](colors), style]}>
      <Text style={[styles.text, sizeTextStyles[size], { color: variantTextColors[variant](colors) }, textStyle]}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: 9999,
    borderWidth: 1,
  },
  text: {
    lineHeight: 16,
  },
});
import { View, ViewStyle, useColorScheme } from 'react-native';
import { Colors } from '../constants/Colors';

interface ThemedViewProps {
  style?: ViewStyle;
  children: React.ReactNode;
}

export function ThemedView({ style, children }: ThemedViewProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  return (
    <View style={[{ flex: 1, backgroundColor: colors.bg }, style]}>
      {children}
    </View>
  );
}
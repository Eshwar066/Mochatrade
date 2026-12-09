import { View, StyleSheet } from 'react-native';
import { useColorScheme } from 'react-native';
import { Colors } from '../constants/Colors';
import { Badge } from './Badge';

type ConnectionStatus = 'connected' | 'disconnected' | 'connecting' | 'error';

interface StatusIndicatorProps {
  status: ConnectionStatus;
  showLabel?: boolean;
  size?: 'default' | 'sm';
}

export function StatusIndicator({ status, showLabel = true, size = 'default' }: StatusIndicatorProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const statusColors: Record<ConnectionStatus, string> = {
    connected: colors.success,
    disconnected: colors.error,
    connecting: colors.warning,
    error: colors.error,
  };

  const dotColor = statusColors[status];
  const dotSize = size === 'sm' ? 6 : 8;
  const label = status.charAt(0).toUpperCase() + status.slice(1);

  return (
    <View style={[styles.container, { gap: 6 }]}>
      <View style={[styles.dot, { width: dotSize, height: dotSize, backgroundColor: dotColor }]} />
      {showLabel && (
        <Badge variant={status} size={size}>
          {label}
        </Badge>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    borderRadius: 9999,
  },
});
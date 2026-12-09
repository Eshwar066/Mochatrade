import { Stack } from 'expo-router';

export default function WalletsLayout() {
  return (
    <Stack>
      <Stack.Screen name="[address]" options={{ headerTitle: 'Trades' }} />
    </Stack>
  );
}
import { useEffect } from 'react';
import { useAppStore } from '@mochatrade/core';
import { Tabs, useRouter } from 'expo-router';
import { useColorScheme } from 'react-native';
import { Colors } from '@/constants/Colors';
import { View, Text } from 'react-native';

export default function AppLayout() {
  const router = useRouter();
  const { currentProfile, initializeStorage, initializeWebSocket, clearProfile } = useAppStore();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  useEffect(() => {
    initializeStorage();
    initializeWebSocket();
  }, [initializeStorage, initializeWebSocket]);

  // Redirect to login if no profile is selected
  useEffect(() => {
    if (!currentProfile) {
      router.replace('/(auth)/login');
    }
  }, [currentProfile, router]);

  if (!currentProfile) {
    return null;
  }

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.bg,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          height: 60,
          paddingBottom: 0,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Watchlist',
          tabBarIcon: ({ color, focused }) => (
            <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: focused ? 22 : 20, color }}>📋</Text>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: 'Alerts',
          tabBarIcon: ({ color, focused }) => (
            <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: focused ? 22 : 20, color }}>🔔</Text>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, focused }) => (
            <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: focused ? 22 : 20, color }}>⚙️</Text>
            </View>
          ),
        }}
      />
      {/* Sign Out tab - tapping it navigates to signout screen which immediately signs out */}
      <Tabs.Screen
        name="signout"
        options={{
          title: 'Sign Out',
          tabBarIcon: ({ color, focused }) => (
            <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: focused ? 22 : 20, color: focused ? colors.error : color }}>🚪</Text>
            </View>
          ),
        }}
      />
    </Tabs>
  );
}
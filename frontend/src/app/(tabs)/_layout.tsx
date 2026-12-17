import Feather from '@expo/vector-icons/Feather';
import { Tabs } from 'expo-router';
import { ComponentProps } from 'react';
import { ColorValue } from 'react-native';

import { colors } from '@/theme';

type IconName = ComponentProps<typeof Feather>['name'];

function icon(name: IconName) {
  return function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    // The tab bar passes the tint colours set below, which are strings.
    return <Feather name={name} color={color as string} size={size - 2} />;
  };
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.gold,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.background, borderTopColor: colors.border },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="records" options={{ title: 'Records', tabBarIcon: icon('file-text') }} />
      <Tabs.Screen name="ask" options={{ title: 'Ask', tabBarIcon: icon('message-circle') }} />
      <Tabs.Screen name="privacy" options={{ title: 'Privacy', tabBarIcon: icon('shield') }} />
    </Tabs>
  );
}

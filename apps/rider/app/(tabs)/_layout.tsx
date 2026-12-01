import { Icon } from '@mtaani/ui';
import { colors, sizes } from '@mtaani/tokens';
import { Tabs } from 'expo-router';

/** Bottom tabs from the navigation board (N1) and component library: 66 px bar, active Soko Green. */
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.green700,
        tabBarInactiveTintColor: colors.ink3,
        tabBarStyle: { height: sizes.tabBar, backgroundColor: colors.white, borderTopColor: colors.line2 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Jobs', tabBarIcon: ({ color }) => <Icon name="bike" color={String(color)} /> }}
      />
      <Tabs.Screen
        name="earnings"
        options={{
          title: 'Earnings',
          tabBarIcon: ({ color }) => <Icon name="wallet" color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="me"
        options={{ title: 'Me', tabBarIcon: ({ color }) => <Icon name="person" color={String(color)} /> }}
      />
    </Tabs>
  );
}

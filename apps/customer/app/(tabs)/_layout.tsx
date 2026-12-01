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
        options={{ title: 'Home', tabBarIcon: ({ color }) => <Icon name="home" color={String(color)} /> }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: 'Orders',
          tabBarIcon: ({ color }) => <Icon name="receipt" color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="help"
        options={{ title: 'Help', tabBarIcon: ({ color }) => <Icon name="chat" color={String(color)} /> }}
      />
      <Tabs.Screen
        name="me"
        options={{ title: 'Me', tabBarIcon: ({ color }) => <Icon name="person" color={String(color)} /> }}
      />
    </Tabs>
  );
}

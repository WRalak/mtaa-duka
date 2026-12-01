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
        options={{ title: 'Requests', tabBarIcon: ({ color }) => <Icon name="bell" color={String(color)} /> }}
      />
      <Tabs.Screen
        name="orders"
        options={{ title: 'Orders', tabBarIcon: ({ color }) => <Icon name="bag" color={String(color)} /> }}
      />
      <Tabs.Screen
        name="money"
        options={{ title: 'Money', tabBarIcon: ({ color }) => <Icon name="wallet" color={String(color)} /> }}
      />
      <Tabs.Screen
        name="shop"
        options={{ title: 'Shop', tabBarIcon: ({ color }) => <Icon name="shop" color={String(color)} /> }}
      />
    </Tabs>
  );
}

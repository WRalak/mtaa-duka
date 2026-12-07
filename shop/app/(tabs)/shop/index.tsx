import { useAuth } from '@mtaani/auth';
import { Button, Card, NotBuilt, Text } from '@mtaani/design-system/native';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

function Row({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="min-h-[52px] flex-row items-center border-b border-line2 py-3">
      <Text weight={600} style={{ flex: 1 }}>{label}</Text>
      <Text color="ink3">›</Text>
    </Pressable>
  );
}

/**
 * S21 is built in slice B from the approved frame. Until then this tab carries only the account rows
 * people must always be able to reach: privacy, data download, account deletion (B-14) and the legal texts (B-18).
 */
export default function ShopScreen() {
  const { signOut } = useAuth();
  return (
    <View className="flex-1 bg-bg">
      <NotBuilt screen="S21" title="Shop" slice="B" />
      <View className="gap-[14px] px-5 pb-6">
        <Card>
          <Row label="Privacy & my data" onPress={() => router.push('/shop/privacy')} />
          <Row label="Terms & Privacy Policy" onPress={() => router.push({ pathname: '/legal', params: { id: 'terms' } })} />
        </Card>
        <Button label="Log out" kind="secondary" onPress={() => void signOut()} />
      </View>
    </View>
  );
}

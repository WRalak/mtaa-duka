import { Button, Card, Screen, Text } from '@mtaani/design-system/native';
import { router } from 'expo-router';
import { View } from 'react-native';

/** Document checklist from the approved frame. Logbook / owner's letter is "policy not decided" (B-13). */
const NEEDED = ['National ID', 'Driving licence (class A)', 'Motorbike logbook or owner’s letter', 'Valid insurance sticker', 'Smartphone with M-Pesa'];

/**
 * R01 Rider onboarding. "paid daily" is left out of the headline until rider pay frequency is decided (B-7).
 */
export default function RiderOnboarding() {
  return (
    <Screen className="py-6">
      <Text variant="title">Ride with Mtaani. Earn per delivery.</Text>
      <Text color="ink2">Short trips inside your area. Collect from 2–4 shops close together, deliver once.</Text>
      <Card>
        <Text variant="overline" color="ink3">You’ll need</Text>
        {NEEDED.map((n) => (
          <View key={n} className="flex-row items-center gap-3">
            <Text color="ok" weight={800}>✓</Text>
            <Text>{n}</Text>
          </View>
        ))}
      </Card>
      <View className="flex-1" />
      <Button label="Start sign-up" kind="amber" onPress={() => router.push('/phone')} />
    </Screen>
  );
}

import { Button, Card, Screen, Text } from '@mtaani/design-system/native';
import { router } from 'expo-router';
import { View } from 'react-native';

const STEPS = [
  { title: 'Customers send what they need', body: 'You get a request: “2 bunches sukuma, 1kg tomatoes”.' },
  { title: 'Tick what you have, add a price', body: 'No stock list to keep. Ever.' },
  { title: 'A rider collects, you get paid', body: 'To M-Pesa. Mtaani keeps 8% of item sales.' },
];

/**
 * S01 Shop onboarding. Commission 8% is decided (D-2); payout frequency ("Daily" in the frame) waits on B-8.
 * Both buttons sign in by phone; registering a new shop (S02–S03) and joining as staff follow in slice B.
 */
export default function ShopOnboarding() {
  return (
    <Screen className="py-6">
      <Text variant="title">Sell to your neighbours on your phone</Text>
      {STEPS.map((s, i) => (
        <Card key={s.title} className="flex-row">
          <Text variant="heading" color="green700" weight={800}>{i + 1}</Text>
          <View className="flex-1 gap-1">
            <Text variant="subhead">{s.title}</Text>
            <Text color="ink2">{s.body}</Text>
          </View>
        </Card>
      ))}
      <Button label="Register my shop" onPress={() => router.push('/phone')} />
      <Button label="I work at a shop already" kind="secondary" onPress={() => router.push('/phone')} />
    </Screen>
  );
}

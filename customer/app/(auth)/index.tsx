import { Button, Card, Screen, Text } from '@mtaani/design-system/native';
import { router } from 'expo-router';
import { View } from 'react-native';

/** Onboarding illustration from the approved frame: a typed list and nearby shops replying with prices. */
const SAMPLE = [
  { shop: 'Mama Wanjiku', price: 'KSh 60' },
  { shop: 'Juma Butchery', price: 'KSh 750' },
  { shop: 'Pro Gas', price: 'KSh 1,150' },
];

/**
 * C02 Onboarding. The English · Kiswahili switch is not shown until the Kiswahili copy is supplied and reviewed;
 * the app is English-only meanwhile.
 */
export default function Onboarding() {
  return (
    <Screen className="py-6">
      <Card tone="green" accessible accessibilityLabel="Example: you type sukuma, 1 kg beef, 6 kg gas, and three nearby shops reply with prices.">
        <Text variant="overline" color="ink3">You typed</Text>
        <Text variant="subhead">sukuma, 1kg beef, 6kg gas</Text>
        {SAMPLE.map((s) => (
          <View key={s.shop} className="flex-row justify-between rounded-md bg-white px-3 py-2">
            <Text>{s.shop}</Text>
            <Text weight={800} tabular>{s.price}</Text>
          </View>
        ))}
        <Text variant="caption" color="green800" weight={700}>One rider, one delivery</Text>
      </Card>
      <Text variant="title">Type what you need. Nearby shops reply with prices.</Text>
      <Text color="ink2">You approve, pay with M-Pesa, and one rider collects from every shop.</Text>
      <View className="flex-1" />
      <Button label="Get started" onPress={() => router.push('/phone')} />
      <Text variant="caption" color="ink3" style={{ textAlign: 'center' }}>Free to join · No card needed</Text>
    </Screen>
  );
}

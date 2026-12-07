import { Badge, Button, Card, Chip, MoneyText, Otp, PhoneInput, RiskBadge, Skeleton, Text, Toast } from '@mtaani/design-system/native';
import Constants from 'expo-constants';
import { Redirect } from 'expo-router';
import { ScrollView, View } from 'react-native';

/** Component gallery for design review (development builds). Values are illustrative. */
export default function DevGallery() {
  // Illustrative values: never reachable (e.g. by deep link) in a production build.
  if (Constants.expoConfig?.extra?.appEnv === 'production') return <Redirect href="/" />;
  return (
    <ScrollView contentContainerClassName="gap-4 bg-bg p-5">
      <Text variant="title">Components</Text>
      <Button label="Primary action" />
      <Button label="Secondary" kind="secondary" />
      <Button label="Accept job" kind="amber" />
      <Button label="Ghost" kind="ghost" />
      <Button label="Send code" busy busyLabel="Waiting for shops…" />
      <Button label="Small" size="small" />
      <PhoneInput onChangeE164={() => undefined} />
      <Otp onComplete={() => undefined} />
      <Toast tone="err" title="Wrong code." body="2 tries left. Check the latest SMS from MTAANI." />
      <Card>
        <Text variant="subhead">Card</Text>
        <MoneyText ksh={3150} />
        <View className="flex-row gap-2"><Badge label="Paid" tone="ok" /><RiskBadge level="high" score={81} /></View>
      </Card>
      <View className="flex-row gap-2"><Chip label="Mboga" selected /><Chip label="Nyama" /></View>
      <Skeleton height={20} />
    </ScrollView>
  );
}

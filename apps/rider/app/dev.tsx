import { Badge, Button, Card, Chip, MoneyText, Screen, Skeleton, Text } from '@mtaani/ui';
import { ScrollView } from 'react-native';

/** Component gallery for design review (development builds). Values are illustrative. */
export default function DevGallery() {
  return (
    <ScrollView>
      <Screen>
        <Text variant="title">Components</Text>
        <Button label="Primary action" />
        <Button label="Secondary" kind="secondary" />
        <Button label="Send code" busy busyLabel="Waiting for shops…" />
        <Card>
          <Text variant="subhead">Card</Text>
          <MoneyText ksh={3150} />
          <Badge label="Paid" tone="ok" />
        </Card>
        <Chip label="Mboga" selected />
        <Skeleton height={20} />
      </Screen>
    </ScrollView>
  );
}

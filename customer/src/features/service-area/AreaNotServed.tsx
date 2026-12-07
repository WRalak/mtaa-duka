import { colors } from '@mtaani/design-system';
import { apiErrorMessage, useAuth } from '@mtaani/auth';
import { Button, Card, Text, Toast } from '@mtaani/design-system/native';
import { formatPhone } from '@mtaani/utils';
import { useState } from 'react';
import { Linking, ScrollView, Switch, View } from 'react-native';

export interface Coverage {
  served: boolean;
  area: { id: string; name: string; acceptingOrders: boolean; openNow: boolean | null; orderingOpens: string | null; orderingCloses: string | null; deliveryFeeKsh: number | null; extraShopFeeKsh: number | null } | null;
  city: { name: string } | null;
  liveAreaNames: string[];
  onWaitlist: boolean;
}

/** "Kileleshwa", "Kileleshwa and Lavington", "Kileleshwa, Lavington and Kilimani". */
export function listNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/**
 * C06 Area not served. Which areas are live comes from the server (admin A27), never from the app.
 * Held back until the maps provider is chosen (A-9): the map and the neighbourhood name in the heading.
 * "Own a shop here?" shows only when the shop app's store link is configured.
 */
export function AreaNotServed({ coverage, point, onDeliverElsewhere, shopAppUrl }: {
  coverage: Coverage;
  point: { lat: number; lng: number };
  onDeliverElsewhere: () => void;
  shopAppUrl?: string;
}) {
  const { api, session, me } = useAuth();
  const [waiting, setWaiting] = useState(coverage.onWaitlist);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const phone = session?.user.phone ? formatPhone(`+${session.user.phone.replace(/^\+/, '')}`) : (me?.profile?.phoneMasked ?? null);
  const live = listNames(coverage.liveAreaNames);

  async function toggle(join: boolean) {
    setSaving(true);
    setError(null);
    const { error: e } = await api.PUT('/v1/coverage/waitlist', { body: { lat: point.lat, lng: point.lng, join } });
    setSaving(false);
    if (e) setError(apiErrorMessage(e, 'We couldn’t save that. Try again.'));
    else setWaiting(join);
  }

  return (
    <ScrollView contentContainerClassName="flex-grow gap-[14px] bg-bg px-5 py-6">
      <Text variant="title" accessibilityRole="header">We’re not in your area yet</Text>
      <Text color="ink2">
        {live ? `Mtaani is starting in ${live}. ` : 'Mtaani isn’t delivering anywhere yet. '}
        We’ll tell you by SMS when shops near you join.
      </Text>
      <Card className="flex-row items-center gap-3">
        <View className="flex-1 gap-[2px]">
          <Text weight={700}>Tell me when it opens</Text>
          {phone ? <Text variant="caption" color="ink3">SMS to {phone}</Text> : null}
        </View>
        <Switch
          accessibilityLabel="Tell me when it opens"
          value={waiting}
          disabled={saving}
          onValueChange={(v) => void toggle(v)}
          trackColor={{ true: colors.green700, false: colors.line }}
          thumbColor={colors.white}
        />
      </Card>
      {waiting && me?.profile?.smsUpdates === false ? (
        <Toast tone="warn" body="SMS updates are off in Me › SMS updates, so we can’t text you. Turn them on to hear when we open." />
      ) : null}
      {error ? <Toast tone="err" body={error} /> : null}
      {shopAppUrl ? (
        <Card className="flex-row items-center gap-3">
          <View className="flex-1 gap-[2px]">
            <Text weight={700}>Own a shop here?</Text>
            <Text variant="caption" color="ink3">Shops help us open new areas</Text>
          </View>
          <Button label="Join" kind="secondary" size="small" onPress={() => void Linking.openURL(shopAppUrl).catch(() => setError('Couldn’t open the store. Search for Mtaani Duka.'))} />
        </Card>
      ) : null}
      <View className="flex-1" />
      <Button label="Deliver somewhere else" onPress={onDeliverElsewhere} />
    </ScrollView>
  );
}

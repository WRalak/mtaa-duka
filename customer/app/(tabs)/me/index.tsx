import { colors } from '@mtaani/design-system';
import { apiErrorMessage, useAuth } from '@mtaani/auth';
import { Badge, Button, Card, Text, Toast } from '@mtaani/design-system/native';
import { formatPhone } from '@mtaani/utils';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';

function Row({ label, value, hint, onPress, right }: { label: string; value?: string; hint?: string; onPress?: () => void; right?: React.ReactNode }) {
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress} className="min-h-[52px] flex-row items-center gap-3 border-b border-line2 py-3">
      <View className="flex-1 gap-[2px]">
        <Text weight={600}>{label}</Text>
        {hint ? <Text variant="caption" color="ink3">{hint}</Text> : null}
      </View>
      {value ? <Text color="ink2">{value}</Text> : null}
      {right ?? (onPress ? <Text color="ink3">›</Text> : null)}
    </Pressable>
  );
}

/** Rows whose screens arrive in later slices are listed but not tappable. */
const Later = () => <Badge label="Soon" />;

/**
 * C38 Profile & settings. Data saver and SMS updates are saved to the profile through the API.
 * Language stays English until the Kiswahili copy is supplied; saved places (slice C), M-Pesa numbers (slice D),
 * notifications follow later. Privacy, Terms and Delete account open CP-13 / CP-14 (B-14, B-18).
 */
export default function MeScreen() {
  const { session, me, api, refreshMe, signOut } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const phone = session?.user.phone ? formatPhone(`+${session.user.phone.replace(/^\+/, '')}`) : (me?.profile?.phoneMasked ?? '');
  const since = session?.user.created_at
    ? new Intl.DateTimeFormat('en-KE', { month: 'short', year: 'numeric', timeZone: 'Africa/Nairobi' }).format(new Date(session.user.created_at))
    : null;
  const name = me?.profile?.fullName;
  const initials = name ? name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase() : null;

  async function toggle(field: 'dataSaver' | 'smsUpdates', value: boolean) {
    setSaving(field);
    setError(null);
    const { error: e } = await api.PATCH('/v1/me', { body: { [field]: value } });
    setSaving(null);
    if (e) setError(apiErrorMessage(e, 'We couldn’t save that. Try again.'));
    else await refreshMe();
  }

  const sw = (field: 'dataSaver' | 'smsUpdates', label: string) => (
    <Switch
      accessibilityLabel={label}
      value={Boolean(me?.profile?.[field])}
      disabled={saving === field || !me?.profile}
      onValueChange={(v) => void toggle(field, v)}
      trackColor={{ true: colors.green700, false: colors.line }}
      thumbColor={colors.white}
    />
  );

  return (
    <ScrollView contentContainerClassName="gap-[14px] bg-bg px-5 py-4">
      <Text variant="title">Me</Text>
      <Card className="flex-row items-center gap-3">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-green-700">
          <Text color="white" weight={800}>{initials ?? '•'}</Text>
        </View>
        <View className="flex-1">
          {name ? <Text variant="subhead">{name}</Text> : null}
          <Text color="ink2">{phone}{since ? ` · since ${since}` : ''}</Text>
        </View>
      </Card>
      {error ? <Toast tone="err" body={error} /> : null}
      <Card>
        <Row label="Phone number" value={phone} onPress={() => router.push('/me/phone')} />
        <Row label="Saved places" right={<Later />} />
        <Row label="M-Pesa numbers" right={<Later />} />
        <Row label="Language" value="English" hint="Kiswahili coming soon" />
        <Row label="Data saver" hint="No images, slower map refresh" right={sw('dataSaver', 'Data saver')} />
        <Row label="SMS updates" hint="If the app can’t reach you" right={sw('smsUpdates', 'SMS updates')} />
        <Row label="Notifications" right={<Later />} />
      </Card>
      <Card>
        <Row label="Privacy & my data" onPress={() => router.push('/me/privacy')} />
        <Row label="Terms" onPress={() => router.push({ pathname: '/legal', params: { id: 'terms' } })} />
        <Row label="Delete account" onPress={() => router.push('/me/privacy')} />
      </Card>
      <Button label="Log out" kind="secondary" onPress={() => void signOut()} />
      <Text variant="caption" color="ink3" style={{ textAlign: 'center' }}>Mtaani {Constants.expoConfig?.version ?? ''}</Text>
    </ScrollView>
  );
}

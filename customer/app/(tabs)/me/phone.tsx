import { apiErrorCode, apiErrorMessage, sendCodeError, useAuth } from '@mtaani/auth';
import { Button, Card, PhoneInput, Text, Toast } from '@mtaani/design-system/native';
import { formatPhone } from '@mtaani/shared-utils';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

/**
 * C42 Change phone number. Pilot rules (N-16, adopted as pilot assumptions): not allowed while an order is in
 * progress; the old number gets an SMS notice once the change is done; saved M-Pesa numbers don't change.
 * The API checks the rules first, then Supabase sends a code to the new number.
 */
export default function ChangePhone() {
  const { session, api, supabase } = useAuth();
  const [phone, setPhone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ title: string; body: string } | null>(null);
  const current = session?.user.phone ? formatPhone(`+${session.user.phone.replace(/^\+/, '')}`) : '';

  async function send() {
    if (!phone) return;
    setBusy(true);
    setError(null);
    const check = await api.POST('/v1/me/phone-change/check', { body: { newPhone: phone } });
    if (check.error) {
      setBusy(false);
      const code = apiErrorCode(check.error);
      setError(
        code === 'PHONE_IN_USE' ? { title: 'That number already has a Mtaani account.', body: 'Use another number or contact support.' }
        : code === 'ACTIVE_ORDERS' ? { title: 'You have an order in progress.', body: 'You can change your number once it is delivered or cancelled.' }
        : code === 'PHONE_UNCHANGED' ? { title: 'That’s your current number.', body: 'Enter the new number you want to use.' }
        : { title: 'We couldn’t check that number.', body: apiErrorMessage(check.error) },
      );
      return;
    }
    const { error: e } = await supabase.auth.updateUser({ phone });
    setBusy(false);
    if (e) {
      setError({ title: 'We couldn’t send the code.', body: sendCodeError(e.status) });
      return;
    }
    router.push({ pathname: '/me/phone-code', params: { phone } });
  }

  return (
    <ScrollView contentContainerClassName="flex-grow gap-[14px] bg-bg px-5 py-6" keyboardShouldPersistTaps="handled">
      <Text variant="overline" color="ink3">Phone number</Text>
      <Text variant="title">Change your phone number</Text>
      <Text color="ink2">You sign in with this number, and riders and Mtaani use it to reach you.</Text>
      <Card tone="dim">
        <Text variant="caption" color="ink3">Current number</Text>
        <Text variant="subhead" tabular>{current}</Text>
      </Card>
      <PhoneInput label="New number" hint="We’ll send a 6-digit code to the new number." onChangeE164={setPhone} />
      <Card tone="green">
        <Text variant="subhead">Before you change it</Text>
        <Text color="ink2">You can’t change it while an order is in progress. We’ll send an SMS to your old number when the change is done. Your M-Pesa numbers are listed separately in Me → M-Pesa numbers and don’t change.</Text>
      </Card>
      {error ? <Toast tone="err" title={error.title} body={error.body} /> : null}
      <View className="flex-1" />
      <Button label="Send code to new number" busy={busy} busyLabel="Sending…" disabled={!phone} onPress={() => void send()} />
    </ScrollView>
  );
}

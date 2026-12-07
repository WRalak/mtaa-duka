import { CodeEntry, apiErrorMessage, useAuth } from '@mtaani/auth';
import { Card, Text, Toast } from '@mtaani/design-system/native';
import { formatPhone } from '@mtaani/shared-utils';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

/**
 * C43 Confirm new number. Supabase verifies the code and switches the sign-in number; the API then updates the
 * profile, writes the audit entry and sends the SMS notice to the old number.
 */
export default function ConfirmNewPhone() {
  const { phone } = useLocalSearchParams<{ phone: string }>();
  const { supabase, api, refreshMe } = useAuth();
  const [done, setDone] = useState(false);
  const pretty = formatPhone(phone);

  if (done) {
    return (
      <View className="flex-1 gap-[14px] bg-bg px-5 py-6">
        <Toast tone="ok" title="Number changed." body={`Use ${pretty} next time you sign in.`} />
        <Text color="ink3" onPress={() => router.dismissTo('/me')} weight={700}>Back to Me</Text>
      </View>
    );
  }

  return (
    <CodeEntry
      phoneE164={phone}
      sentToLabel="Sent to your new number"
      confirmLabel="Confirm change"
      onChangeNumber={() => router.back()}
      onResend={async () => {
        const { error } = await supabase.auth.updateUser({ phone });
        return error ? { error: 'We couldn’t send the code. Try again in a minute.' } : {};
      }}
      onVerify={async (code) => {
        const { error } = await supabase.auth.verifyOtp({ phone, token: code, type: 'phone_change' });
        if (error) return error.status === 429 ? { error: 'Too many tries. Wait 10 minutes, then try again.' } : { error: 'Wrong code.', wrongCode: true };
        await supabase.auth.refreshSession();
        const r = await api.POST('/v1/me/phone-change/complete');
        if (r.error) return { error: apiErrorMessage(r.error, 'Your number changed, but we couldn’t update your profile. Pull to refresh or contact support.') };
        await refreshMe();
        setDone(true);
        return {};
      }}
    >
      <Card tone="green">
        <Text variant="subhead">After you confirm</Text>
        <Text color="ink2">You’ll sign in with {pretty} from now on. We’ll send an SMS to your old number to tell you about the change.</Text>
      </Card>
    </CodeEntry>
  );
}

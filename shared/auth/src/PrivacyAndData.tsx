import { eatDate, formatDateEat } from '@mtaani/utils';
import type { ClientApp } from '@mtaani/types';
import { Button, Card, Field, Input, Skeleton, StateMessage, Text, Toast } from '@mtaani/design-system/native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { apiErrorCode, apiErrorMessage, useAuth } from './AuthProvider';

/** `GET /v1/me/deletion`. */
export interface DeletionStatus {
  status: 'none' | 'scheduled' | 'processing' | 'completed' | 'failed' | 'cancelled';
  requestedAt: string | null;
  scheduledFor: string | null;
  graceDays: number;
  retained: { category: string; why: string; period: string }[];
}

type Api = ReturnType<typeof useAuth>['api'];

/** Writes the API's JSON export to a file and opens the share sheet, so the person can save or send it. */
export async function downloadMyData(api: Api, app: ClientApp, share: (uri: string) => Promise<void> = defaultShare): Promise<{ error?: string }> {
  const { data, error, response } = await api.GET('/v1/me/export', { params: { query: { app } }, parseAs: 'text' });
  if (error || typeof data !== 'string') {
    return { error: response?.status === 429 ? 'You’ve downloaded your data several times this hour. Try again later.' : apiErrorMessage(error, 'We couldn’t prepare your data. Try again.') };
  }
  try {
    const file = new File(Paths.cache, `mtaani-my-data-${eatDate(new Date())}.json`);
    if (file.exists) file.delete();
    file.create();
    file.write(data);
    await share(file.uri);
    return {};
  } catch {
    return { error: 'Your data is ready but couldn’t be saved on this phone. Check free space and try again.' };
  }
}

async function defaultShare(uri: string) {
  if (!(await Sharing.isAvailableAsync())) throw new Error('sharing unavailable');
  await Sharing.shareAsync(uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Save your Mtaani data' });
}

function Row({ label, hint, onPress, tone }: { label: string; hint?: string; onPress: () => void; tone?: 'danger' }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="min-h-[52px] flex-row items-center gap-3 border-b border-line2 py-3">
      <View className="flex-1 gap-[2px]">
        <Text weight={600} color={tone === 'danger' ? 'err' : 'ink'}>{label}</Text>
        {hint ? <Text variant="caption" color="ink3">{hint}</Text> : null}
      </View>
      <Text color="ink3">›</Text>
    </Pressable>
  );
}

/** Per-app copy (C44–C46, S27–S29, R25–R27). */
export interface PrivacyCopy {
  /** What the export contains. */
  exportWhat: string;
  /** What deletion removes, in this app's words. */
  whatGoes: string;
  /** What else is kept for this kind of account, if anything (shop sales, rider earnings). */
  keptNote?: string;
}

/**
 * CP-13 Privacy & my data: download my data, read Terms and Privacy, delete my account (30-day grace, cancellable).
 * The server decides everything: the grace period, what is kept, and whether the account may be deleted.
 */
export function PrivacyAndData({ app, copy, openLegal, share }: { app: ClientApp; copy: PrivacyCopy; openLegal: (id: 'terms' | 'privacy') => void; share?: (uri: string) => Promise<void> }) {
  const { api } = useAuth();
  const [status, setStatus] = useState<DeletionStatus | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [step, setStep] = useState<'main' | 'confirm'>('main');
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState<null | 'export' | 'delete' | 'cancel'>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(false);
    const { data, error: e } = await api.GET('/v1/me/deletion');
    if (e || !data) setLoadError(true);
    else setStatus(data as DeletionStatus);
  }, [api]);
  useEffect(() => {
    void load();
  }, [load]);

  async function exportData() {
    setBusy('export');
    setError(null);
    setNotice(null);
    const r = await downloadMyData(api, app, share);
    setBusy(null);
    if (r.error) setError(r.error);
    else setNotice('Your data file is ready.');
  }

  async function requestDeletion() {
    setBusy('delete');
    setError(null);
    const { data, error: e } = await api.POST('/v1/me/deletion', { body: { app, confirm: 'DELETE' } });
    setBusy(null);
    if (e || !data) {
      setError(apiErrorCode(e) === 'STAFF_ACCOUNT' ? 'Staff accounts are closed by an administrator, not from the app.' : apiErrorMessage(e, 'We couldn’t schedule the deletion. Try again.'));
      return;
    }
    setStatus(data as DeletionStatus);
    setTyped('');
    setStep('main');
  }

  async function cancelDeletion() {
    setBusy('cancel');
    setError(null);
    const { data, error: e } = await api.DELETE('/v1/me/deletion');
    setBusy(null);
    if (e || !data) setError(apiErrorMessage(e, 'We couldn’t cancel the deletion. Try again.'));
    else {
      setStatus(data as DeletionStatus);
      setNotice('Your account will stay. Nothing was deleted.');
    }
  }

  if (loadError) return <StateMessage title="Couldn’t load your privacy settings" body="Check your connection and try again." actionLabel="Try again" onAction={() => void load()} />;
  if (!status) {
    return (
      <View className="gap-3 px-5 py-4">
        <Skeleton height={24} width="60%" />
        <Skeleton height={120} />
      </View>
    );
  }

  const scheduled = status.status === 'scheduled' || status.status === 'processing';
  const when = status.scheduledFor ? formatDateEat(new Date(status.scheduledFor)) : null;
  const retained = (
    <Card tone="dim">
      <Text weight={700}>What Mtaani keeps</Text>
      {status.retained.map((r) => (
        <View key={r.category} className="gap-[2px]">
          <Text variant="caption" weight={600}>{r.category}</Text>
          <Text variant="caption" color="ink2">{r.why} {r.period}.</Text>
        </View>
      ))}
      {copy.keptNote ? <Text variant="caption" color="ink2">{copy.keptNote}</Text> : null}
      <Text variant="caption" color="ink3">Kept records are linked to an id with no name or phone number, and only a few staff can see them.</Text>
    </Card>
  );

  if (step === 'confirm' && !scheduled) {
    return (
      <ScrollView contentContainerClassName="gap-[14px] bg-bg px-5 py-4" keyboardShouldPersistTaps="handled">
        <Text variant="title" accessibilityRole="header">Delete your account?</Text>
        <Text color="ink2">Your account is deleted {status.graceDays} days after you confirm. Until then you can change your mind and keep it.</Text>
        <Card>
          <Text weight={700}>What goes</Text>
          <Text variant="caption" color="ink2">{copy.whatGoes}</Text>
        </Card>
        {retained}
        <Field label="Type DELETE to confirm">
          <Input value={typed} onChangeText={setTyped} autoCapitalize="characters" autoCorrect={false} accessibilityLabel="Type DELETE to confirm" />
        </Field>
        {error ? <Toast tone="err" body={error} /> : null}
        <Button label="Delete my account" kind="danger" disabled={typed.trim() !== 'DELETE'} busy={busy === 'delete'} busyLabel="Scheduling…" onPress={() => void requestDeletion()} />
        <Button label="Keep my account" kind="ghost" onPress={() => { setStep('main'); setTyped(''); setError(null); }} />
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerClassName="gap-[14px] bg-bg px-5 py-4">
      <Text variant="title" accessibilityRole="header">Privacy & my data</Text>
      {scheduled ? (
        <Card tone="green">
          <Text weight={700}>Your account will be deleted{when ? ` on ${when}` : ''}</Text>
          <Text variant="caption" color="ink2">Changed your mind? Keep your account and nothing is deleted. Download your data first if you want a copy.</Text>
          <Button label="Keep my account" busy={busy === 'cancel'} busyLabel="Cancelling…" onPress={() => void cancelDeletion()} />
        </Card>
      ) : null}
      {notice ? <Toast tone="ok" body={notice} /> : null}
      {error ? <Toast tone="err" body={error} /> : null}
      <Card>
        <Row label={busy === 'export' ? 'Preparing your data…' : 'Download my data'} hint={`${copy.exportWhat} A JSON file you can save or send.`} onPress={() => { if (!busy) void exportData(); }} />
        <Row label="Terms of Service" onPress={() => openLegal('terms')} />
        <Row label="Privacy Policy" onPress={() => openLegal('privacy')} />
        {scheduled ? null : <Row label="Delete my account" hint={`Deleted after ${status.graceDays} days. You can cancel until then.`} tone="danger" onPress={() => { setError(null); setNotice(null); setStep('confirm'); }} />}
      </Card>
    </ScrollView>
  );
}

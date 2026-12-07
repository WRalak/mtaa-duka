import type { ClientApp } from '@mtaani/types';
import { Button, Screen, Sheet, Text, Toast } from '@mtaani/design-system/native';
import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform, View } from 'react-native';

/** `GET /v1/public/app-release` — the minimum, latest and store link set for this app and platform in admin (A28). */
export interface ReleaseStatus {
  app: ClientApp;
  platform: 'android' | 'ios';
  installedVersion: string;
  minimumSupportedVersion: string | null;
  latestVersion: string | null;
  updateRequired: boolean;
  updateAvailable: boolean;
  storeUrl: string | null;
  message: string | null;
}

export function installedVersion(): string {
  const v = Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? '0.0.0';
  return /^\d+\.\d+\.\d+$/.test(v) ? v : '0.0.0';
}

/**
 * Asks the API what this build should do. Never throws: if the check can't be made (offline, server down)
 * the app carries on, and the API's own 426 answer is still the hard stop for a build below the minimum.
 */
export async function checkRelease(apiUrl: string, app: ClientApp, version = installedVersion(), fetchImpl: typeof fetch = fetch): Promise<ReleaseStatus | null> {
  const platform = Platform.OS;
  if (platform !== 'android' && platform !== 'ios') return null;
  try {
    const res = await fetchImpl(`${apiUrl.replace(/\/$/, '')}/v1/public/app-release?app=${app}&platform=${platform}&version=${version}`);
    if (!res.ok) return null;
    return (await res.json()) as ReleaseStatus;
  } catch {
    return null;
  }
}

/** Opens the store page. Returns false when the link is missing or the phone can't open it, so the screen can say so. */
export async function openStore(url: string | null): Promise<boolean> {
  if (!url) return false;
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

const STORE = Platform.OS === 'ios' ? 'the App Store' : 'Google Play';

/** CP-17 / SP-10 / RP-12: shown instead of the app while this build is below the minimum supported version. */
export function UpdateRequired({ appName, status, onRetry, retrying }: { appName: string; status: ReleaseStatus | null; onRetry: () => void; retrying: boolean }) {
  const [storeFailed, setStoreFailed] = useState(false);
  return (
    <Screen className="justify-center py-6">
      <View className="h-[120px] items-center justify-center rounded-lg bg-green-50">
        <Text variant="display" color="green700" weight={800}>↑</Text>
      </View>
      <Text variant="title" accessibilityRole="header">Update {appName} to keep going</Text>
      <Text color="ink2">{status?.message ?? `This version of ${appName} no longer works. The update is free and keeps your account, orders and settings.`}</Text>
      {status?.minimumSupportedVersion ? (
        <Text variant="caption" color="ink3">You have {status.installedVersion}. You need {status.minimumSupportedVersion} or newer.</Text>
      ) : null}
      {storeFailed ? <Toast tone="warn" title="Couldn’t open the store." body={`Open ${STORE} yourself and search for ${appName}.`} /> : null}
      <View className="flex-1" />
      <Button
        label="Update now"
        onPress={async () => setStoreFailed(!(await openStore(status?.storeUrl ?? null)))}
      />
      <Button label="I’ve updated — try again" kind="ghost" busy={retrying} busyLabel="Checking…" onPress={onRetry} />
    </Screen>
  );
}

/** C49: an optional update, offered once per launch and easy to dismiss. */
export function UpdateAvailable({ appName, status, onClose }: { appName: string; status: ReleaseStatus; onClose: () => void }) {
  const [storeFailed, setStoreFailed] = useState(false);
  return (
    <Sheet accessibilityViewIsModal>
      <Text variant="heading">A new version of {appName} is ready</Text>
      <Text color="ink2">{status.message ?? 'Update when it suits you — this version still works.'}</Text>
      {storeFailed ? <Toast tone="warn" title="Couldn’t open the store." body={`Open ${STORE} yourself and search for ${appName}.`} /> : null}
      <Button label="Update" onPress={async () => setStoreFailed(!(await openStore(status.storeUrl)))} />
      <Button label="Not now" kind="ghost" onPress={onClose} />
    </Sheet>
  );
}

export interface ReleaseGateProps {
  app: ClientApp;
  appName: string;
  apiUrl: string;
  /** Set by the API client when any call is answered 426. */
  forcedByApi: boolean;
  /** Rider: true while a delivery is in progress, so the block waits until the job is finished (RP-12). */
  holdWhile?: boolean;
  children: React.ReactNode;
  check?: typeof checkRelease;
}

/** Checks at start and whenever the app comes back to the foreground. */
export function ReleaseGate({ app, appName, apiUrl, forcedByApi, holdWhile = false, children, check = checkRelease }: ReleaseGateProps) {
  const [status, setStatus] = useState<ReleaseStatus | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [forced, setForced] = useState(forcedByApi);
  useEffect(() => setForced(forcedByApi), [forcedByApi]);

  const run = useCallback(async () => {
    const s = await check(apiUrl, app);
    if (s) {
      setStatus(s);
      if (!s.updateRequired) setForced(false);
    }
    return s;
  }, [check, apiUrl, app]);

  useEffect(() => {
    void run();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void run();
    });
    return () => sub.remove();
  }, [run]);

  const blocked = (status?.updateRequired || forced) && !holdWhile;
  if (blocked) {
    return (
      <UpdateRequired
        appName={appName}
        status={status}
        retrying={retrying}
        onRetry={async () => {
          setRetrying(true);
          await run();
          setRetrying(false);
        }}
      />
    );
  }
  return (
    <View style={{ flex: 1 }}>
      {children}
      {status?.updateAvailable && !dismissed ? <UpdateAvailable appName={appName} status={status} onClose={() => setDismissed(true)} /> : null}
    </View>
  );
}

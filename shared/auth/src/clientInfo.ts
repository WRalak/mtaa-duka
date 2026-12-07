import { formatClientHeader } from '@mtaani/shared-utils';
import type { ClientApp } from '@mtaani/types';
import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** `X-Client` for this build: `customer/1.2.0 (34) android`. The API uses it for the version gate and in logs. */
export function clientHeaderFor(app: ClientApp): string {
  const version = Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? '0.0.0';
  const build = Number(Application.nativeBuildVersion);
  return formatClientHeader({
    app,
    version: /^\d+\.\d+\.\d+$/.test(version) ? version : '0.0.0',
    build: Number.isInteger(build) ? build : null,
    platform: Platform.OS === 'android' || Platform.OS === 'ios' ? Platform.OS : null,
  });
}
